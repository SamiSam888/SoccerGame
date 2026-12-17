import {lineup,role} from './league.js';
const W=1060,H=660,L=70,R=990,T=58,B=602,CX=530,CY=330,GOAL=82;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const vec=(x,y)=>{let d=Math.hypot(x,y)||1;return {x:x/d,y:y/d}};
const formations={
 '4-3-3':[[.05,.5],[.23,.14],[.18,.38],[.18,.62],[.23,.86],[.46,.25],[.36,.5],[.46,.75],[.72,.14],[.8,.5],[.72,.86]],
 '4-4-2':[[.05,.5],[.23,.14],[.18,.38],[.18,.62],[.23,.86],[.48,.12],[.45,.36],[.45,.64],[.48,.88],[.75,.35],[.75,.65]],
 '3-5-2':[[.05,.5],[.2,.25],[.17,.5],[.2,.75],[.44,.1],[.46,.32],[.35,.5],[.46,.68],[.44,.9],[.78,.35],[.78,.65]],
 '4-2-3-1':[[.05,.5],[.23,.14],[.18,.38],[.18,.62],[.23,.86],[.38,.35],[.38,.65],[.62,.15],[.62,.5],[.62,.85],[.8,.5]]
};
export class SoccerMatch{
 constructor(home,away,user,{seconds=180,onEnd=()=>{},onEvent=()=>{},random=Math.random}={}){
  this.clubs=[home,away];this.user=home.id===user?0:1;this.seconds=seconds;this.onEnd=onEnd;this.onEvent=onEvent;this.random=random;
  this.players=[];this.score=[0,0];this.stats=[{shots:0,passes:0,tackles:0,possession:0},{shots:0,passes:0,tackles:0,possession:0}];this.elapsed=0;this.half=1;this.paused=false;this.ended=false;this.active=null;this.input=new Set();this.ball={x:CX,y:CY,vx:0,vy:0,owner:null,lock:0,last:null,target:null,kind:''};this.restart=null;this.flash=0;this.event='Kickoff';this.switchTime=0;this.tick=0;
  this.clubs.forEach((c,side)=>lineup(c).forEach((p,i)=>{let f=formations[c.formation][i];this.players.push({...p,side,i,x:0,y:0,hx:f[0],hy:f[1],vx:0,vy:0,energy:100,face:side===0?1:-1,think:0,shield:0,anim:0});}));
  this.kickoff(0);
 }
 dir(side){return (side===0?1:-1)*(this.half===1?1:-1)}
 homePos(p){let d=this.dir(p.side);return {x:d>0?L+p.hx*(R-L):R-p.hx*(R-L),y:T+p.hy*(B-T)}}
 goalX(side){return this.dir(side)>0?R:L}
 eventMsg(msg){this.event=msg;this.flash=2.5;this.onEvent(msg)}
 ownPlayers(side){return this.players.filter(p=>p.side===side)}
 nearest(side,point,excludeKeeper=true){return this.ownPlayers(side).filter(p=>!excludeKeeper||p.slot!=='GK').sort((a,b)=>dist(a,point)-dist(b,point))[0]}
 kickoff(side){
  this.players.forEach(p=>{let h=this.homePos(p);p.x=this.dir(p.side)>0?Math.min(h.x,CX-24):Math.max(h.x,CX+24);p.y=h.y;p.vx=p.vy=0;p.think=0;});
  let p=this.ownPlayers(side).find(p=>p.slot==='ST')||this.ownPlayers(side)[9];p.x=CX-this.dir(side)*9;p.y=CY;
  this.ball.x=CX;this.ball.y=CY;this.give(p,.65);this.active=side===this.user?p:this.nearest(this.user,this.ball);this.restart=null;
 }
 give(p,shield=.28){let b=this.ball;b.owner=p;b.vx=b.vy=0;b.target=null;b.kind='';b.last=p.side;b.lock=0;p.shield=shield;p.think=.25;if(p.side===this.user&&p.slot!=='GK')this.active=p}
 current(){return this.ball.owner?.side===this.user?this.ball.owner:this.active}
 switch(){let now=this.current(),list=this.ownPlayers(this.user).filter(p=>p.slot!=='GK').sort((a,b)=>dist(a,this.ball)-dist(b,this.ball));this.active=list.find(p=>p!==now)||list[0];this.switchTime=1.1}
 action(key){
  if(this.paused||this.ended||this.restart)return;
  let p=this.current();if(!p)return;
  if(key==='q'){this.switch();return}
  if(this.ball.owner===p){if(key==='x')this.pass(p,true);if(key==='c')this.shoot(p,true);if(key==='z')this.pass(p,true,true);}
  else if(key==='x'||key==='c'){this.tackle(p,true)}
 }
 movement(){let k=this.input;return {x:(k.has('arrowright')||k.has('d')?1:0)-(k.has('arrowleft')||k.has('a')?1:0),y:(k.has('arrowdown')||k.has('s')?1:0)-(k.has('arrowup')||k.has('w')?1:0)}}
 choosePass(p,human,through=false){
  let d=this.dir(p.side),m=this.movement(),aim=human&&(m.x||m.y)?vec(m.x,m.y):{x:d,y:0};
  let candidates=this.ownPlayers(p.side).filter(q=>q!==p&&q.slot!=='GK');
  return candidates.map(q=>{let dd=dist(p,q),v=vec(q.x-p.x,q.y-p.y),op=this.nearest(1-p.side,q,false),open=dist(op,q),forward=(q.x-p.x)*d;
  return {q,s:(v.x*aim.x+v.y*aim.y)*(human?130:55)+Math.min(open,110)*.65-Math.abs(dd-(through?175:115))*.32+(forward>0?12:0)-(dd<32?60:0)-(dd>360?100:0)};}).sort((a,b)=>b.s-a.s)[0]?.q;
 }
 kick(p,x,y,speed,kind,target=null){let b=this.ball;let v=vec(x-b.x,y-b.y);b.owner=null;b.x=p.x+v.x*13;b.y=p.y+v.y*13;b.vx=v.x*speed;b.vy=v.y*speed;b.lock=.15;b.last=p.side;b.target=target;b.kind=kind;p.think=.5;p.anim=.25;}
 pass(p,human=false,through=false){let q=this.choosePass(p,human,through);if(!q)return;let d=dist(p,q),lead=through?38:12;let x=q.x+this.dir(p.side)*lead+q.vx*.22,y=q.y+q.vy*.22;this.kick(p,x,y,clamp(d*2.1,280,520),'pass',q);this.stats[p.side].passes++;if(human)this.eventMsg(through?'Through ball':'Pass to '+q.name.split(' ').at(-1));}
 shoot(p,human=false){
 let gx=this.goalX(p.side),d=Math.abs(gx-p.x),m=this.movement();let aimY=CY+(human&&m.y?m.y*64:(this.random()-.5)*120);
 let error=(100-p.shot)*.65+d*.048;aimY+=(this.random()-.5)*error*2;this.kick(p,gx+this.dir(p.side)*30,aimY,570+p.shot*2,'shot');this.stats[p.side].shots++;this.eventMsg(p.name.split(' ').at(-1)+' shoots!');
 }
 tackle(p,human=false){
  let o=this.ball.owner;if(!o||o.side===p.side||p.think>.02)return;
  let d=dist(p,o);p.think=human?.32:.65;p.anim=.25;
  if(d<(human?29:20)&&o.shield<=0){let chance=human?.85:clamp(.38+(p.def-o.ovr)*.012,.18,.7);if(this.random()<chance){this.give(p,.48);this.stats[p.side].tackles++;if(human)this.eventMsg('Clean tackle!');return}}
  if(human){let v=vec(o.x-p.x,o.y-p.y);p.x=clamp(p.x+v.x*10,L+6,R-6);p.y=clamp(p.y+v.y*10,T+6,B-6)}
 }
 move(p,x,y,dt,sprint=false){
  let d=Math.hypot(x,y),v=vec(x,y),speed=(79+p.pace*.62)*(p.slot==='GK'?.86:1)*(this.ball.owner===p?.88:1)*(sprint?1.35:1)*(.67+p.energy*.0033);
  if(d<3){p.vx=p.vy=0;return}
  p.vx=v.x*speed;p.vy=v.y*speed;p.x=clamp(p.x+p.vx*dt,L+6,R-6);p.y=clamp(p.y+p.vy*dt,T+6,B-6);if(Math.abs(v.x)>.1)p.face=v.x>0?1:-1;
  p.energy=clamp(p.energy+(sprint?-8:.9)*dt,22,100);
 }
 ai(p,dt){
  const b=this.ball,d=this.dir(p.side),h=this.homePos(p),has=b.owner===p,opp=b.owner&&b.owner.side!==p.side;
  if(p.slot==='GK'){
   let gx=this.goalX(1-p.side),target={x:gx+d*16,y:clamp(b.y,CY-GOAL+13,CY+GOAL-13)};
   if(has){if(p.think<=0)this.pass(p);return}
   if(Math.abs(b.x-gx)<105&&Math.abs(b.y-CY)<120&&!b.owner){target={x:b.x,y:b.y}}
   else if(opp&&Math.abs(b.x-gx)<60&&Math.abs(b.y-CY)<95){target={x:b.x,y:b.y};if(dist(p,b.owner)<20)this.tackle(p)}
   this.move(p,target.x-p.x,target.y-p.y,dt,true);return;
  }
  if(has){
   let gx=this.goalX(p.side),op=this.nearest(1-p.side,p),close=dist(p,op),goalDist=Math.abs(gx-p.x);
   if(p.think<=0){if(goalDist<250&&Math.abs(p.y-CY)<175&&(close<90||goalDist<130||this.random()<.035)){this.shoot(p);return}
    if((close<54&&this.random()<.6)||this.random()<.004){this.pass(p);return}}
   this.move(p,d*120+(close<35?(p.x-op.x)*1.5:0),(CY-p.y)*.4+(close<45?(p.y-op.y)*2:0),dt,close<60);return;
  }
  let nearest=this.nearest(p.side,b),second=this.ownPlayers(p.side).filter(q=>q.slot!=='GK'&&q!==nearest).sort((a,b)=>dist(a,this.ball)-dist(b,this.ball))[0];
  let own=b.owner?.side===p.side,press=this.clubs[p.side].tactic==='High press',deep=this.clubs[p.side].tactic==='Defensive';
  if(!own&&(p===nearest||(press&&p===second&&dist(p,b)<145))){
   let tx=b.x+(b.owner?d*-4:b.vx*.13),ty=b.y+(b.owner?0:b.vy*.13);
   this.move(p,tx-p.x,ty-p.y,dt,dist(p,b)<130);if(opp&&dist(p,b.owner)<21)this.tackle(p);return;
  }
  if(!b.owner&&b.target===p){this.move(p,b.x+b.vx*.10-p.x,b.y+b.vy*.10-p.y,dt,true);return}
  let offset=clamp((b.x-CX)*.40,-180,180)+(own?d*(deep?18:50):d*(deep?-44:-24));
  let tx=clamp(h.x+offset,L+35,R-35),ty=clamp(h.y+(b.y-CY)*.18,T+20,B-20);
  if(own&&role(p.slot)==='FWD')tx=clamp(tx+d*40,L+30,R-30);
  let nearby=this.ownPlayers(p.side).filter(q=>q!==p&&dist(p,q)<28);for(let q of nearby){tx+=(p.x-q.x)*1.3;ty+=(p.y-q.y)*1.3}
  this.move(p,tx-p.x,ty-p.y,dt,false);
 }
 setPiece(side,x,y,msg){this.ball.owner=null;this.ball.vx=this.ball.vy=0;this.ball.x=x;this.ball.y=y;this.restart={side,x,y,time:.85};this.eventMsg(msg)}
 goal(side){this.score[side]++;this.eventMsg('GOAL! '+this.clubs[side].name);this.restart={kick:1-side,time:1.8};this.ball.owner=null;this.ball.vx=this.ball.vy=0;}
 step(dt){
  if(this.paused||this.ended)return;dt=Math.min(dt,.05);this.flash=Math.max(0,this.flash-dt);this.tick+=dt;
  if(this.restart){this.restart.time-=dt;if(this.restart.time<=0){let r=this.restart;this.restart=null;if(r.kick!==undefined)this.kickoff(r.kick);else{let p=this.nearest(r.side,r,false);p.x=clamp(r.x,L+10,R-10);p.y=clamp(r.y,T+10,B-10);this.ball.x=p.x;this.ball.y=p.y;this.give(p,.65);}}return}
  this.elapsed+=dt;
  if(this.elapsed>=this.seconds/2&&this.half===1){this.half=2;this.paused=true;this.kickoff(1);this.eventMsg('Half time');return}
  if(this.elapsed>=this.seconds){this.elapsed=this.seconds;this.ended=true;this.eventMsg('Full time');this.onEnd([...this.score],this.stats);return}
  this.switchTime=Math.max(0,this.switchTime-dt);if(this.ball.owner?.side===this.user)this.active=this.ball.owner;else if(this.switchTime<=0&&(!this.active||dist(this.active,this.ball)>dist(this.nearest(this.user,this.ball),this.ball)+85))this.active=this.nearest(this.user,this.ball);
  let current=this.current();for(const p of this.players){p.think=Math.max(0,p.think-dt);p.shield=Math.max(0,p.shield-dt);p.anim=Math.max(0,p.anim-dt);if(p===current){let m=this.movement();this.move(p,m.x*100,m.y*100,dt,this.input.has('shift')||this.input.has(' '));}else this.ai(p,dt)}
  let b=this.ball;if(b.owner){let p=b.owner;b.x=p.x+p.face*12;b.y=p.y+5;this.stats[p.side].possession+=dt;return}
  b.lock=Math.max(0,b.lock-dt);let ox=b.x,oy=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;let drag=Math.pow(b.kind==='shot'?.78:.42,dt);b.vx*=drag;b.vy*=drag;
  if(b.x<L||b.x>R){let line=b.x<L?L:R,yy=oy+(b.y-oy)*(line-ox)/(b.x-ox||1);let attack=this.dir(0)>0?(line===R?0:1):(line===R?1:0);
   if(Math.abs(yy-CY)<GOAL){this.goal(attack);return}
   if(b.last===attack){let def=1-attack;this.setPiece(def,line+this.dir(def)*30,CY,'Goal kick · '+this.clubs[def].short)}
   else this.setPiece(attack,line-this.dir(attack)*7,yy<CY?T+5:B-5,'Corner · '+this.clubs[attack].short);return;
  }
  if(b.y<T||b.y>B){this.setPiece(1-(b.last??0),clamp(b.x,L+15,R-15),clamp(b.y,T+7,B-7),'Throw-in · '+this.clubs[1-(b.last??0)].short);return}
  if(b.lock<=0){
   let touch=this.players.filter(p=>{let radius=p.slot==='GK'?20:b.kind==='shot'?9:12;let dx=b.x-ox,dy=b.y-oy,t=clamp(((p.x-ox)*dx+(p.y-oy)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(p.x-ox-dx*t,p.y-oy-dy*t)<radius}).sort((a,c)=>dist(a,b)-dist(c,b))[0];
   if(touch){if(touch.slot==='GK'&&b.kind==='shot'){this.eventMsg('Saved by '+touch.name.split(' ').at(-1));}
    this.give(touch,.35);return}
   if(Math.hypot(b.vx,b.vy)<16){b.vx=b.vy=0;let p=this.players.slice().sort((a,c)=>dist(a,b)-dist(c,b))[0];if(dist(p,b)<27)this.give(p)}
  }
 }
 get minute(){return Math.min(90,Math.floor(this.elapsed/this.seconds*90))}
 resume(){if(!this.ended)this.paused=false}
}
function rounded(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
export function renderMatch(ctx,m){
 ctx.clearRect(0,0,W,H);ctx.fillStyle='#101c24';ctx.fillRect(0,0,W,H);
 // Small, procedurally drawn stands and spectators; no imported game assets.
 for(let side of [0,1]){let y=side?614:6;ctx.fillStyle='#24333b';ctx.fillRect(30,y,1000,40);for(let r=0;r<4;r++){ctx.fillStyle='#14272f';ctx.fillRect(30,y+r*10+8,1000,2);for(let i=0;i<140;i++){let v=(i*73+r*39+side*21)%17;if(v<13){ctx.fillStyle=['#788990','#c5b791','#435860','#a7aeb1',m.clubs[i%2].color][v%5];ctx.fillRect(35+i*7,y+r*10+2,4,5)}}}}
 ctx.fillStyle='#10272b';ctx.fillRect(L-16,T-12,R-L+32,B-T+24);
 for(let i=0;i<12;i++){ctx.fillStyle=i%2?'#28764e':'#2d8056';ctx.fillRect(L+i*(R-L)/12,T,(R-L)/12+1,B-T)}
 ctx.strokeStyle='#a7d7b7';ctx.lineWidth=2;ctx.strokeRect(L,T,R-L,B-T);ctx.beginPath();ctx.moveTo(CX,T);ctx.lineTo(CX,B);ctx.stroke();ctx.beginPath();ctx.arc(CX,CY,76,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#d4e8d8';ctx.fillRect(CX-2,CY-2,4,4);
 for(const side of [0,1]){let x=side?R:L,d=side?-1:1;ctx.strokeStyle='#a7d7b7';ctx.strokeRect(side?x-143:x,CY-174,143,348);ctx.strokeRect(side?x-51:x,CY-90,51,180);ctx.fillRect(x+d*105-2,CY-2,4,4);ctx.beginPath();ctx.arc(x+d*105,CY,70,side?Math.PI*.70:-Math.PI*.30,side?Math.PI*1.30:Math.PI*.30);ctx.stroke();
  ctx.fillStyle='#d6e7e01d';ctx.fillRect(side?x:x-21,CY-GOAL,21,GOAL*2);ctx.strokeStyle='#c1d9d0';ctx.lineWidth=2;ctx.strokeRect(side?x:x-21,CY-GOAL,21,GOAL*2);ctx.strokeStyle='#d4e7d455';ctx.lineWidth=1;for(let i=-GOAL;i<GOAL;i+=10){ctx.beginPath();ctx.moveTo(x,CY+i);ctx.lineTo(x-d*21,CY+i);ctx.stroke()}for(let i=0;i<21;i+=7){ctx.beginPath();ctx.moveTo(x-d*i,CY-GOAL);ctx.lineTo(x-d*i,CY+GOAL);ctx.stroke()}}
 const active=m.current(),time=m.tick;
 let color0=m.clubs[0].color,color1=m.clubs[1].color;
 // High-contrast away kit when primary colours are similar (or both light).
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));let aa=rgb(color0),bb=rgb(color1);
 if(Math.hypot(...aa.map((v,i)=>v-bb[i]))<140)color1=aa.reduce((a,b)=>a+b,0)>430?'#292e45':'#f4efe5';
 for(const p of [...m.players].sort((a,b)=>a.y-b.y)){
  let x=Math.round(p.x),y=Math.round(p.y),kit=p.slot==='GK'?(p.side?'#f8bc49':'#8041bd'):(p.side?color1:color0);
  ctx.fillStyle='#102b2580';ctx.beginPath();ctx.ellipse(x+2,y+9,12,5,0,0,Math.PI*2);ctx.fill();
  if(p===active){ctx.strokeStyle='#f5e66c';ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(x,y+7,16,9,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#f5e66c';ctx.beginPath();ctx.moveTo(x-6,y-29);ctx.lineTo(x+6,y-29);ctx.lineTo(x,y-22);ctx.fill();}
  let stride=Math.abs(p.vx)+Math.abs(p.vy)>5?Math.sin(time*16+p.i)*3:0;
  ctx.fillStyle='#16252d';rounded(ctx,x-7,y+3,6,10+stride,2);rounded(ctx,x+1,y+3,6,10-stride,2);
  ctx.fillStyle='#e6e5d7';ctx.fillRect(x-7,y+10+stride,6,3);ctx.fillRect(x+1,y+10-stride,6,3);
  ctx.fillStyle='#c28e68';rounded(ctx,x-11,y-8,4,11,2);rounded(ctx,x+7,y-8,4,11,2);
  ctx.fillStyle=kit;rounded(ctx,x-8,y-12,16,17,4);ctx.fillStyle='#ffffff30';ctx.fillRect(x-5,y-11,2,14);
  ctx.fillStyle='#e4b28d';rounded(ctx,x-5,y-21,10,10,3);ctx.fillStyle=['#49362b','#291f23','#715238','#232027'][p.number%4];ctx.fillRect(x-5,y-21,10,4);
  ctx.font='bold 9px monospace';ctx.textAlign='center';ctx.fillStyle='#111b26';ctx.strokeStyle='#111b26';ctx.lineWidth=2;ctx.strokeText(p.number,x,y);ctx.fillStyle='#fff';ctx.fillText(p.number,x,y);
  if(p===active){ctx.font='bold 11px system-ui';let n=p.name.split(' ').at(-1);let w=ctx.measureText(n).width+12;ctx.fillStyle='#101a24dc';rounded(ctx,x-w/2,y+19,w,17,4);ctx.fillStyle='#faf4bd';ctx.fillText(n,x,y+31)}
 }
 let b=m.ball;ctx.fillStyle='#142a2590';ctx.beginPath();ctx.ellipse(b.x+2,b.y+4,6,3,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#faf7eb';ctx.beginPath();ctx.arc(b.x,b.y,5,0,Math.PI*2);ctx.fill();ctx.fillStyle='#2a3542';ctx.fillRect(b.x-2,b.y-2,3,3);ctx.fillRect(b.x+2,b.y+1,2,2);
 // Minimal radar: useful on mobile and during transitions.
 ctx.fillStyle='#142a2ba8';rounded(ctx,CX-66,B+17,132,27,4);ctx.strokeStyle='#a1c7bb55';ctx.strokeRect(CX-62,B+20,124,20);for(let p of m.players){ctx.fillStyle=p.side?color1:color0;ctx.fillRect(CX-62+(p.x-L)/(R-L)*124,B+20+(p.y-T)/(B-T)*20,2.5,2.5)}ctx.fillStyle='white';ctx.fillRect(CX-62+(b.x-L)/(R-L)*124,B+20+(b.y-T)/(B-T)*20,2,2);
}
