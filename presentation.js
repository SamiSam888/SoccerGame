// Lightweight, deterministic match presentation. The replay buffer stores
// render-only frames, never modifying or re-simulating the live match.
export const INTRO_SECONDS=7;
export const GOAL_REPLAY_SECONDS=4.8;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function projectMatch(m){
 const team=[0,1].map(side=>{
  const xi=m.ownPlayers(side),avg=(list,key)=>list.reduce((sum,p)=>sum+p[key],0)/Math.max(1,list.length);
  const midfield=xi.filter(p=>['CM','DM','AM','LM','RM'].includes(p.slot));
  const forwards=xi.filter(p=>['ST','LW','RW','AM'].includes(p.slot));
  const defenders=xi.filter(p=>['LB','CB','RB','DM','GK'].includes(p.slot));
  return {ovr:avg(xi,'ovr'),passing:avg(midfield.length?midfield:xi,'pass'),attack:avg(forwards.length?forwards:xi,'shot'),defense:avg(defenders.length?defenders:xi,'def')};
 });
 const edge=clamp((team[0].ovr-team[1].ovr)/24,-.75,.75);
 const homePossession=Math.round(clamp(50+(team[0].passing-team[1].passing)*.48+(team[0].ovr-team[1].ovr)*.32,32,68));
 const goals=[1.4*(1+edge),1.4*(1-edge)];
 return {teams:team,odds:m.odds(),goals,possession:[homePossession,100-homePossession],
  shots:goals.map((x,i)=>Math.max(2,Math.round(x/(.12+(team[i].attack-55)*.002))))};
}
const playerFields=['x','y','vx','vy','face','phase','anim','animKind','animX','animY','dive','diveDir','side','number','slot','name','ovr','energy'];
const ballFields=['x','y','vx','vy','kind','delivery','lock','over','decel','roll','header','last'];
const copy=(o,fields)=>Object.fromEntries(fields.map(k=>[k,o[k]]));
export function captureFrame(m){
 return {tick:m.tick,half:m.half,players:m.players.map(p=>copy(p,playerFields)),
  ball:copy(m.ball,ballFields),owner:m.players.indexOf(m.ball.owner)};
}
export class HighlightBuffer{
 constructor(){this.frames=[]}
 clear(){this.frames=[]}
 record(m,force=false){
  const prev=this.frames.at(-1);
  if(!force&&prev&&m.tick-prev.tick<.075)return;
  const frame=captureFrame(m);
  if(prev&&frame.tick<=prev.tick){if(force)this.frames[this.frames.length-1]=frame;return}
  this.frames.push(frame);
  while(this.frames.length>2&&(frame.tick-this.frames[0].tick>3.4||this.frames.length>52))this.frames.shift();
 }
 clip(){return this.frames.slice()}
}
const lerp=(a,b,t)=>Number.isFinite(a)&&Number.isFinite(b)?a+(b-a)*t:b??a;
export function replayFrame(frames,progress){
 if(!frames.length)return null;
 const first=frames[0],last=frames.at(-1),at=lerp(first.tick,last.tick,clamp(progress,0,1));
 let i=frames.findIndex(f=>f.tick>=at);if(i<=0)return i===0?first:last;
 const a=frames[i-1],b=frames[i],t=clamp((at-a.tick)/(b.tick-a.tick||1),0,1);
 const blend=(x,y,fields)=>({...x,...Object.fromEntries(fields.map(k=>[k,lerp(x[k],y[k],t)]))});
 return {tick:at,half:t<.5?a.half:b.half,
  players:a.players.map((p,j)=>blend(p,b.players[j],['x','y','vx','vy','phase','anim','dive'])),
  owner:t<.5?a.owner:b.owner,
  ball:{...(t<.5?a.ball:b.ball),...Object.fromEntries(['x','y','vx','vy','lock'].map(k=>[k,lerp(a.ball[k],b.ball[k],t)]))}};
}
export function replayView(m,highlight,progress,pitch){
 const frame=replayFrame(highlight.frames,progress);if(!frame)return m;
 const {players,half,tick}=frame,b={...frame.ball,owner:players[frame.owner]||null};
 const d=(highlight.side===0?1:-1)*(half===1?1:-1),gx=d>0?pitch.right:pitch.left;
 const {w,h}=m.camera;
 const lead=clamp((gx-b.x)*.23,-w*.19,w*.19);
 const cx=b.x+lead,cy=b.y+clamp((pitch.cy-b.y)*.10,-h*.12,h*.12);
 return {players,ball:b,clubs:m.clubs,user:m.user,half,tick,aim:null,isReplay:true,
  camera:{w,h,x:clamp(cx-w/2,0,pitch.width-w),y:clamp(cy-h/2,0,pitch.height-h)},
  dir:side=>(side===0?1:-1)*(half===1?1:-1),goalX:side=>((side===0?1:-1)*(half===1?1:-1)>0?pitch.right:pitch.left),
  current:()=>null};
}
