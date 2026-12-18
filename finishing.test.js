import test from 'node:test';
import assert from 'node:assert/strict';
import {clubs} from './league.js';
import {SoccerMatch,PITCH} from './match.js';
import {mobileViewport} from './mobile.js';
const make=(user=0,difficulty='Easy',multiplayer=false,random=()=>.5)=>{
 const [h,a]=clubs();
 return new SoccerMatch(h,a,[h,a][user].id,{difficulty,multiplayer,random});
};
test('mobile dribbler stays centered at all four sides of the pitch in portrait and landscape',()=>{
 for(const [w,h] of [[320,568],[390,844],[844,340],[932,430]]){
  const m=make(),size=mobileViewport(w,h);
  m.touchHud=true;m.setViewport(size.w,size.h);
  const p=m.current();
  for(const [x,y] of [[PITCH.left+6,PITCH.top+6],[PITCH.right-6,PITCH.bottom-6],[PITCH.left+6,PITCH.bottom-6],[PITCH.right-6,PITCH.top+6]]){
   const lastX=m.camera.x,lastY=m.camera.y;
   p.x=x;p.y=y;p.vx=p.vy=0;m.syncBall(p);
   m.updateCamera(.016);
   assert(Math.abs(m.camera.x-lastX)<=m.camera.w*.046);
   assert(Math.abs(m.camera.y-lastY)<=m.camera.h*.046);
   for(let i=0;i<180;i++)m.updateCamera(.03);
   assert(Math.abs(x-m.camera.x-m.camera.w/2)<2);
   assert(Math.abs(y-m.camera.y-m.camera.h/2)<2);
  }
  assert(m.camera.y<0,'camera can pan outside world to keep the top touchline centered');
  const center={x:m.camera.x+m.camera.w/2,y:m.camera.y+m.camera.h/2};
  m.setViewport(size.w*.95,size.h*.95,true);
  assert(Math.abs(m.camera.x+m.camera.w/2-center.x)<1);
  assert(Math.abs(m.camera.y+m.camera.h/2-center.y)<1);
 }
});
test('mobile follows passes and opponents rather than jumping to a distant selected player',()=>{
 const m=make();m.touchHud=true;const size=mobileViewport(390,844);m.setViewport(size.w,size.h);
 const own=m.current(),q=m.ownPlayers(1)[5];q.x=PITCH.right-100;q.y=PITCH.bottom-10;m.give(q);
 for(let i=0;i<180;i++)m.updateCamera(.03);
 assert(Math.abs(q.x-m.camera.x-m.camera.w/2)<size.w*.06);
 assert(Math.abs(q.y-m.camera.y-m.camera.h/2)<size.h*.06);
 assert.equal(m.current(),own);
 m.ball.owner=null;m.ball.x=PITCH.left+50;m.ball.y=PITCH.cy;m.ball.vx=m.ball.vy=0;
 for(let i=0;i<180;i++)m.updateCamera(.03);
 assert(Math.abs(m.ball.x-m.camera.x-m.camera.w/2)<size.w*.03);
});
test('opposing keeper may miss an on-target shot but cannot reroll on subsequent frames',()=>{
 const m=make(0,'Easy'),k=m.ownPlayers(1)[0],p=m.current();
 k.x=k.prevX=PITCH.right-22;k.y=k.prevY=PITCH.cy;k.dive=0;
 m.kick(p,PITCH.right+35,PITCH.cy,850,'shot');
 Object.assign(m.ball,{x:k.x+2,y:k.y+5,vx:850,vy:0});
 let calls=0;m.random=()=>{calls++;return .999};
 assert.equal(m.keeperContact(k.x-12,k.y+5),false);
 assert.equal(m.ball.keeperMissed,true);
 assert.equal(m.stats[1].saves,0);
 assert.equal(m.keeperContact(k.x-1,k.y+5),false);
 assert.equal(calls,1);
 m.give(p);m.kick(p,PITCH.right+35,PITCH.cy,850,'shot');assert.equal(m.ball.keeperMissed,false);
});
function trial(user,difficulty,seed,old=false,multiplayer=false){
 let n=seed;
 const random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
 const m=make(user,difficulty,multiplayer,random),side=user,d=m.dir(side),gx=m.goalX(side);
 if(old)m.weakKeeper=()=>false;
 const p=m.ownPlayers(side).find(q=>q.slot==='ST'),k=m.ownPlayers(1-side)[0];
 for(const r of m.players)if(r!==p&&r!==k){r.x=PITCH.cx;r.y=PITCH.top+60}
 p.x=gx-d*(200+seed%3*60);p.y=PITCH.cy+(seed%2===0?1:-1)*65;p.vx=p.vy=0;
 k.x=gx-d*20;k.y=PITCH.cy;
 m.give(p);m.shoot(p,true,PITCH.cy+(seed%2===0?1:-1)*(seed%4===0?20:80),{miss:0,label:'Perfect'});
 for(let i=0;i<160;i++){
  m.step(.02);
  if(m.score[user]||m.ball.owner||m.restart)break;
 }
 return m.score[user];
}
test('well-timed close-range shots beat the updated keeper more often across both directions and all difficulty levels',()=>{
 for(const user of [0,1])for(const difficulty of ['Easy','Medium','Hard']){
  let old=0,updated=0;
  for(let seed=1;seed<=48;seed++){
   old+=trial(user,difficulty,seed,true);updated+=trial(user,difficulty,seed);
  }
  assert(updated>old, user+' '+difficulty+': '+updated+' vs '+old);
  assert(updated>=12&&updated<=48);
 }
});
test('online goalie tuning is symmetrical and offline player keeper keeps old protection',()=>{
 for(const user of [0,1]){
  const solo=make(user),online=make(user,'Hard',true);
  assert.equal(solo.weakKeeper(user),false);assert.equal(solo.weakKeeper(1-user),true);
  assert.equal(online.weakKeeper(0),true);assert.equal(online.weakKeeper(1),true);
 }
});
