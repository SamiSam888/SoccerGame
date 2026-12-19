import {difficultyProfile,validDifficulty} from './difficulty.js?v=3';
import {lineup,role,FORMATIONS,TACTICS,tacticProfile,canPlay,assignPositions} from './league.js?v=13';
import {HighlightBuffer,GOAL_REPLAY_SECONDS} from './presentation.js?v=3';
import {drawStadium,drawAthlete,drawMatchBall,drawAttackHints} from './match-art.js?v=4';
const W=2540,H=1360,L=70,R=2470,T=58,B=1302,CX=1270,CY=680,GOAL=112;
export const PITCH=Object.freeze({width:W,height:H,left:L,right:R,top:T,bottom:B,cx:CX,cy:CY,goal:GOAL});
export const DOUBLE_TAP_MS=245;
export const PASS_CONE_DEGREES=50; // half-angle; 100° total selection cone
const PASS_CONE=PASS_CONE_DEGREES*Math.PI/180, PASS_CONE_DOT=Math.cos(PASS_CONE);
export const MATCH_PACE=.84; // player/ball/AI simulation speed; the match clock uses real time
export const SHOT_TIMING_SECONDS=1.03;
// Pitch units (~23 per metre on a 105 m pitch); no shot can roll forever.
export const SHOT_DECEL=420;
export const SHOT_MAX_RANGE=1050;
const MAX_SHOT_SPEED=Math.sqrt(2*SHOT_DECEL*SHOT_MAX_RANGE);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const vec=(x,y)=>{let d=Math.hypot(x,y)||1;return {x:x/d,y:y/d}};
// Individual attributes drive their own actions; overall still matters for any
// player (including older saves whose attributes did not grow with OVR).
export const skill=(p,key)=>clamp((p.ovr??65)*.30+(p[key]??p.ovr??65)*.70,35,99);
const controlSkill=p=>skill(p,'pass')*.65+skill(p,'pace')*.35;
const ratingDelta=(p,key)=>skill(p,key)-72;
// The first tap starts charging, the second releases power. The green window
// is the accurate full-power release; an early tap leaves power on the table.
export function shotPowerFactor(shot){
 return .28+.72*clamp(shot.progress/Math.max(.1,shot.center-shot.width),0,1);
}
export function shotTimingWidth(shooting,assist,distance){
 const base=clamp(Math.max(assist.shotWidth,.058)+(shooting-72)*.0015,.025,.17);
 return base*clamp(1-Math.max(0,distance-300)/1000,.22,1);
}
const shotSpeed=(shooting,assist,cpu,human,header,power=1)=>Math.min(MAX_SHOT_SPEED,
 (660+(shooting-72)*7)*(human?1.15*assist.userShotPower*power:1.12*cpu.cpuShotPower)*(header?.69:1));
const formations={
 '4-3-3':[[.05,.5],[.23,.14],[.18,.38],[.18,.62],[.23,.86],[.46,.25],[.36,.5],[.46,.75],[.72,.14],[.8,.5],[.72,.86]],
 '4-4-2':[[.05,.5],[.23,.14],[.18,.38],[.18,.62],[.23,.86],[.48,.12],[.45,.36],[.45,.64],[.48,.88],[.75,.35],[.75,.65]],
 '3-5-2':[[.05,.5],[.2,.25],[.17,.5],[.2,.75],[.44,.1],[.46,.32],[.35,.5],[.46,.68],[.44,.9],[.78,.35],[.78,.65]],
 '4-2-3-1':[[.05,.5],[.23,.14],[.18,.38],[.18,.62],[.23,.86],[.38,.35],[.38,.65],[.62,.15],[.62,.5],[.62,.85],[.8,.5]]
};
export class SoccerMatch{
 constructor(home,away,user,{seconds=300,onEnd=()=>{},onEvent=()=>{},random=Math.random,multiplayer=false,difficulty='Hard'}={}){
  this.multiplayer=multiplayer;this.difficulty=multiplayer||!validDifficulty(difficulty)?'Hard':difficulty;this.assists=difficultyProfile(this.difficulty);this.controls=[null,null];this.clubs=[home,away];this.user=home.id===user?0:1;this.seconds=seconds;this.onEnd=onEnd;this.onEvent=onEvent;this.random=random;
  this.passChains=[0,0];this.cpuFlow=null;this.players=[];this.score=[0,0];this.stats=[{fouls:0,corners:0,throws:0,completed:0,saves:0,shots:0,passes:0,tackles:0,possession:0},{fouls:0,corners:0,throws:0,completed:0,saves:0,shots:0,passes:0,tackles:0,possession:0}];this.elapsed=0;this.half=1;this.paused=false;this.ended=false;this.active=null;this.possessionSerial=0;this.seenPossession=-1;this.input=new Set();this.stick={x:0,y:0};this.ball={x:CX,y:CY,vx:0,vy:0,owner:null,lock:0,last:null,target:null,kind:''};this.restart=null;this.flash=0;this.event='Kickoff';this.switchTime=0;this.tick=0;this.userPassTarget=null;this.camera={x:0,y:0,w:1040,h:690,ready:false};this.aim=null;this.passAim=null;this.spacePress=null;
  this.clubs.forEach((c,side)=>lineup(c).forEach((p,i)=>{let f=formations[c.formation][i];this.players.push({...p,side,i,x:0,y:0,hx:f[0],hy:f[1],vx:0,vy:0,energy:100,face:side===0?1:-1,think:0,shield:0,anim:0});}));
  this.shape=this.clubs[this.user].formation;this.tactics=this.clubs.map(c=>Object.hasOwn(TACTICS,c.tactic)?c.tactic:'Balanced');this.subs=[];this.subbedOut=[];
  this.bench=this.clubs[this.user].squad.filter(q=>!this.ownPlayers(this.user).some(p=>p.id===q.id));
  this.kickoff(0);
  this.replayBuffer=new HighlightBuffer();this.highlight=null;this.goalLog=[];this.goalSequence=0;
  this.appeared=[0,1].map(side=>this.ownPlayers(side).map(p=>p.id));
  if(multiplayer)this.controls[1-this.user]={active:this.nearest(1-this.user,this.ball),input:new Set(),stick:{x:0,y:0},seenPossession:-1,switchTime:0,userPassTarget:null,spacePress:null,buffer:null};
 }
 isHuman(side){return this.multiplayer||side===this.user}
 opponentAssist(side){return this.isHuman(side)?difficultyProfile('Hard'):this.assists}
 userAssist(side){return !this.multiplayer&&side===this.user?this.assists:difficultyProfile('Hard')}
 changeDifficulty(name){
  if(!this.paused||this.ended||this.multiplayer||!validDifficulty(name))return false;
  if(name===this.difficulty)return true;
  this.difficulty=name;this.assists=difficultyProfile(name);this.planAt=0;
  if(this.ball.owner?.side===this.user)this.ball.owner.shield=Math.max(this.ball.owner.shield,this.assists.userReceiveShield);
  return true;
 }
 withControl(side,fn){
  if(side===this.user)return fn();
  const from=this.user,keys=['active','input','stick','seenPossession','switchTime','userPassTarget','spacePress','buffer'];
  const prior=Object.fromEntries(keys.map(k=>[k,this[k]]));this.controls[from]=prior;
  const next=this.controls[side];for(const k of keys)this[k]=next[k];this.user=side;
  try{return fn()}finally{this.controls[side]=Object.fromEntries(keys.map(k=>[k,this[k]]));for(const k of keys)this[k]=prior[k];this.user=from}
 }
 // Select only on a new possession or when a human deliberately switches.
 // A serial (rather than "is the ball owned by my team?") preserves manual
 // selection and also gives each side its own control state in online matches.
 updateActive(){
  if(this.seenPossession!==this.possessionSerial){
   this.seenPossession=this.possessionSerial;
   if(this.ball.owner?.side===this.user){
    this.active=this.ball.owner;this.userPassTarget=null;this.planAt=0;
   }
  }
  if(!this.active||this.active.side!==this.user)this.active=this.nearest(this.user,this.ball);
 }
 moveControlled(p,dt){
  const m=this.movement();
  const oldX=p.x,oldY=p.y;
  // Neutral joystick means stop, not chase an opponent automatically.
  // Reception assist still applies if you deliberately selected a receiver.
  if(!m.x&&!m.y&&this.input.has('press')&&this.ball.owner?.side!==p.side){
   const b=this.ball,o=b.owner,at=o?this.dribblePoint(o):b;
   this.move(p,at.x-p.x,at.y-p.y,dt,true);if(o&&o.shield<=0&&this.tackleReach(p,o,true))this.tackle(p,true);
  }else if(!m.x&&!m.y&&!this.ball.owner&&this.ball.target===p){let b=this.ball;this.move(p,b.x+b.vx*.09-p.x,b.y+b.vy*.09-p.y,dt,true)}
  else this.move(p,m.x*100,m.y*100,dt,this.input.has('shift'),Math.min(1,Math.hypot(m.x,m.y)));
  if(this.ball.owner===p)p.idleOnBall=Math.hypot(p.x-oldX,p.y-oldY)<dt*5?(p.idleOnBall||0)+dt:0;
 }
 tactic(side){return this.tactics[side]}
 changeTactic(name){
  if(!this.paused||this.ended||this.multiplayer||!Object.hasOwn(TACTICS,name))return false;
  this.tactics[this.user]=name;this.planAt=0;return true;
 }
 sheet(){return this.ownPlayers(this.user).slice().sort((a,b)=>a.i-b.i)}
 swapSlots(a,b){
  if(!this.paused||this.ended||this.multiplayer||a===b)return false;
  const team=this.sheet(),p=team[a],q=team[b];
  if(!p||!q||!canPlay(p,q.slot)||!canPlay(q,p.slot))return false;
  const fields=['i','slot','hx','hy'],old=Object.fromEntries(fields.map(k=>[k,p[k]]));
  for(const k of fields)p[k]=q[k];Object.assign(q,old);this.planAt=0;return true;
 }
 substitute(i,j){
  const p=this.sheet()[i],q=this.bench[j];
  if(!this.paused||this.ended||this.multiplayer||!p||!q||this.subs.length>=5||!canPlay(q,p.slot))return false;
  this.subs.push(p.name+' → '+q.name);
  this.subbedOut.push({id:p.id,name:p.name,pos:p.pos,ovr:p.ovr,energy:Math.round(p.energy)});
  this.bench.splice(j,1);this.appeared[this.user].push(q.id);
  if(this.meter?.player===p)this.meter=null;
  Object.assign(p,q,{energy:100,anim:0,think:0,challenge:0,supportTarget:null});
  this.planAt=0;this.eventMsg(q.name+' on · '+p.slot);
  return true;
 }
 odds(){
  const t=Math.max(0,1-this.elapsed/this.seconds);
  const strength=s=>this.ownPlayers(s).reduce((v,p)=>v+p.ovr-0.08*(100-p.energy),0)/11;
  const edge=clamp((strength(0)-strength(1))/24,-.75,.75);
  // Independent Poisson scoring over the remaining minutes.
  function goals(rate){
   const a=[Math.exp(-rate)];
   for(let i=1;i<=16;i++)a.push(a[i-1]*rate/i);
   return a;
  }
  let win=0,draw=0;
  const away=goals(1.4*t*(1-edge));
  goals(1.4*t*(1+edge)).forEach((x,i)=>away.forEach((y,j)=>{
   const d=this.score[0]+i-this.score[1]-j;
   if(d>0)win+=x*y;
   if(!d)draw+=x*y;
  }));
  const h=Math.round(win*100),a=Math.round((1-win-draw)*100);
  return [h,100-h-a,a];
 }
 dir(side){return (side===0?1:-1)*(this.half===1?1:-1)}
 homePos(p){let d=this.dir(p.side);return {x:d>0?L+p.hx*(R-L):R-p.hx*(R-L),y:T+p.hy*(B-T)}}
 goalX(side){return this.dir(side)>0?R:L}
 eventMsg(msg){this.event=msg;this.flash=2.5;this.onEvent(msg)}
 ownPlayers(side){return this.players.filter(p=>p.side===side)}
 nearest(side,point,excludeKeeper=true){return this.ownPlayers(side).filter(p=>!excludeKeeper||p.slot!=='GK').sort((a,b)=>dist(a,point)-dist(b,point))[0]}
 kickoff(side){this.passAim=null;this.lastCPUPasser=null;this.cpuFlow=null;this.passChains=[0,0];this.piece=null;this.cornerRun=null;this.lastTurnover=null;this.planAt=0;this.highlight=null;this.replayBuffer?.clear();
  this.players.forEach(p=>{let h=this.homePos(p);p.x=this.dir(p.side)>0?Math.min(h.x,CX-35):Math.max(h.x,CX+35);if(p.slot==='GK')p.x=this.goalX(1-p.side)+this.dir(p.side)*23;p.y=h.y;p.vx=p.vy=0;p.face=this.dir(p.side);p.dribbleX=p.face;p.dribbleY=0;p.think=0;p.dive=0;p.challenge=0;p.anim=0;p.animKind=0;p.runUntil=0;});
  let p=this.ownPlayers(side).find(p=>p.slot==='ST')||this.ownPlayers(side)[9];p.x=CX-this.dir(side)*9;p.y=CY;
  // A stationary kickoff taker is oriented toward a legal backward outlet.
  // Once the user moves, movement/facing becomes the direction as usual.
  if(this.isHuman(side)){p.dribbleX=-this.dir(side);p.dribbleY=0;p.face=p.dribbleX}
  this.ball.x=CX;this.ball.y=CY;this.ball.owner=null;this.userPassTarget=null;this.spacePress=this.buffer=null;this.give(p,this.isHuman(side)&&this.difficulty==='Medium'?1.55:1.4);this.restart=null;this.updateActive();
  // Kickoffs may reposition the formation, but do not snap the camera or
  // replace the selected defender when the opposing team restarts.
  if(this.multiplayer&&this.controls[1-this.user])this.withControl(1-this.user,()=>{this.userPassTarget=this.spacePress=this.buffer=null;this.updateActive()});
 }
 give(p,shield=.28){this.meter=null;this.buffer=null;
  let b=this.ball;
  if(b.owner!==p)this.possessionSerial++;
  p.headerUntil=0;if(this.cornerRun&&this.cornerRun.side!==p.side)this.cornerRun=null;
  const turnover=b.last!=null&&b.last!==p.side;
  if(turnover){this.lastCPUPasser=null;this.cpuFlow=null;this.passChains=[0,0];for(const q of this.players)q.runUntil=0}
  p.receivedAt=this.tick;p.idleOnBall=0;
  if(!this.isHuman(p.side)&&this.tactic(p.side)==='Possession'&&(!this.cpuFlow||this.cpuFlow.side!==p.side)){
   this.cpuFlow={side:p.side,high:(p.x-this.goalX(1-p.side))*this.dir(p.side),progressAt:this.tick,recycles:0};
  }
  if(b.kind==='pass'&&b.target===p){p.anim=.19;p.animKind=4;p.animX=0;p.animY=0}
  const a=this.assists,own=this.isHuman(p.side);
  if(turnover){shield=Math.max(shield,own?a.userTurnoverShield:a.cpuTurnoverShield);this.lastTurnover={side:p.side,at:this.tick}}
  else shield=Math.max(shield,own?a.userReceiveShield:a.cpuReceiveShield);
  p.settleUntil=this.tick+(turnover?(own?.72:a.cpuSettle):.10);
  b.owner=p;b.vx=b.vy=0;b.target=null;b.kind='';b.header=false;b.last=p.side;b.lock=0;this.userPassTarget=null;this.syncBall(p);p.shield=shield;p.think=this.isHuman(p.side)?.08:.16;this.updateActive()}
 current(){this.updateActive();return this.active}
 switch(){
  const now=this.current(),owner=this.ball.owner;
  // Repeated taps favor the nearest defender to the ball; if a teammate
  // already has possession, Switch also provides a quick return to that carrier.
  const list=this.ownPlayers(this.user).filter(p=>p.slot!=='GK').sort((a,b)=>dist(a,this.ball)-dist(b,this.ball));
  this.userPassTarget=null;this.spacePress=null;this.buffer=null;this.active=owner?.side===this.user&&owner!==now?owner:list.find(p=>p!==now)||now;this.planAt=0;
 }
 action(key,aim=null){
  if(this.intro||this.paused||this.ended||this.restart)return;
  let p=this.current();if(!p)return;
  if(key==='q'||key==='shoot-switch'){this.switch();return}
  if(key==='press-select'&&this.ball.owner?.side!==this.user){this.active=this.nearest(this.user,this.ball);this.planAt=0;return}
  if(this.ball.owner?.side===this.user)p=this.ball.owner;
  if(this.ball.owner===p){
   if(['x','pass','smart-pass'].includes(key))this.pass(p,true,false,null,null,aim);
   if(key==='c'||key==='shoot')this.shoot(p,true,null,null,aim);
   if(key==='z'||key==='through')this.pass(p,true,true,null,null,aim);
   if(key==='loft')this.loft(p,true,aim);
   if(key==='clear')this.clearance(p,true,aim);
  }else{
   if(key==='through'||key==='shoot-switch'){this.switch();return}
   if(key==='loft'||key==='clear'){
    // A one-touch clearance of a nearby loose ball, never steal it from an opponent.
    if(!this.ball.owner&&!['pass','shot','parry'].includes(this.ball.kind)&&this.ball.lock<=0&&dist(p,this.ball)<25){this.give(p);this.clearance(p,true,aim)}
    return;
   }
   if(['x','c','pass','smart-pass','shoot'].includes(key))this.tackle(p,true);
  }
 }
 // Space: delay the single pass just long enough to distinguish a double tap.
 space(now,aim=null){
  if(this.intro||this.paused||this.ended||this.restart)return;
  const p=this.ball.owner?.side===this.user?this.ball.owner:this.current();
  if(this.meter?.player.side===this.user){this.finishShot();return}
  if(this.ball.owner!==p){this.spacePress=null;this.action('pass');return}
  if(this.spacePress&&now-this.spacePress.at<=DOUBLE_TAP_MS&&this.spacePress.owner===p){this.spacePress=null;this.action('shoot',aim);return}
  if(this.spacePress)this.flushSpace(now);
  if(this.ball.owner===p)this.spacePress={at:now,owner:p,aim:this.kickDirection(p,aim)};
 }
 flushSpace(now){
  if(!this.spacePress||now-this.spacePress.at<DOUBLE_TAP_MS)return;
  let {owner,aim}=this.spacePress;this.spacePress=null;
  if(!this.paused&&!this.ended&&!this.restart&&this.ball.owner===owner)this.action('pass',aim);
 }
 cameraBounds(size,max,axis){
  // Touch users need the pitch to scroll beyond its edges. Otherwise a
  // player at a touchline sits directly behind the bottom-corner controls.
  if(this.touchHud){return axis==='x'?[L-size/2,R-size/2]:[T-size/2,B-size/2]}
  return [0,Math.max(0,max-size)];
 }
 setViewport(w,h,preserve=false){
  const c=this.camera,cx=c.x+c.w/2,cy=c.y+c.h/2;
  c.w=Math.min(w,W);c.h=Math.min(h,H);
  if(preserve&&c.ready){c.x=clamp(cx-c.w/2,...this.cameraBounds(c.w,W,'x'));c.y=clamp(cy-c.h/2,...this.cameraBounds(c.h,H,'y'))}
  else{c.ready=false;this.updateCamera(0)}
 }
 updateCamera(dt){
  const c=this.camera,b=this.ball;
  // Mobile tracks the dribbler closely, then the ball during passes or
  // opposing possession. Never jump to a distant player on Switch.
  const touch=!!this.touchHud,carrier=touch&&b.owner?.side===this.user?b.owner:null;
  const focus=carrier||b;
  const vx=b.owner?.vx??b.vx??0,vy=b.owner?.vy??b.vy??0;
  const lead=carrier?.075:.22;
  const fx=focus.x+clamp(vx*lead,-c.w*.14,c.w*.14),fy=focus.y+clamp(vy*lead,-c.h*.14,c.h*.14);
  const xb=this.cameraBounds(c.w,W,'x'),yb=this.cameraBounds(c.h,H,'y');
  if(!c.ready){c.x=clamp(fx-c.w/2,...xb);c.y=clamp(fy-c.h/2,...yb);c.ready=true;return}
  const elapsed=clamp(dt,0,.075);
  const follow=(origin,size,bounds,aim,point)=>{
   const center=origin+size/2,offset=aim-center;
   const outside=point<origin+size*(touch?.23:.13)||point>origin+size*(touch?.77:.87);
   const alpha=1-Math.exp(-elapsed*(touch?(outside?9:6.5):(outside?5.6:3.4)));
   const dead=size*(touch?(carrier?0:.025):(outside?.025:.105));
   const target=clamp(origin+Math.sign(offset)*Math.max(0,Math.abs(offset)-dead),...bounds);
   const limit=size*(touch?(outside?2.8:1.65):(outside?1.9:.90))*elapsed;
   return clamp(origin+clamp((target-origin)*alpha,-limit,limit),...bounds);
  };
  c.x=follow(c.x,c.w,xb,fx,focus.x);c.y=follow(c.y,c.h,yb,fy,focus.y);
 }
 targetAt(point,radius=29){const carrier=this.ball.owner?.side===this.user?this.ball.owner:this.current();return this.ownPlayers(this.user).filter(p=>p!==carrier).map(p=>({p,d:Math.hypot(p.x-point.x,p.y-4-point.y)})).filter(t=>t.d<radius).sort((a,b)=>a.d-b.d)[0]?.p}
 // A direct player tap always means pass, even beside the goal or
 // during the shooting meter. Online guests send the exact player index.
 tapPlayer(index){
  if(this.intro||this.paused||this.ended||this.restart)return false;
  const p=this.ball.owner,q=this.players[index];
  if(!p||p.side!==this.user||!q||q.side!==this.user||p===q||this.piece?.type==='Penalty')return false;
  this.spacePress=null;this.meter=null;
  this.pass(p,true,false,q);return true;
 }
 goalAim(point){let gx=this.goalX(this.user);return Math.abs(point.x-gx)<86&&Math.abs(point.y-CY)<GOAL+35}
 pointerAction(start,end,radius=29){
  if(this.intro||this.paused||this.ended||this.restart)return false;
  let p=this.ball.owner?.side===this.user?this.ball.owner:this.current();if(!p)return false;
  const owns=this.ball.owner===p,dx=end.x-start.x,dy=end.y-start.y,drag=Math.hypot(dx,dy)>34,d=this.dir(this.user);
  let target=this.targetAt(end,radius);
  if(owns){
   if(!drag&&target&&this.piece?.type!=='Penalty')return this.tapPlayer(this.players.indexOf(target));
   if(this.meter?.player.side===this.user){this.finishShot();return true}
   this.spacePress=null;
   if(this.goalAim(end)){this.shoot(p,true,end.y);return true}
   let gx=this.goalX(this.user),c=this.camera,edgeY=clamp(CY-c.y,45,c.h-70)+c.y,offscreen=gx<c.x||gx>c.x+c.w,edgeX=d>0?c.x+c.w:c.x;
   if(offscreen&&Math.abs(end.x-edgeX)<88&&Math.abs(end.y-edgeY)<24){this.shoot(p,true,CY);return true}
   if(target){this.pass(p,true,false,target);return true}
   // A forward swipe aims at the goal even if it is off-screen.
   if(drag&&dx*d>24){let gy=p.y+dy/Math.max(30,Math.abs(dx))*Math.abs(this.goalX(this.user)-p.x);this.shoot(p,true,clamp(gy,CY-GOAL+9,CY+GOAL-9));return true}
  }
  if(owns&&!drag&&!this.piece){
   const lead=this.leadOption(p,end);
   if(lead){this.pass(p,true,true,lead.player,lead);return true}
  }
  return false;
 }
 setStick(x=0,y=0){
  if(!Number.isFinite(x)||!Number.isFinite(y)){x=0;y=0}
  const length=Math.max(1,Math.hypot(x,y));this.stick={x:x/length,y:y/length};
 }
 clearInput(){this.input.clear();this.setStick()}
 movement(){
  const k=this.input,s=this.stick||{x:0,y:0};
  const x=(k.has('arrowright')||k.has('d')?1:0)-(k.has('arrowleft')||k.has('a')?1:0);
  const y=(k.has('arrowdown')||k.has('s')?1:0)-(k.has('arrowup')||k.has('w')?1:0);
  return x||y?{x,y}:s;
 }
 laneClearance(from,to,side,includeKeeper=true){
  const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy);
  if(length<1)return 0;
  const ux=dx/length,uy=dy/length;
  let clearance=180;
  for(const r of this.ownPlayers(1-side)){
   if(!includeKeeper&&r.slot==='GK')continue;
   const x=r.x+(r.vx||0)*.12-from.x,y=r.y+(r.vy||0)*.12-from.y,t=x*ux+y*uy;
   if(t>19&&t<length-16)clearance=Math.min(clearance,Math.abs(x*uy-y*ux));
  }
  return clearance;
 }
 get passConeHalfAngle(){return PASS_CONE}
 kickDirection(p,explicit=null){
  if(Number.isFinite(explicit?.x)&&Number.isFinite(explicit?.y)&&Math.hypot(explicit.x,explicit.y)>.15)return vec(explicit.x,explicit.y);
  const move=this.movement();
  if(Math.hypot(move.x,move.y)>.15)return vec(move.x,move.y);
  const facing=this.dribbleHeading(p);
  return Math.hypot(facing.x,facing.y)>.01?facing:{x:this.dir(p.side),y:0};
 }
 inPassCone(p,target,aim){
  const dx=target.x-p.x,dy=target.y-p.y,length=Math.hypot(dx,dy);
  return length>1&&((dx*aim.x+dy*aim.y)/length)>=PASS_CONE_DOT-1e-9;
 }
 // Aim a through pass into space in the chosen direction, rather than
 // automatically leading upfield even when the user wants a backward pass.
 humanPassPoint(p,q,through,aim){
  const t=clamp(dist(p,q)/500,.18,1.1),lead=through?82:0;
  const at={x:clamp(q.x+aim.x*lead+(q.vx||0)*t*.6,L+9,R-9),y:clamp(q.y+aim.y*lead+(q.vy||0)*t*.6,T+9,B-9)};
  return this.inPassCone(p,at,aim)?at:{x:q.x,y:q.y};
 }
 choosePass(p,human,through=false,direction=null){
  let d=this.dir(p.side),aim=human?this.kickDirection(p,direction):{x:d,y:0};
  const directional=human,assist=this.userAssist(p.side);
  const tactic=this.tactic(p.side),profile=tacticProfile(tactic),possession=tactic==='Possession',wing=tactic==='Wing play',central=tactic==='Central attack';
  let candidates=this.ownPlayers(p.side).filter(q=>q!==p&&(q.slot!=='GK'||human&&dist(p,q)<520||!human&&possession&&Math.abs(p.x-this.goalX(1-p.side))<560));
  if(human)candidates=candidates.filter(q=>this.inPassCone(p,q,aim));
  return candidates.map(q=>{let dd=dist(p,q),v=vec(q.x-p.x,q.y-p.y),op=this.nearest(1-p.side,q,false),open=dist(op,q),forward=(q.x-p.x)*d;
  const lane=this.laneClearance(p,q,p.side),blocked=lane<22+Math.min(18,dd*.035);
  const alignment=v.x*aim.x+v.y*aim.y;
  const routeBias=wing?(Math.abs(p.x-this.goalX(p.side))<360?-Math.abs(q.y-CY)*.65:Math.abs(q.y-CY)*.72):central?-Math.abs(q.y-CY)*.70:-Math.abs(q.y-CY)*(possession?.08:.31);
  return {q,s:(blocked?(human?-assist.humanLanePenalty:-350):0)+(human?clamp(forward,-270,400)*.20:clamp(forward,-250,450)*profile.forwardBias+routeBias-Math.max(0,dd-(possession?230:350))*(possession?.95:.50))+alignment*(directional?480:human?130:possession?18:55)+Math.min(open,185)*(possession?1.45:.90)+Math.min(lane,95)*(possession?.95:.45)-Math.abs(dd-(through?310:human?220:profile.passRange))*(possession?.55:.21)+(forward>0?(possession?0:16):0)+(through?clamp(forward,-300,450)*.65:0)-(dd<42?70:0)-(dd>700?120:0)};}).sort((a,b)=>b.s-a.s)[0]?.q;
 }
 // A tap ahead of an available teammate plays into their path, not at their feet.
 leadOption(p,point=null){
  const d=this.dir(p.side);
  if(point&&(!Number.isFinite(point.x)||!Number.isFinite(point.y)))return null;
  let best=null;
  for(const q of this.ownPlayers(p.side)){
   if(q===p||q.slot==='GK'||role(q.slot)==='DEF')continue;
   const x=point?point.x:clamp(q.x+d*112,L+24,R-24),y=point?point.y:clamp(q.y+(q.vy||0)*.2,T+24,B-24);
   const at={x,y},ahead=(x-q.x)*d,travel=dist(p,at);
   if(!point&&!this.inPassCone(p,at,this.kickDirection(p,this.passAim)))continue;
   if(this.goalAim(at)||x<L+12||x>R-12||y<T+12||y>B-12||ahead<32||ahead>160||dist(q,at)>165||travel<95||travel>590||(x-p.x)*d<60)continue;
   // Keep a suggested lead tap outside the direct player-tap hitboxes.
   if(!point&&this.ownPlayers(p.side).some(r=>r!==q&&r!==p&&dist(r,at)<78))continue;
   const lane=this.laneClearance(p,at,p.side),space=dist(this.nearest(1-p.side,at,false),at);
   if(lane<19||space<38)continue;
   const score=lane*.75+Math.min(170,space)*.65+(x-p.x)*d*.21-dist(q,at)*.30-Math.abs(travel-300)*.12;
   if(!best||score>best.score)best={player:q,x,y,score};
  }
  return best;
 }
 // Predict a short pass to feet and reject lanes an opponent can plausibly
 // reach during its flight. No hidden accuracy or teleporting interceptions.
 smartCPU(side){return !this.isHuman(side)&&this.difficulty!=='Easy'}
 cpuPassPoint(p,q){
  const lead=clamp(dist(p,q)/900,.10,.40)*.65;
  return {x:clamp(q.x+(q.vx||0)*lead,L+22,R-22),y:clamp(q.y+(q.vy||0)*lead,T+22,B-22)};
 }
 cpuPassOptions(p){
  const d=this.dir(p.side),possession=this.tactic(p.side)==='Possession',profile=tacticProfile(this.tactic(p.side));
  const opponents=this.ownPlayers(1-p.side),options=[];
  for(const q of this.ownPlayers(p.side)){
   if(q===p||q.slot==='GK')continue;
   const at=this.cpuPassPoint(p,q),length=dist(p,at),gain=(at.x-p.x)*d;
   if(length<45||length>(possession?465:590))continue;
   const v=vec(at.x-p.x,at.y-p.y),speed=clamp((length*1.43+230)*(1+ratingDelta(p,'pass')*.012)*this.assists.cpuPassSpeed,270,1270);
   let margin=180,space=180;
   for(const r of opponents){
    const along=(r.x-p.x)*v.x+(r.y-p.y)*v.y;
    const eta=clamp(along/Math.max(200,speed*.68),0,1.1);
    const x=r.x+(r.vx||0)*Math.min(.22,eta),y=r.y+(r.vy||0)*Math.min(.22,eta);
    const t=(x-p.x)*v.x+(y-p.y)*v.y;
    if(t>16&&t<length-12)margin=Math.min(margin,Math.abs((x-p.x)*v.y-(y-p.y)*v.x)-eta*28);
    space=Math.min(space,Math.hypot(x-at.x,y-at.y));
   }
   if(margin<25||space<46)continue;
   const score=Math.min(margin,110)*1.45+Math.min(space,150)*1.15+clamp(gain,-260,440)*(possession?.48:profile.forwardBias)
    -Math.abs(length-(possession?190:profile.passRange))*(possession?.45:.26)-(q===this.lastCPUPasser&&gain<80?95:0);
   options.push({q,gain,space,margin,length,score});
  }
  return options.sort((a,b)=>b.score-a.score);
 }
 cpuMustAdvance(p){
  if(this.isHuman(p.side)||this.tactic(p.side)!=='Possession')return false;
  const depth=(p.x-this.goalX(1-p.side))*this.dir(p.side);
  if(!this.cpuFlow||this.cpuFlow.side!==p.side)this.cpuFlow={side:p.side,high:depth,progressAt:this.tick,recycles:0};
  const f=this.cpuFlow;
  if(depth>=f.high+135){f.high=depth;f.progressAt=this.tick;f.recycles=0}
  const limit=this.difficulty==='Easy'?2:this.difficulty==='Medium'?3:4;
  return f.recycles>=limit||this.tick-f.progressAt>(this.difficulty==='Easy'?4.5:6.2);
 }
 progressivePass(p){
  const d=this.dir(p.side);
  return this.ownPlayers(p.side).filter(q=>q!==p&&q.slot!=='GK'&&(q.x-p.x)*d>90&&dist(p,q)<570)
   .map(q=>({q,lane:this.laneClearance(p,q,p.side),space:dist(q,this.nearest(1-p.side,q)),gain:(q.x-p.x)*d}))
   .filter(o=>o.lane>32&&o.space>52)
   .sort((a,b)=>(b.gain*.5+b.lane+b.space*.45)-(a.gain*.5+a.lane+a.space*.45))[0]?.q;
 }
 kick(p,x,y,speed,kind,target=null){let b=this.ball;
  const piece=this.piece?.type;
  b.delivery=piece==='Corner'&&kind==='pass'&&target&&dist(p,target)<235?'Short corner':piece;
  this.piece=null;b.receivePoint=null;b.over=false;b.header=false;b.keeperMissed=false;b.lead=false;b.kicker=p;p.headerUntil=0;
  if(kind==='shot'){
   speed=clamp(speed,0,MAX_SHOT_SPEED);
   b.decel=SHOT_DECEL;b.roll=speed*speed/(2*SHOT_DECEL);
  }else if(kind!=='pass'){b.decel=0;b.roll=0}
  let v=kind==='pass'?vec(x-p.x,y-p.y):vec(x-b.x,y-b.y);b.owner=null;b.x=p.x+v.x*13;b.y=p.y+v.y*13;b.vx=v.x*speed;b.vy=v.y*speed;b.lock=.21;b.passer=kind==='pass'?p:null;
  if(b.passer){
   b.x=p.x;b.y=p.y;
   const distance=Math.hypot(x-p.x,y-p.y);
   // Constant rolling resistance: v² = 2as. Leave some run beyond the receiver.
   b.roll=distance+clamp(distance*.23,48,165);
   b.decel=speed*speed/(2*b.roll);
  }b.last=p.side;b.target=target;b.kind=kind;p.think=.5;p.anim=kind==='shot'?.34:.28;p.animKind=kind==='shot'?2:1;p.animX=v.x;p.animY=v.y;}
 pass(p,human=false,through=false,selected=null,point=null,direction=null){
  if(this.ball.owner!==p)return;
  if(this.piece?.type==='Penalty'){this.shoot(p,human,null,null,direction);return}
  const automatic=human&&!selected&&!point,aim=automatic?this.kickDirection(p,direction):null;
  const preset=this.piece?.target;
  let q=selected||(preset&&(!automatic||this.inPassCone(p,preset,aim))?preset:null)||this.choosePass(p,human,through,aim||direction);
  if(!q||q.side!==p.side||q===p){if(automatic)this.eventMsg('No teammate in aim');return false}
  // An explicit player or lead-space tap sets its own aim, rather than
  // being silently redirected by the movement stick.
  const at=point||q,restricted=human?(automatic?aim:direction?this.kickDirection(p,direction):vec(at.x-p.x,at.y-p.y)):null;
  let d=dist(p,q),lead=through?82:0,flight=clamp(d/500,.18,1.1);
  let x=point?clamp(point.x,L+9,R-9):clamp(q.x+this.dir(p.side)*lead+q.vx*flight*.6,L+9,R-9),y=point?clamp(point.y,T+9,B-9):clamp(q.y+q.vy*flight*.6,T+9,B-9);
  if(human&&!point){const at=this.humanPassPoint(p,q,through,restricted);x=at.x;y=at.y}
  const smart=this.smartCPU(p.side)&&!human&&!through&&!point&&!this.piece;
  if(smart){const at=this.cpuPassPoint(p,q);x=at.x;y=at.y}
  const passing=skill(p,'pass'),assist=this.userAssist(p.side);
  let speed=clamp((d*1.43+230)*(1+(passing-72)*.012)*(human?1.09*assist.userPassSpeed:this.opponentAssist(p.side).cpuPassSpeed),270,1270);
  const intendedY=y;
  y=clamp(y+(this.random()-.5)*Math.pow((100-passing)/28,1.5)*d*.075*(human?.72*assist.userPassError:this.opponentAssist(p.side).cpuPassError),T+8,B-8);
  // A noisy kick must not escape the requested angular sector.
  if(restricted&&!this.inPassCone(p,{x,y},restricted))y=intendedY;
  this.meter=null;
  this.kick(p,x,y,speed,'pass',q);this.ball.lead=!!point;this.ball.receivePoint=smart?{x,y}:null;this.stats[p.side].passes++;if(smart)this.lastCPUPasser=p;
  if(!human&&!this.isHuman(p.side)&&this.cpuFlow?.side===p.side){
   if((q.x-p.x)*this.dir(p.side)<75)this.cpuFlow.recycles++;
  }
  if(human&&!this.ball.delivery&&role(p.slot)!=='DEF'&&p.slot!=='GK'&&Math.abs(this.goalX(p.side)-p.x)>100){
   p.runUntil=this.tick+2.05;
   p.runX=clamp(p.x+this.dir(p.side)*225,L+34,R-34);
   p.runY=clamp(p.y+(p.y<q.y?-1:1)*65,T+32,B-32);
  }
  if(human){this.userPassTarget=q;this.eventMsg((through?'Through ball to ':'Pass to ')+q.name.split(' ').at(-1))}
 }
 // A lofted delivery is targeted at a runner; it cannot be intercepted
 // until descending, then uses the same contested-header system as corners.
 loft(p,human=false,aim=null){
  if(this.ball.owner!==p)return;
  if(this.piece&&(human||this.piece.type==='Penalty'||this.piece.type==='Throw-in')){this.pass(p,human,false,null,null,aim);return}
  const d=this.dir(p.side),gx=this.goalX(p.side),depth=(p.x-this.goalX(1-p.side))*d;
  if(depth<840&&!this.piece){this.clearance(p,human,aim);return}
  const direction=human&&!this.piece?this.kickDirection(p,aim):aim;
  const directional=direction&&Math.hypot(direction.x,direction.y)>.15;
  const crossPoint=q=>({x:clamp(q.x+d*45,L+35,R-35),y:clamp(q.y+(q.vy||0)*.18,T+22,B-22)});
  const q=this.ownPlayers(p.side).filter(q=>q!==p&&q.slot!=='GK'&&dist(p,q)>65&&dist(p,q)<1000&&(!human||this.piece||this.inPassCone(p,q,direction)&&this.inPassCone(p,crossPoint(q),direction)))
   .map(q=>({q,score: (role(q.slot)==='FWD'?90:0)+clamp((q.x-p.x)*d,-400,400)*.35
    -Math.abs(q.y-CY)*.65-Math.abs(q.x-gx)*.22+Math.min(180,dist(q,this.nearest(1-p.side,q)))*.8
    +(directional?vec(q.x-p.x,q.y-p.y).x*direction.x*400+vec(q.x-p.x,q.y-p.y).y*direction.y*400:0)}))
   .sort((a,b)=>b.score-a.score)[0]?.q;
  if(!q){if(human&&!this.piece)this.eventMsg('No teammate in aim');else this.clearance(p,human,aim);return}
  const point=crossPoint(q);
  this.pass(p,human,false,q,point,human?direction:null);
  if(this.ball.kind==='pass'){this.ball.delivery='Cross';this.ball.lead=false;this.eventMsg('Cross to '+q.name.split(' ').at(-1))}
 }
 clearance(p,human=false,aim=null){
  if(this.ball.owner!==p)return;
  if(this.piece?.type==='Penalty'||this.piece?.type==='Throw-in'){this.pass(p,human,false,null,null,aim);return}
  const d=this.dir(p.side),a=human?this.kickDirection(p,aim):aim&&Math.hypot(aim.x,aim.y)>.15?vec(aim.x,aim.y):{x:d,y:(p.y<CY?-1:1)*.38};
  // Player clearances follow the actual aim; CPU defaults safely upfield.
  const v=human?a:vec(a.x*d>.15?a.x:d*.65,a.y);
  const power=clamp(630+ratingDelta(p,'pass')*5,470,820);
  this.meter=null;this.spacePress=null;
  this.kick(p,this.ball.x+v.x*800,this.ball.y+v.y*800,power,'clearance');
  this.ball.delivery='Clearance';this.ball.decel=power*power/(2*850);this.ball.roll=850;
  this.eventMsg('Cleared by '+p.name.split(' ').at(-1));
 }
 finishShot(){
  const shot=this.meter;
  this.meter=null;
  if(!shot||this.ball.owner!==shot.player)return;
  const delta=shot.progress-shot.center;
  const miss=clamp((Math.abs(delta)-shot.width)/.22,0,1);
  this.shoot(shot.player,true,shot.y,{miss,power:shotPowerFactor(shot),header:shot.header,label:miss===0?'Perfect':delta<0?'Early':'Late'});
 }
 shoot(p,human=false,selectedY=null,timing=null,direction=null){
  if(this.ball.owner!==p)return;
  if(this.piece?.type==='Throw-in'){this.pass(p,human,false,null,null,direction);return}
  const shooting=skill(p,'shot'),header=timing?.header??(p.headerUntil>this.tick),assist=this.userAssist(p.side),cpu=this.opponentAssist(p.side);
  if(human&&!timing){
   if(this.meter?.player.side===this.user){this.finishShot();return}
   this.spacePress=null;this.flash=0;p.shield=Math.max(p.shield,assist.shootShield);
   const a=this.kickDirection(p,direction),distanceToGoal=Math.abs(this.goalX(p.side)-p.x);
   const projected=a.x*this.dir(p.side)>.15?p.y+a.y/Math.abs(a.x)*distanceToGoal:CY+(a.y||(p.y>CY?-1:1))*(GOAL-24);
   const y=clamp(selectedY??projected,CY-GOAL+8,CY+GOAL-8);
   const distance=Math.hypot(this.goalX(p.side)-p.x,y-p.y);
   const maxSpeed=shotSpeed(shooting,assist,cpu,true,header);
   this.meter={player:p,y,header,distance,maxRange:maxSpeed*maxSpeed/(2*SHOT_DECEL)+13,
    progress:0,center:.54+this.random()*.24,width:shotTimingWidth(shooting,assist,distance)};
   return;
  }
  this.userPassTarget=null;
  let gx=this.goalX(p.side),d=Math.abs(gx-p.x),m=this.movement();
  let aimY=selectedY!==null?clamp(selectedY,CY-GOAL+8,CY+GOAL-8):CY+(human&&m.y?m.y*(GOAL-16):(this.random()-.5)*(GOAL*1.6));
  const miss=timing?.miss??0;
  if(!human){
   const keeper=this.ownPlayers(1-p.side)[0];
   const far=Math.abs(keeper.y-CY)<8?(this.random()<.5?-1:1):keeper.y>CY?-1:1;
   const corner=CY+far*(GOAL-29-this.random()*12);
   aimY=corner+(corner-p.y)*35/Math.max(70,d);
  }
  const defender=this.nearest(1-p.side,p),pressure=clamp(1-dist(p,defender)/105,0,1);
  const distance=Math.hypot(gx-p.x,aimY-p.y);
  const longRange=clamp((distance-350)/650,0,2);
  // A small angular error becomes a large aiming error over a long distance.
  // Even green release isn't an automatic goal from outside the box.
  const rangeSpread=430*Math.pow(longRange,1.45)*(human?.86+assist.userShotSpread*.14:cpu.cpuShotSpread);
  const spread=(Math.pow((100-shooting)/28,1.45)*29+d*.07+Math.max(0,d-420)*.30+pressure*75)*(human?.52*assist.userShotSpread:cpu.cpuShotSpread*(d<320?.79:1))+rangeSpread;
  if(!human&&!header&&this.random()<clamp(.095+(d-180)*.0005+pressure*.21+(75-shooting)*.005+cpu.cpuMissBonus,.035,.48+cpu.cpuMissBonus)){
   const sign=this.random()<.5?-1:1;
   aimY=CY+sign*(GOAL+25+this.random()*90);
  }
  aimY+=(this.random()-.5)*spread;
  if(miss)aimY+=(this.random()<.5?-1:1)*miss*(95+this.random()*100)*(1+longRange*1.55);
  // A first-time header is harder to direct and carries less power than a kick.
  if(header){
   const rival=this.nearest(1-p.side,p),pressure=clamp(1-dist(p,rival)/85,0,1);
   const wideChance=clamp(.35+(75-shooting)*.005+pressure*.19+(miss*.16)-(human?.09:0),.20,.72);
   if(this.random()<wideChance){
    const side=this.random()<.5?-1:1,wide=CY+side*(GOAL+25+this.random()*100);
    // Place the intended crossing point outside the posts (not just the
    // virtual aim point beyond the line).
    const b=this.ball,ratio=(Math.abs(gx-b.x)+35)/Math.max(1,Math.abs(gx-b.x));
    aimY=b.y+(wide-b.y)*ratio;
   }else aimY+=(this.random()-.5)*(108+pressure*65);
  }
  const power=shotSpeed(shooting,assist,cpu,human,header,timing?.power??(1-.48*miss));
  this.kick(p,gx+this.dir(p.side)*35,aimY,power,'shot');this.ball.header=header;this.stats[p.side].shots++;this.passChains[p.side]=0;
  this.eventMsg(header?(timing?timing.label+' header':'Header')+' · '+p.name.split(' ').at(-1):timing?timing.label+' · '+p.name.split(' ').at(-1):p.name.split(' ').at(-1)+' shoots!');
 }
 // The ball is always carried in the direction of travel, including vertical
 // dribbles. Retain the last heading when a player stops to shield it.
 dribbleHeading(p){
  return Math.hypot(p.vx,p.vy)>1?vec(p.vx,p.vy):vec(p.dribbleX??p.face??this.dir(p.side),p.dribbleY??0);
 }
 dribblePoint(p){
  const h=this.dribbleHeading(p),reach=15+Math.sin(p.phase||0)*2;
  return {x:clamp(p.x+h.x*reach,L+2,R-2),y:clamp(p.y+h.y*reach+5,T+2,B-2)};
 }
 syncBall(p){const at=this.dribblePoint(p);this.ball.x=at.x;this.ball.y=at.y}
 tackleReach(p,o,human=false){
  const h=this.dribbleHeading(o),b=this.dribblePoint(o);
  const forward=(p.x-o.x)*h.x+(p.y-o.y)*h.y;
  // A pursuer cannot reach through the carrier's body, even at close range.
  // A square side challenge or an interception from in front can win it.
  return forward>=-0.01&&dist(p,b)<=(human?26:this.opponentAssist(p.side).cpuTackleRadius)&&dist(p,o)<=38;
 }
 tackle(p,human=false){
  const o=this.ball.owner;
  if(!o||o.side===p.side)return;
  const d=dist(p,o),reachable=this.tackleReach(p,o,human);
  if(human){
   if(d>65)return;
   if(o.shield>0||!reachable||p.challenge>0){
    this.buffer={p,o,until:this.tick+.34};
    return;
   }
   this.buffer=null;
  }else if(!reachable||o.shield>0||p.think>.02||p.challenge>0)return;
  const cpu=this.opponentAssist(p.side),assist=this.userAssist(p.side);
  p.challenge=human?.43:cpu.cpuTackleCooldown;p.think=p.challenge;p.anim=.30;p.animKind=3;p.animX=(o.x-p.x)/Math.max(d,1);p.animY=(o.y-p.y)/Math.max(d,1);
  const edge=skill(p,'def')-controlSkill(o);
  const chance=human?clamp(.76+edge*.015+(d<32?.10:0),.39,.97):clamp((this.isHuman(p.side)?assist.userAutoTackle:cpu.cpuTackleChance)+edge*.018*(this.isHuman(p.side)?1:cpu.cpuTackleScale),(this.isHuman(p.side)||this.difficulty==='Hard')?.22:.08,.95);
  if(this.random()<chance){
   this.give(p,human?.9:.45);this.stats[p.side].tackles++;
   if(human)this.eventMsg('Clean tackle!');
  }else if(this.random()<(human?.47:.14)){
   this.stats[p.side].fouls++;
   const gx=this.goalX(o.side),pen=Math.abs(gx-o.x)<250&&Math.abs(o.y-CY)<260;
   this.setPiece(o.side,pen?gx-this.dir(o.side)*174:o.x,pen?CY:o.y,(pen?'Penalty':'Free kick')+' · Foul by '+p.name);
  }
 }
 move(p,x,y,dt,sprint=false,throttle=1){
  let d=Math.hypot(x,y),v=vec(x,y),speed=1.10*clamp(86+ratingDelta(p,"pace")*1.65,49,132)*1.12*(p.slot==='GK'?.78:1)*(this.ball.owner===p?.93:1)*(sprint?1.30:1)*(.66+p.energy*.0034)*throttle*(this.isHuman(p.side)?1:(this.ball.owner?.side===p.side||!this.ball.owner&&this.ball.target?.side===p.side)?this.assists.attackSpeed:this.assists.cpuSpeed);
  if(d<3){p.vx=p.vy=0;p.energy=clamp(p.energy+.24*dt,22,100);return}
  p.phase=(p.phase||0)+speed*dt*.155;
  const oldX=p.x,oldY=p.y;p.x=clamp(p.x+v.x*speed*dt,L+6,R-6);p.y=clamp(p.y+v.y*speed*dt,T+6,B-6);p.vx=(p.x-oldX)/Math.max(dt,1e-6);p.vy=(p.y-oldY)/Math.max(dt,1e-6);p.dribbleX=v.x;p.dribbleY=v.y;if(Math.abs(v.x)>.1)p.face=v.x>0?1:-1;
  // Energy is scaled to a five-minute real-time match. Continuous
  // sprinting is costly across a half, not by minute ten.
  const endurance=clamp(1-ratingDelta(p,"stamina")*.021,.48,1.58);
  p.energy=clamp(p.energy+(sprint?-.32*endurance:.105*(1+ratingDelta(p,"stamina")*.014))*dt,22,100);
 }
 changeShape(name){
  if(!this.paused||this.ended||this.multiplayer||!Object.hasOwn(formations,name))return false;
  if(name===this.shape)return true;
  const assigned=assignPositions(this.sheet(),name);
  if(assigned.some(p=>!p))return false;
  assigned.forEach((p,i)=>Object.assign(p,{i,slot:FORMATIONS[name][i],hx:formations[name][i][0],hy:formations[name][i][1]}));
  this.shape=name;this.planAt=0;return true;
 }
 // Pick useful off-ball pockets around a planned role, not a rigid running
 // lane. The same system serves both human teams and computer opponents.
 supportPocket(p,base,carrier,reserved,d,goal,minDepth,maxDepth){
  const opponents=this.ownPlayers(1-p.side),mates=this.ownPlayers(p.side);
  let best=null,bestScore=-Infinity;
  for(const dx of [0,75,-75,145])for(const dy of [0,-100,100]){
   const depth=clamp(base.x+dx,minDepth,maxDepth),y=clamp(base.y+dy,T+47,B-47);
   const candidate={x:goal+d*depth,y};
   const space=Math.min(180,...opponents.map(q=>Math.hypot(q.x+(q.vx||0)*.15-candidate.x,q.y+(q.vy||0)*.15-y)));
   const teammate=Math.min(150,...mates.filter(q=>q!==p&&q!==carrier).map(q=>dist(q,candidate)),...reserved.map(q=>dist(q,candidate)));
   const lane=this.laneClearance(carrier,candidate,p.side);
   const length=dist(carrier,candidate);
   const stable=p.supportTarget?dist(p.supportTarget,candidate)*.13:0;
   const score=space*1.05+teammate*.62+Math.min(lane,100)*1.35
    -Math.abs(dx)*.42-Math.abs(dy)*.40-Math.max(0,length-360)*.56
    -dist(p,candidate)*.06-stable+(dx>0?10:0);
   if(score>bestScore){bestScore=score;best={x:depth,y}}
  }
  if(best)p.supportTarget={x:goal+d*best.x,y:best.y};
  return best||base;
 }
 plan(side){
  const b=this.ball,d=this.dir(side),goal=this.goalX(1-side),len=R-L,assist=this.opponentAssist(side);
  const team=this.ownPlayers(side).filter(p=>p.slot!=='GK'),opponents=this.ownPlayers(1-side).filter(p=>p.slot!=='GK');
  const own=(b.owner?.side??b.last)===side;
  const tactic=this.tactic(side),profile=tacticProfile(tactic),high=tactic==='High press',deep=tactic==='Defensive'||tactic==='Counterattack',possession=tactic==='Possession',wingPlay=tactic==='Wing play',centralPlay=tactic==='Central attack';
  const depth=p=>(p.x-goal)*d;
  const carrier=b.owner||b.target||b,z=clamp(depth(b),50,len-35),wing=b.y-CY,box=z<430;
  const control=side===this.user?this.current():null;
  const available=team.filter(p=>p!==control);
  const backs=team.filter(p=>p.slot==='CB');
  const mids=team.filter(p=>role(p.slot)==='MID');
  const forwards=team.filter(p=>role(p.slot)==='FWD');
  const pivot=mids.filter(p=>p!==carrier&&p!==control).sort((a,c)=>(a.slot==='DM'?-1:a.hx)-(c.slot==='DM'?-1:c.hx))[0];
  const dangerous=opponents.filter(p=>role(p.slot)==='FWD'||p.slot==='AM');
  const threatDepth=Math.min(1700,...dangerous.map(depth));
  const recovering=!own&&this.lastTurnover?.side!==undefined&&this.lastTurnover.side!==side&&this.tick-this.lastTurnover.at<2.8;
  const oldPress=available.find(p=>p.job==='press');
  const idlePress=this.smartCPU(side)&&b.owner?.side===1-side&&(b.owner.idleOnBall||0)>.85;
  for(const p of team){p.job='shape';p.mark=null;p.running=false;p.recovering=recovering;if(!own)p.supportTarget=null}
  // A single presser and a separate goal-side screen. Center backs do not
  // abandon the line chasing a distant midfielder.
  let press=null,cover=null,secondPress=null;
  if(!own||!b.owner&&!b.target){
   const cost=p=>dist(p,b)+Math.max(0,depth(p)-z)*(idlePress?.15:.8)+(p.slot==='CB'&&z>460?(idlePress?40:180):0)-(p===oldPress?38:0);
   press=available.slice().sort((p,q)=>cost(p)-cost(q))[0];
   if(press&&(idlePress||!deep||z<1400||dist(press,b)<190||!b.owner))press.job='press';else press=null;
   cover=available.filter(p=>p!==press).sort((p,q)=>{
    const value=r=>Math.hypot(depth(r)-(z-130),r.y-(CY+wing*.55))+(r.slot==='CB'&&z>500?140:0)+(depth(r)>z?160:0);
    return value(p)-value(q);
   })[0];
   if(cover)cover.job='cover';
   if((high&&assist.markLimit>0&&z>1250||idlePress&&(b.owner.idleOnBall||0)>2.1)&&press&&b.owner?.side===1-side){
    secondPress=available.filter(p=>p!==press&&p!==cover&&p.slot!=='CB'&&dist(p,b)<430).sort((p,q)=>cost(p)-cost(q))[0];
    if(secondPress)secondPress.job='press2';
   }
  }
  // Zonal defense: closely track at most two genuine dangerous runners,
  // and leave space rather than mirroring every opposing player's movement.
  if(!own){
   const free=available.filter(p=>p!==press&&p!==cover&&p!==secondPress&&role(p.slot)!=='FWD');
   const threats=opponents.filter(q=>q!==b.owner&&depth(q)<Math.min(930,z+275)&&Math.abs(q.y-CY)<405)
    .sort((a,c)=>depth(a)-depth(c));
   for(const q of threats.slice(0,Math.min(assist.markLimit,box?2:1))){
    free.sort((a,c)=>dist(a,q)-dist(c,q));
    if(free.length&&dist(free[0],q)<(box?390:280))free.shift().mark=q;
   }
  }
  // Keep a minimum of two center backs plus a holding midfielder behind
  // attacks, while wide players and other midfielders run with the ball.
  const forwardRunners=forwards.filter(p=>p!==carrier&&p!==control);
  const runner=forwardRunners.sort((a,c)=>Math.abs(a.hy-.5)-Math.abs(c.hy-.5))[Math.floor(this.tick/2.4)%Math.max(1,forwardRunners.length)];
  const advancedMids=mids.filter(p=>p!==pivot&&p!==carrier&&p!==control);
  const outlet=advancedMids.slice().sort((a,c)=>Math.abs(CY+(a.hy-.5)*(B-T)-b.y)-Math.abs(CY+(c.hy-.5)*(B-T)-b.y))[0];
  const wideBacks=team.filter(p=>p.slot==='LB'||p.slot==='RB');
  const overlapping=wideBacks.filter(p=>p!==carrier&&p!==control).sort((a,c)=>Math.abs(CY+(a.hy-.5)*(B-T)-b.y)-Math.abs(CY+(c.hy-.5)*(B-T)-b.y))[0];
  const reserved=[];
  const attackLine=clamp(Math.min(z-565,threatDepth-88)+(high?45:deep?-90:0),135,1280);
  const defendLine=clamp(Math.min(z-190,threatDepth-65)+profile.depth-assist.defendDrop,70,high?1340:1180);
  // Plan the attacking threats first, reserving different passing channels.
  const ordered=[...forwards,...advancedMids,...team.filter(p=>!forwards.includes(p)&&!advancedMids.includes(p))];
  for(const p of ordered){
   const back=role(p.slot)==='DEF',central=p.slot==='CB',wide=Math.abs(p.hy-.5)>.28;
   const flank=Math.sign(p.hy-.5)||1;
   let x,y;
   if(own){
    if(central){
     // The rest defense never follows the entire attack into the box.
     x=attackLine;y=CY+(p.hy-.5)*810+wing*.13;
    }else if(p===pivot||p.slot==='DM'){
     x=Math.max(attackLine+120,Math.min(z-195,z-310+(high?70:possession?85:deep?-100:0)));
     y=CY+(p.hy-.5)*550+wing*.2;
    }else if(back){
     const canOverlap=p===overlapping&&!deep&&z>850&&backs.length>=2;
     if(canOverlap){x=z+(wingPlay?175:115);y=CY+flank*(wingPlay?490:centralPlay?250:375)+wing*.18;p.running=true}
     else{x=Math.max(attackLine+70,z-345);x=Math.min(x,1550);y=CY+flank*450+wing*.10;}
    }else if(role(p.slot)==='FWD'){
     const centralForward=p.slot==='ST';
     x=z+(p===runner?285:centralForward?205:155)+(high?50:possession?-35:tactic==='Counterattack'?55:deep?-40:0)+(!this.isHuman(side)&&this.difficulty!=='Easy'?65:0);
     // Stagger runs rather than crowding the same point under the goal.
     if(z>len-440)x=centralForward?len-95:Math.min(len-95,z+(p===runner?155:85));
     y=centralForward?CY+((Math.abs(p.hy-.5)<.06?(wing>0?-1:1):flank)*(z>len-520?100:130)):
      CY+flank*(z>len-510?215:325)*profile.width+wing*.24;
     p.running=true;
    }else{
     x=p===outlet?z-(possession?95:65):z+145+(high?65:possession?-70:deep?-70:0);
     if(z>len-440)x=p===outlet?z-170:len-215;
     y=CY+(p.hy-.5)*850*profile.width+(p===outlet?wing*.52:wing*.24);
     if(Math.abs(y-b.y)<115)y=b.y+(b.y>CY?-1:1)*155;
     p.running=true;
    }
    if(p!==carrier&&p!==control&&!central&&p!==pivot&&p.slot!=='DM'&&(role(p.slot)!=='DEF'||p.running)){
     const ahead=role(p.slot)==='FWD'||p!==outlet;
     const minDepth=ahead?Math.min(len-120,z+35):Math.max(55,z-190);
     const maxDepth=Math.min(len-42,z+(ahead?(possession?280:tactic==='Counterattack'?410:385):65));
     const pocket=this.supportPocket(p,{x,y},carrier,reserved,d,goal,Math.min(minDepth,maxDepth),maxDepth);
     x=pocket.x;y=pocket.y;
    }
    if(p!==carrier&&p!==control)reserved.push({x:goal+d*clamp(x,45,len-42),y});
   }else{
    // Collapse centrally between the ball and goal, then recover the
    // midfield line. The press/cover players are the only special pursuers.
    if(back){x=defendLine+(central?0:Math.min(75,z*.15));y=CY+(p.hy-.5)*(box?620:900)*(deep?.78:1)*assist.defendWidth+wing*.30;}
    else if(role(p.slot)==='MID'){x=clamp(Math.min(z-105,defendLine+240)+(p.hx-.45)*290,115,1550);y=CY+(p.hy-.5)*(box?630:950)*(deep?.78:1)*assist.defendWidth+wing*.30;}
    else{x=clamp(z+(deep?-160:115)+(p.hx-.7)*290,300,1900);y=CY+(p.hy-.5)*1050*(deep?.85:1)+wing*.20;}
    if(p===cover){x=clamp(z-(box?85:155)-assist.pressGap*.6,65,len-55);y=CY+wing*(box?.75:.58)}
    if(p.mark){
     const q=p.mark,weight=(box?.52:.34)*assist.markWeight,markX=Math.max(60,depth(q)-100);
     x+= (markX-x)*weight;
     y+=(q.y+(CY-q.y)*.19-y)*weight;
    }
   }
   p.tx=goal+d*clamp(x,45,len-42);p.ty=clamp(y,T+45,B-45);
  }
 }
 weakKeeper(side){return this.multiplayer||side!==this.user}
 ai(p,dt){
  const b=this.ball,d=this.dir(p.side),has=b.owner===p,opp=b.owner&&b.owner.side!==p.side,assist=this.opponentAssist(p.side);
  if(p.slot==='GK'){
   const weaker=this.weakKeeper(p.side);
   let gx=this.goalX(1-p.side),target={x:gx+d*20,y:clamp(CY+(b.y-CY)*(.28+.24*clamp(1-Math.abs(b.x-gx)/650,0,1)),CY-GOAL+19,CY+GOAL-19)};
   if(has){if(p.think<=0){const q=this.progressivePass(p)||this.choosePass(p,false);if(q&&this.laneClearance(p,q,p.side)>24)this.pass(p,false,false,q);else this.clearance(p)}return}
   if(b.kind==='shot'&&b.last!==p.side&&b.vx*d<0){
    const eta=(p.x-b.x)/b.vx;
    const aim=clamp(b.y+b.vy*eta,CY-GOAL-12,CY+GOAL+12);
    if(eta>0&&eta<(weaker?.185:.255)+(p.ovr-70)*.002-assist.keeperSaveDelta*.35&&Math.abs(aim-p.y)>12&&!(p.dive>0)){
     p.dive=.46;p.diveDir=Math.sign(aim-p.y);
    }
    if(p.dive>0){
     p.vx=0;p.vy=clamp((aim-p.y)/dt,-(weaker?265:360)*assist.cpuSpeed,(weaker?265:360)*assist.cpuSpeed);
     p.y+=p.vy*dt;return;
    }
   }
   if(Math.abs(b.x-gx)<82&&Math.abs(b.y-CY)<125&&!b.owner){target={x:b.x,y:b.y}}
   else if(opp&&Math.abs(b.x-gx)<60&&Math.abs(b.y-CY)<95){target={x:b.x,y:b.y};if(dist(p,b.owner)<20)this.tackle(p)}
   this.move(p,target.x-p.x,target.y-p.y,dt,true,weaker?.85:1);return;
  }
  if(has){
   const tactic=this.tactic(p.side),profile=tacticProfile(tactic),possession=tactic==='Possession',wingPlay=tactic==='Wing play',central=tactic==='Central attack',counter=tactic==='Counterattack';
   let gx=this.goalX(p.side),op=this.nearest(1-p.side,p),close=dist(p,op),goalDist=Math.abs(gx-p.x);
   const offset=Math.abs(p.y-CY),urge=this.cpuMustAdvance(p);
   if(p.think<=0){
    const settled=this.tick>= (p.settleUntil||0)||p.headerUntil>this.tick;
    const smart=this.smartCPU(p.side);
    const shootingLane=this.laneClearance(p,{x:gx,y:CY},p.side,false);
    const goodAngle=offset<245+Math.max(0,310-goalDist)*.18;
    const cleanChance=shootingLane>25||goalDist<170;
    if(settled&&goalDist<(possession&&!urge?(smart?355:315):400)&&goodAngle&&(cleanChance||close<55&&goalDist<245)&&(goalDist<(smart&&shootingLane>65?350:285)||close<150||p.headerUntil>this.tick)){
     this.shoot(p);return;
    }
    const options=smart?this.cpuPassOptions(p):null;
    const progressive=smart?options.filter(o=>o.gain>90&&o.space>55).sort((a,b)=>(b.score+b.gain*.38)-(a.score+a.gain*.38))[0]?.q:this.progressivePass(p);
    const q=urge?progressive:smart?options[0]?.q:this.choosePass(p,false);
    // A possession side must control the reception before recycling it.
    const hold=smart?(possession?(close<105?.40:.72):(close<105?.28:.46)):possession&&!this.isHuman(p.side)?.64:0;
    if(q&&this.tick-(p.receivedAt??0)>=Math.max(hold,.16)){
     const gain=(q.x-p.x)*d,space=dist(q,this.nearest(1-p.side,q));
     const urgent=!urge&&close<(smart?116:100)&&gain>(smart?-240:-45)&&dist(p,q)<450;
     const lane=this.laneClearance(p,q,p.side);
     const recycle=possession&&!urge&&dist(p,q)<(smart?345:300)&&gain>-180&&space>70&&lane>30&&(close<210||gain>40);
     const switchWing=wingPlay&&goalDist>370&&Math.abs(q.y-CY)>Math.abs(p.y-CY)+85&&gain>-75&&dist(p,q)<540&&lane>32;
     const direct=counter&&gain>145&&space>55&&dist(p,q)<660&&lane>28;
     if((urge&&gain>90||urgent||recycle||switchWing||direct||gain>145&&space>95&&dist(p,q)<540&&close<195||offset>220&&goalDist<280&&Math.abs(q.y-CY)<140)&&space>(this.difficulty==='Easy'?38:55)&&lane>(this.difficulty==='Easy'?25:32)){
      this.pass(p,false,false,q);return;
     }
    }
    // If the preferred receiver is marked, use a genuinely open forward
    // option under pressure instead of giving the ball away.
    if(smart&&progressive&&settled&&(close<150||urge)&&this.tick-(p.receivedAt??0)>Math.max(hold,.26)){
     this.pass(p,false,false,progressive);return;
    }
    if(smart&&close<80&&options.length&&this.tick-(p.receivedAt??0)>.33){
     const outlet=options.find(o=>o.gain>-260);
     if(outlet){this.pass(p,false,false,outlet.q);return}
    }
    if(!this.isHuman(p.side)&&goalDist<420&&offset>280&&close<145&&this.difficulty!=='Easy'){this.loft(p);return}
    p.think=.09;
   }
   const ahead=(op.x-p.x)*d;
   const evade=ahead>-8&&close<155&&goalDist>210?(p.y>=op.y?1:-1)*Math.min(100,155-close):0;
   const laneY=wingPlay&&goalDist>410?CY+(p.y<CY?-1:1)*430:CY;
   let lateral=clamp((laneY-p.y)*(central?.55:.22),-85,85)+evade;
   const activeAttack=!this.isHuman(p.side)&&this.difficulty!=='Easy';
   let forward=goalDist<150&&offset>150?12:urge?150:135*profile.dribble;
   if(activeAttack&&goalDist>170){
    let best=-Infinity,bestForward=forward;const desiredLateral=lateral;
    const angles=close<185?[[145,-100],[145,0],[145,100],[45,-145],[45,145],[-70,-120],[-70,120]]:[[145,-100],[145,-50],[145,0],[145,50],[145,100]];
    for(const [dx,dy] of angles){
     const point={x:clamp(p.x+d*dx,L+25,R-25),y:clamp(p.y+dy,T+35,B-35)};
     const space=dist(point,this.nearest(1-p.side,point));
     const lane=this.laneClearance(p,point,p.side,false);
     const heading=this.dribbleHeading(p),turn=(heading.x*d*dx+heading.y*dy)/Math.max(1,Math.hypot(dx,dy));
     const value=Math.min(space,180)*.88+Math.min(lane,100)*1.65+dx*(urge?.42:.30)-Math.abs(dy-desiredLateral)*.18+turn*14;
     if(value>best){best=value;lateral=point.y-p.y;bestForward=(point.x-p.x)*d}
    }
    forward=bestForward;
   }
   this.move(p,d*forward,urge?lateral*.85:lateral,dt,activeAttack||urge||(!possession&&close<270)||goalDist<550||counter, activeAttack?1:possession&&goalDist>500&&!urge?.87:1);return;
  }
  if(!b.owner&&b.target===p){
   // A normal CPU pass has a destination: move into the receiving pocket
   // instead of abandoning it and running straight at the oncoming ball.
   const at=this.smartCPU(p.side)&&b.receivePoint&&b.kind==='pass'&&dist(p,b)>85?b.receivePoint:{x:b.x+b.vx*.08,y:b.y+b.vy*.08};
   this.move(p,at.x-p.x,at.y-p.y,dt,true);return
  }
  if(p.runUntil>this.tick&&(b.owner?.side??b.last)===p.side&&b.kind!=='shot'){
   this.move(p,p.runX-p.x,p.runY-p.y,dt,true);return
  }else if((b.owner?.side??b.last)!==p.side)p.runUntil=0;
  const carrier=b.owner||b,range=dist(p,carrier);
  const danger=Math.abs(b.x-this.goalX(1-p.side))<390;
  if(opp&&range<=38&&carrier.shield<=0){
   this.tackle(p);if(b.owner===p)return;
  }
  const stepping=opp&&p.job==='cover'&&range<assist.coverRange&&(p.x-carrier.x)*d<0;
  if(!has&&(opp||!b.owner)&&(p.job==='press'||p.job==='press2'||stepping||(opp&&range<36))){
   const lead=clamp(range/410,.04,.52);
   const gap=opp?(carrier.shield>0?25:7):0;
   const time=opp?lead:Math.min(.14,range/(Math.hypot(b.vx,b.vy)||1));
   if(opp){
    // In accessible modes, defenders jockey instead of sprinting into every
    // possession: hold a real gap, leaving room for dribbles and passes.
    if(assist.pressGap>0&&(this.difficulty==='Easy'||carrier.shield>0||range>assist.pressGap+60)&&!(this.smartCPU(p.side)&&(carrier.idleOnBall||0)>.85&&carrier.shield<=0)){
     const ball=this.dribblePoint(carrier),away=vec(p.x-ball.x,p.y-ball.y);
     const buffer=this.smartCPU(p.side)&&carrier.shield>0?Math.max(assist.pressGap,37):assist.pressGap;
     const target={x:ball.x+away.x*buffer+carrier.vx*time*.24,y:ball.y+away.y*buffer+carrier.vy*time*.24};
     this.move(p,target.x-p.x,target.y-p.y,dt,assist.pressSprint&&range>assist.pressGap+90);return;
    }
    const h=this.dribbleHeading(carrier),rx=p.x-carrier.x,ry=p.y-carrier.y,along=rx*h.x+ry*h.y;
    const cross=rx*(-h.y)+ry*h.x,flank=cross<0?-1:1;
    const ball=this.dribblePoint(carrier);
    // When chasing from behind, take a route around the carrier rather than
    // overlapping them or stealing through their back.
    const side=along<1?flank*(Math.abs(cross)<15?38:28):p.job==='press2'&&range>70?flank*42:0;
    const advance=along<1?Math.max(12,gap):gap;
    const tx=ball.x+carrier.vx*time+h.x*advance-h.y*side;
    const ty=ball.y+carrier.vy*time+h.y*advance+h.x*side;
    this.move(p,tx-p.x,ty-p.y,dt,range>24);
   }else this.move(p,carrier.x+carrier.vx*time-p.x,carrier.y+carrier.vy*time-p.y,dt,range>36);
   return;
  }
  let tx=p.tx,ty=p.ty;
  for(const q of this.ownPlayers(p.side)){
   if(q===p)continue;
   const r=dist(p,q);
   if(r<62){tx+=(p.x-q.x)*(62-r)/Math.max(r,1);ty+=(p.y-q.y)*(62-r)/Math.max(r,1)}
  }
  const dx=clamp(tx,L+22,R-22)-p.x,dy=clamp(ty,T+22,B-22)-p.y;
  const work=Math.hypot(dx,dy);
  const sprint=(p.running&&work>90)||(p.recovering&&dx*d<0&&work>65)||(work>125&&(p.job==='cover'||dx*d<0&&opp));
  this.move(p,dx,dy,dt,sprint);
 }
 setPiece(side,x,y,msg){
  this.lastCPUPasser=null;this.cpuFlow=null;this.passChains=[0,0];for(const p of this.players)p.runUntil=0;
  this.meter=this.buffer=this.spacePress=this.userPassTarget=this.piece=null;
  Object.assign(this.ball,{owner:null,vx:0,vy:0,x,y,kind:'',target:null});
  const type=msg.split(' · ')[0];
  if(type==='Corner'){
   this.stats[side].corners++;
   const previous=this.cornerRun;
   this.cornerRun={side,count:previous?.side===side&&this.tick-previous.at<12?previous.count+1:1,at:this.tick};
  }else this.cornerRun=null;
  if(type==='Throw-in')this.stats[side].throws++;
  this.restart={side,x,y,type,time:1};this.eventMsg(msg);
 }
 arrange(r){
  const {side,type}=r,d=this.dir(side),gx=this.goalX(side),team=this.ownPlayers(side);
  const p=type==='Goal kick'?team[0]:type==='Penalty'?team.find(q=>q.slot==='ST'):this.nearest(side,r);
  const mates=team.filter(q=>q!==p&&q.slot!=='GK').sort((a,b)=>b.hx-a.hx);
  const rivals=this.ownPlayers(1-side).filter(q=>q.slot!=='GK').sort((a,b)=>a.hx-b.hx);
  const put=(q,x,y)=>Object.assign(q,{x:clamp(x,L+9,R-9),y:clamp(y,T+9,B-9),vx:0,vy:0});
  put(p,r.x,r.y);
  let target=null,shortCorner=false;
  if(type==='Goal kick'){
   // Restart with both sides back in formation, with no opponent in the
   // defending penalty area. Two center backs offer safe short outlets.
   const ownGoal=this.goalX(1-side);
   for(const q of this.players){
    const h=this.homePos(q),qd=this.dir(q.side);
    const x=q.side===side?h.x:ownGoal+d*Math.max(380,(h.x-ownGoal)*d);
    put(q,x,h.y);
    Object.assign(q,{face:qd,dribbleX:qd,dribbleY:0,think:0,challenge:0,dive:0,anim:0,mark:null,job:null});
   }
   const backs=mates.filter(q=>q.slot==='CB');
   backs.slice(0,2).forEach((q,i)=>put(q,ownGoal+d*245,CY+(i?1:-1)*145));
   put(p,ownGoal+d*58,CY);
   target=backs[0]||mates.slice().sort((a,b)=>dist(p,a)-dist(p,b))[0];
   this.replayBuffer?.clear();
  }else if(type==='Corner'){
   const sign=r.y<CY?-1:1;
   for(let i=0;i<4;i++){
    const y=CY+sign*(145-i*90),x=gx-d*(100+i*40);
    put(mates[i],x,y);put(rivals[i],x+d*43,y-28*sign);
   }
   put(mates[4],gx-d*145,p.y-sign*105);
   // Vary the delivery: consecutive corners switch to a short routine
   // rather than repeatedly feeding the same attacker for a header.
   shortCorner=!this.isHuman(side)&&((this.cornerRun?.count??1)>=2||this.random()<.20);
   target=shortCorner?mates[4]:mates[0];
  }else if(type==='Throw-in'){
   const inward=r.y<CY?1:-1;
   mates.sort((a,b)=>dist(p,a)-dist(p,b));
   put(mates[0],p.x+(p.x<CX?115:-115),p.y+85*inward);
   put(mates[1],p.x,p.y+195*inward);target=mates[0];
  }else if(type==='Penalty'){
   put(this.ownPlayers(1-side)[0],gx-d*14,CY);
   for(const q of [...mates,...rivals])if(Math.abs(q.x-gx)<290)put(q,gx-d*(300+q.i*9),q.y);
  }
  if(!target&&type==='Free kick')target=mates.slice().sort((a,b)=>dist(p,a)-dist(p,b))[0];
  for(const q of rivals)if(dist(q,p)<95)put(q,p.x+(p.x<CX?105:-105),q.y);
  if(this.isHuman(side)&&target){const heading=vec(target.x-p.x,target.y-p.y);p.dribbleX=heading.x;p.dribbleY=heading.y;if(Math.abs(heading.x)>.1)p.face=Math.sign(heading.x)}
  this.give(p,1);this.piece={p,type,target,wait:.75,shortCorner};this.planAt=0;
  this.ball.x=p.x;this.ball.y=p.y;
  this.eventMsg((shortCorner?'Short corner':type)+' · '+(side!==this.user?this.clubs[side].short:type==='Throw-in'?'Tap a teammate or press Space':type==='Penalty'?'Aim and shoot':'Pass or shoot'));
 }
 keeperContact(ox,oy){
  const b=this.ball,k=this.ownPlayers(1-b.last)[0],line=this.goalX(b.last);
  if(b.keeperMissed)return false;
  const dx=b.x-ox,dy=b.y-oy;
  const end=dx?clamp((line-ox)/dx,0,1):1;
  const vx=dx-(k.x-k.prevX),vy=dy-(k.y-k.prevY);
  const t=clamp(((k.prevX-ox)*vx+(k.prevY-oy)*vy)/(vx*vx+vy*vy||1),0,end);
  const x=ox+dx*t,y=oy+dy*t;
  const gap=Math.hypot(ox-k.prevX+vx*t,oy-k.prevY+vy*t);
  const keeperDelta=this.isHuman(k.side)?this.userAssist(k.side).keeperReachDelta:-this.opponentAssist(k.side).keeperReachDelta;
  const saveDelta=this.isHuman(k.side)?this.userAssist(k.side).keeperSaveDelta:-this.opponentAssist(k.side).keeperSaveDelta;
  const weaker=this.weakKeeper(k.side);
  const reach=(weaker?14:17)+(k.ovr-72)*.44+(k.dive>0?(weaker?7:11):0)+keeperDelta;
  if(gap>reach)return false;
  // Contact no longer guarantees a save by the opposing keeper.
  // Only one attempt per shot: no reroll on every overlapping frame.
  const cpuAttack=!this.isHuman(b.last)&&this.difficulty!=='Easy'&&!b.header&&b.kicker;
  if(weaker||cpuAttack){
   const speed=Math.hypot(b.vx,b.vy);
   // The human keeper is still more forgiving, but well-placed AI shots
   // can beat their dive on Medium or Hard instead of every contact saving.
   const chance=weaker?clamp(.91-.48*Math.pow(gap/reach,1.3)+(k.ovr-75)*.007-Math.max(0,speed-650)*.00038+(b.header?.10:0)+saveDelta*.75,.28,.97):
    clamp(.94-.36*Math.pow(gap/reach,1.3)+(k.ovr-75)*.008-(skill(b.kicker,'shot')-75)*.004-Math.max(0,speed-620)*.00026+saveDelta*.35,.44,.98);
   if(this.random()>=chance){b.keeperMissed=true;return false}
  }
  this.stats[k.side].saves++;
  const name=k.name.split(' ').at(-1);
  if(this.random()<clamp(.76-gap*.021+(k.ovr-75)*.012-(Math.hypot(b.vx,b.vy)-600)*.0008+(b.header?.17:0)+saveDelta,.13,.95)){
   this.give(k,1.1);b.x=k.x;b.y=k.y;this.eventMsg('Caught by '+name);
  }else{
   const sign=y<CY?-1:1,attack=this.dir(b.last);
   // Some saves spill back into play instead of always crossing the goal line.
   // Headers especially tend to be caught or knocked down in front of goal.
   if(this.random()<(b.header?.63:.36)){
    Object.assign(b,{x:clamp(x-attack*9,L+8,R-8),y,kind:'rebound',last:k.side,
     vx:-attack*(180+this.random()*145),vy:sign*(95+this.random()*160),lock:.22,over:false,header:false});
    this.eventMsg(name+' parries into play!');return true;
   }
   const over=this.random()<(b.header?.24:.48);
   Object.assign(b,{x,y,kind:'parry',last:k.side,vx:(line-x+this.dir(b.last)*4)/.31,
    vy:over?sign*50:(CY+sign*(GOAL+55)-y)/.36,lock:.5,over});
   this.eventMsg(name+(over?' tips it over!':' pushes it wide!'));
  }
  return true;
 }
 goal(side){
  this.score[side]++;
  const kicker=this.ball.kicker;
  const scorer=kicker?.side===side?kicker.name:this.clubs[side].name;
  const info={id:++this.goalSequence,side,scorer,minute:Math.max(1,this.minute),score:[...this.score]};
  this.replayBuffer.record(this,true);
  this.highlight={...info,frames:this.replayBuffer.clip()};
  this.goalLog.push(info);
  this.eventMsg('GOAL! '+this.clubs[side].name);this.userPassTarget=null;this.spacePress=null;
  this.restart={kick:1-side,time:GOAL_REPLAY_SECONDS*MATCH_PACE};
  this.ball.owner=null;this.ball.vx=this.ball.vy=0;
 }
 get replayRemaining(){return this.restart?.kick!==undefined?Math.max(0,this.restart.time/MATCH_PACE):this.remoteReplayRemaining||0}
 skipReplay(){if(this.highlight&&this.restart?.kick!==undefined&&!this.multiplayer)this.restart.time=0}
 receiveHighlight(info,remaining){
  if(!info){
   if(this.highlight)this.replayBuffer.clear();
   this.highlight=null;this.remoteReplayRemaining=0;return;
  }
  if(this.highlight?.id!==info.id){
   this.replayBuffer.record(this,true);this.highlight={...info,frames:this.replayBuffer.clip()};
   if(!this.goalLog.some(g=>g.id===info.id))this.goalLog.push(info);
  }
  this.remoteReplayRemaining=remaining;
 }
 // A shot can hit a defender immediately after it is struck. The shot
 // lock protects the shooter, not a line of defenders in front of the ball.
 shotBlock(ox,oy){
  const b=this.ball,dx=b.x-ox,dy=b.y-oy;
  if(b.kind!=='shot')return false;
  let hit=null,best=1.00001;
  const line=this.goalX(b.last),limit=dx?clamp((line-ox)/dx,0,1):1;
  for(const p of this.ownPlayers(1-b.last)){
   if(p.slot==='GK')continue;
   const px=p.prevX??p.x,py=p.prevY??p.y;
   const vx=dx-(p.x-px),vy=dy-(p.y-py),x=ox-px,y=oy-py,r=this.opponentAssist(p.side).shotBlockRadius;
   const a=vx*vx+vy*vy,c=x*x+y*y-r*r,k=x*vx+y*vy;
   let t=0;if(c>0){const disc=k*k-a*c;if(!a||k>=0||disc<0)continue;t=(-k-Math.sqrt(disc))/a}
   if(t<=limit&&t<best){best=t;hit=p}
  }
  if(!hit)return false;
  const away=this.dir(hit.side),v=Math.hypot(b.vx,b.vy);
  Object.assign(b,{x:ox+dx*best,y:oy+dy*best,kind:'rebound',last:hit.side,
   vx:away*clamp(v*.30,95,220),vy:(b.y<hit.y?-1:1)*clamp(v*.22,70,180),lock:.15,header:false});
  this.eventMsg('Blocked by '+hit.name.split(' ').at(-1));return true;
 }
 // Sweep the pass against moving players, in order of first contact.
 passContact(ox,oy){
  const b=this.ball,dx=b.x-ox,dy=b.y-oy;
  let first=null,limit=1;
  if(dx)limit=Math.min(limit,((dx>0?R:L)-ox)/dx);
  if(dy)limit=Math.min(limit,((dy>0?B:T)-oy)/dy);
  for(const p of this.players){
   if(p===b.passer&&b.lock>0)continue;
   if(['Corner','Cross'].includes(b.delivery)&&Math.hypot(b.vx,b.vy)**2>2*b.decel*b.roll*.48)continue;
   const x=ox-p.prevX,y=oy-p.prevY;
   const vx=dx-(p.x-p.prevX),vy=dy-(p.y-p.prevY);
   const radius=p.slot==='GK'?17:p===b.target?clamp((this.isHuman(p.side)?this.userAssist(p.side).receiverRadius:this.opponentAssist(p.side).cpuReceiver)+(controlSkill(p)-72)*.16,15,37):p.side!==b.last?this.opponentAssist(p.side).interceptRadius:16;
   const a=vx*vx+vy*vy,d=x*vx+y*vy,c=x*x+y*y-radius*radius;
   let t=0;
   if(c>0){
    const disc=d*d-a*c;
    if(!a||d>=0||disc<0)continue;
    t=(-d-Math.sqrt(disc))/a;
   }
   if(t>limit||(first&&t===limit&&first.side!==b.last))continue;
   first=p;limit=t;
  }
  if(!first)return false;
  const aerial=['Corner','Cross'].includes(b.delivery),attack=b.last,lead=b.lead;
  if(aerial&&first.side===attack){
   // Defenders within jumping distance can win a contested cross.
   const defender=this.nearest(1-attack,first,false);
   const gap=dist(defender,first);
   if(gap<60&&this.random()<clamp(.48+(skill(defender,'def')-first.ovr)*.015-gap*.005,.06,.56))first=defender;
  }
  if(first.side===attack){this.stats[first.side].completed++;this.passChains[first.side]++}
  else this.eventMsg('Intercepted by '+first.name.split(' ').at(-1));
  b.x=first.x;b.y=first.y;
  this.give(first,.35);
  if(!aerial&&first.side===attack&&this.isHuman(first.side)){
   const chain=this.passChains[first.side];
   if(lead)this.eventMsg('Through ball received · '+first.name.split(' ').at(-1));
   else if(chain>=3&&chain%3===0)this.eventMsg(chain+' linked passes!');
  }
  if(aerial){
   if(first.side!==attack&&first.slot!=='GK'){
    // Head the ball away toward midfield instead of granting the attacker
    // a free shot after every cross.
    const d=this.dir(first.side),x=clamp(first.x+d*530,L+25,R-25);
    const y=clamp(first.y+(first.y<CY?-1:1)*190,T+24,B-24);
    this.kick(first,x,y,550,'clearance');
    this.eventMsg('Headed clear by '+first.name.split(' ').at(-1));
   }else if(first.side===attack){
    first.headerUntil=this.tick+.85;
    this.eventMsg('Cross reaches '+first.name.split(' ').at(-1));
   }else this.eventMsg('Cross claimed by '+first.name.split(' ').at(-1));
  }
  return true;
 }
 step(dt){
  if(this.intro||this.paused||this.ended)return;let clockDt=Math.min(dt,.05);this.flash=Math.max(0,this.flash-clockDt);dt=clockDt*MATCH_PACE;if(this.meter){
   this.meter.progress=Math.min(1,this.meter.progress+clockDt/this.userAssist(this.meter.player.side).shotTime);
   dt*=.45;clockDt*=.45;
   if(this.meter.progress>=1){const side=this.meter.player.side;if(this.multiplayer)this.withControl(side,()=>this.finishShot());else this.finishShot();}
  }
  this.tick+=dt;
  if(this.restart){this.restart.time-=dt;if(this.restart.time<=0){let r=this.restart;this.restart=null;if(r.kick!==undefined)this.kickoff(r.kick);else this.arrange(r);}return}
  if(this.piece){
   const r=this.piece;
   if((!this.isHuman(r.p.side)&&(r.wait-=dt)<=0)||(this.multiplayer&&(r.onlineWait=(r.onlineWait??12)-dt)<=0)){
    if(r.type==='Penalty'||(r.type==='Free kick'&&Math.abs(this.goalX(r.p.side)-r.p.x)<345))this.shoot(r.p);
    else this.pass(r.p,false,false,r.target);
   }
   return;
  }
  this.replayBuffer.record(this);
  this.elapsed+=clockDt;
  if(this.elapsed>=this.seconds/2&&this.half===1){this.half=2;this.paused=true;for(const p of this.players)p.energy=clamp(p.energy+15+ratingDelta(p,"stamina")*.13,22,100);this.kickoff(1);this.eventMsg('Half time');return}
  if(this.elapsed>=this.seconds){this.elapsed=this.seconds;this.meter=null;this.ended=true;this.eventMsg('Full time');this.onEnd([...this.score],this.stats);return}
  this.updateActive();
  if(this.multiplayer)this.withControl(1-this.user,()=>this.updateActive());
  if(!this.planAt||this.tick>=this.planAt||this.planOwner!==this.ball.owner||this.planHalf!==this.half){
   this.planAt=this.tick+.1;this.planOwner=this.ball.owner;this.planHalf=this.half;
   if(this.multiplayer){for(const side of [0,1])this.withControl(side,()=>this.plan(side))}else{this.plan(0);this.plan(1)}
  }
  const tryBuffer=()=>{const pending=this.buffer;
   if(pending){const {p,o,until}=pending;
    if(this.tick>until||this.current()!==p||this.ball.owner!==o)this.buffer=null;
    else if(o.shield<=0&&!(p.challenge>0)&&this.tackleReach(p,o,true))this.tackle(p,true);
   }
  };
  tryBuffer();if(this.multiplayer)this.withControl(1-this.user,tryBuffer);
  for(const p of this.players){p.challenge=Math.max(0,(p.challenge||0)-dt);p.dive=Math.max(0,(p.dive||0)-dt);p.prevX=p.x;p.prevY=p.y}
  const moveTeam=list=>{for(const p of list){
   p.think=Math.max(0,p.think-dt);p.shield=Math.max(0,p.shield-dt);p.anim=Math.max(0,p.anim-dt);if(this.restart)return;
   if(p.side===this.user&&p===this.current())this.moveControlled(p,dt);else this.ai(p,dt);
  }};
  if(this.multiplayer){for(const side of [0,1])this.withControl(side,()=>moveTeam(this.ownPlayers(side)))}else moveTeam(this.players);
  if(this.restart)return;
  let b=this.ball;if(b.owner){let p=b.owner;this.syncBall(p);this.stats[p.side].possession+=dt;return}
  // A pass in flight is still its team's controlled possession until an
  // interception, loose ball or restart. Shots and clearances stay unowned.
  if(b.kind==='pass'&&b.target&&b.last!=null)this.stats[b.last].possession+=dt;
  b.lock=Math.max(0,b.lock-dt);let ox=b.x,oy=b.y;
  if(b.kind==='shot'||(['pass','clearance'].includes(b.kind)&&b.decel)){
   const decel=b.kind==='shot'?SHOT_DECEL:b.decel;
   const speed=Math.hypot(b.vx,b.vy);
   const next=Math.max(0,speed-decel*dt);
   const travel=(speed+next)*.5*Math.min(dt,speed/decel);
   const ux=b.vx/(speed||1),uy=b.vy/(speed||1);
   b.x+=ux*travel;b.y+=uy*travel;b.vx=ux*next;b.vy=uy*next;
  }else{
   b.x+=b.vx*dt;b.y+=b.vy*dt;
   const drag=Math.pow(.42,dt);b.vx*=drag;b.vy*=drag;
  }
  if(b.kind==='shot'&&this.shotBlock(ox,oy))return;
  if(b.kind==='shot'&&this.keeperContact(ox,oy))return;
  if(b.kind==='pass'&&this.passContact(ox,oy))return;
  if(b.kind==='pass'&&b.target&&Math.hypot(b.vx,b.vy)<16){
   b.target=null;this.userPassTarget=null;this.switchTime=0;this.planAt=0;
  }
  if(b.x<L||b.x>R){let line=b.x<L?L:R,yy=oy+(b.y-oy)*(line-ox)/(b.x-ox||1);let attack=this.dir(0)>0?(line===R?0:1):(line===R?1:0);
   if(b.kind!=='parry'&&Math.abs(yy-CY)<GOAL){b.x=line;b.y=yy;this.goal(attack);return}
   if(b.last===attack){let def=1-attack;this.setPiece(def,line+this.dir(def)*30,CY,'Goal kick · '+this.clubs[def].short)}
   else this.setPiece(attack,line-this.dir(attack)*7,yy<CY?T+5:B-5,'Corner · '+this.clubs[attack].short);return;
  }
  if(b.y<T||b.y>B){this.setPiece(1-(b.last??0),clamp(b.x,L+15,R-15),clamp(b.y,T+7,B-7),'Throw-in · '+this.clubs[1-(b.last??0)].short);return}
  // An exhausted shot is now a loose ball that anyone can recover.
  if(['shot','clearance'].includes(b.kind)&&Math.hypot(b.vx,b.vy)<1){b.kind='loose';b.vx=b.vy=b.lock=0;b.header=false;b.target=null;this.planAt=0;}
  if(b.lock<=0&&!(b.kind==='clearance'&&b.delivery==='Clearance'&&Math.hypot(b.vx,b.vy)**2>2*b.decel*b.roll*.52)){
   let touch=b.kind==='pass'||b.kind==='parry'?null:this.players.filter(p=>{if(b.kind==='shot'&&p.slot==='GK')return false;let radius=p.slot==='GK'?clamp(17+(p.ovr-72)*.32,10,26):b.target===p?(this.isHuman(p.side)?this.userAssist(p.side).receiverRadius:18):b.kind==='shot'?8:this.isHuman(p.side)?this.userAssist(p.side).userPickup:this.opponentAssist(p.side).cpuPickup;let dx=b.x-ox,dy=b.y-oy,t=clamp(((p.x-ox)*dx+(p.y-oy)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(p.x-ox-dx*t,p.y-oy-dy*t)<radius}).sort((a,c)=>dist(a,b)-dist(c,b))[0];
   if(touch){

    
    this.give(touch,.35);return}
   if(b.kind!=='shot'&&Math.hypot(b.vx,b.vy)<16){b.vx=b.vy=0;let p=this.players.slice().sort((a,c)=>dist(a,b)-dist(c,b))[0];if(dist(p,b)<27)this.give(p)}
  }
 }
 get minute(){return Math.min(90,Math.floor(this.elapsed/this.seconds*90))}
 resume(){if(!this.ended)this.paused=false}
}
function rounded(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
export function renderMatch(ctx,m){
 let cam=m.camera;ctx.clearRect(0,0,cam.w,cam.h);ctx.save();ctx.translate(-cam.x,-cam.y);
 drawStadium(ctx,m,PITCH);
 const active=m.current(),time=m.tick,b=m.ball;
 let color0=m.clubs[0].color,color1=m.clubs[1].color;
 // Distinct away kit when the primary colors are visually similar.
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));let aa=rgb(color0),bb=rgb(color1);
 if(Math.hypot(...aa.map((v,i)=>v-bb[i]))<140)color1=aa.reduce((a,b)=>a+b,0)>430?'#292e45':'#f4efe5';
 if(!m.isReplay)drawAttackHints(ctx,m,PITCH,active);
 for(const p of [...m.players].sort((a,b)=>a.y-b.y)){
  if(p.x<cam.x-120||p.x>cam.x+cam.w+120||p.y<cam.y-110||p.y>cam.y+cam.h+100)continue;
  drawAthlete(ctx,p,p.slot==='GK'?(p.side?'#f7b94b':'#a880ed'):(p.side?color1:color0),p===active,b.owner===p,time,clamp(1/(m.screenScale||1),1,2.25));
 }
 drawMatchBall(ctx,b,time);
 ctx.restore();
 if(m.isReplay)return;
 // Screen-fixed tactical mini-map and off-screen attacking direction.
 if(!m.touchHud||!m.hideTouchMap){
 let mw=m.touchHud?Math.min(220,cam.w*.25):188,mh=m.touchHud?mw*.20:37;
 let mx=cam.w/2-mw/2,my=cam.h-mh-(m.touchHud?(m.touchSafeBottom||0)+15:10);
 ctx.fillStyle='#101e26dd';rounded(ctx,mx-6,my-5,mw+12,mh+10,5);ctx.strokeStyle='#a1c7bb77';ctx.strokeRect(mx,my,mw,mh);
 ctx.strokeStyle='#d9edb9cc';let rx=clamp((cam.x-L)/(R-L),0,1),ry=clamp((cam.y-T)/(B-T),0,1),rr=clamp((cam.x+cam.w-L)/(R-L),0,1),rb=clamp((cam.y+cam.h-T)/(B-T),0,1);ctx.strokeRect(mx+rx*mw,my+ry*mh,(rr-rx)*mw,(rb-ry)*mh);
 for(let p of m.players){ctx.fillStyle=p.side?color1:color0;ctx.fillRect(mx+(p.x-L)/(R-L)*mw,my+(p.y-T)/(B-T)*mh,3,3)}
 ctx.fillStyle='white';ctx.fillRect(mx+(b.x-L)/(R-L)*mw,my+(b.y-T)/(B-T)*mh,3,3);
 }
 const bx=b.x-cam.x,by=b.y-cam.y;
 if(bx<0||bx>cam.w||by<0||by>cam.h){
  const x=clamp(bx,53,cam.w-53),y=clamp(by,75,cam.h-85);
  const arrow=bx<0?'←':bx>cam.w?'→':by<0?'↑':'↓';
  ctx.fillStyle='#0f2029e8';rounded(ctx,x-38,y-13,76,26,5);
  ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff5a9';
  ctx.fillText(arrow+' BALL',x,y+4);
 }
 if(active){
  const px=active.x-cam.x,py=active.y-cam.y;
  if(px<0||px>cam.w||py<0||py>cam.h){
   const x=clamp(px,58,cam.w-58),y=clamp(py,75,cam.h-85);
   const arrow=px<0?'←':px>cam.w?'→':py<0?'↑':'↓';
   ctx.fillStyle='#10232ce8';rounded(ctx,x-45,y-13,90,26,5);
   ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillStyle='#e5f6b2';
   ctx.fillText(arrow+' '+active.slot+' · YOU',x,y+4);
  }
 }
 let d=m.dir(m.user),gx=m.goalX(m.user);
 if(active&&m.ball.owner===active&&(gx<cam.x||gx>cam.x+cam.w)){let ax=d>0?cam.w-11:11,ay=clamp(CY-cam.y,45,cam.h-70);ctx.fillStyle='#15282ad9';rounded(ctx,ax+(d>0?-77:0),ay-16,77,32,5);ctx.fillStyle='#e4f4ad';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.fillText(d>0?'GOAL →':'← GOAL',ax+(d>0?-38:38),ay+4)}
}

