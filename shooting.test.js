import test from 'node:test';
import assert from 'node:assert/strict';
import {clubs} from './league.js';
import {SoccerMatch,PITCH,SHOT_DECEL,SHOT_MAX_RANGE,shotPowerFactor} from './match.js';
import {snapshot,applySnapshot} from './online.js';
const make=(side=0,difficulty='Easy',random=()=>.5,multiplayer=false)=>{
 const [h,a]=clubs();const m=new SoccerMatch(h,a,[h,a][side].id,{difficulty,random,multiplayer});
 m.kickoff(side);return m;
};
function setup(m,distance,withKeeper=false){
 const side=m.user,d=m.dir(side),gx=m.goalX(side),p=m.ownPlayers(side).find(q=>q.slot==='ST'),k=m.ownPlayers(1-side)[0];
 for(const r of m.players){r.x=PITCH.cx;r.y=PITCH.top+55;r.vx=r.vy=0}
 p.x=gx-d*distance;p.y=PITCH.cy;p.vx=p.vy=0;p.dribbleX=p.face=d;p.dribbleY=0;p.ovr=p.shot=80;
 if(withKeeper){k.x=gx-d*20;k.y=PITCH.cy;k.ovr=78}
 const original=m.ai.bind(m);
 m.ai=(q,dt)=>{if(withKeeper&&q===k)original(q,dt)};
 m.give(p);return p;
}
const rng=seed=>{let n=seed*977+821;return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)};
function run(m,limit=450,dt=.025){
 for(let i=0;i<limit&&!m.restart&&!m.ball.owner&&m.ball.kind!=='loose';i++)m.step(dt);
 return m.score[m.user];
}
test('shot charge rises until the green window; early shots have genuinely lower velocity and range',()=>{
 for(const side of [0,1]){
  const m=make(side),p=setup(m,500);
  m.shoot(p,true,PITCH.cy);
  const shot=m.meter;
  assert(shotPowerFactor(shot)===.28);
  shot.progress=.2;const partial=shotPowerFactor(shot);assert(partial>.28&&partial<1);
  m.finishShot();const slow=Math.hypot(m.ball.vx,m.ball.vy),short=m.ball.roll;
  m.give(p);m.shoot(p,true,PITCH.cy);m.meter.progress=m.meter.center;
  assert.equal(shotPowerFactor(m.meter),1);m.finishShot();
  const fast=Math.hypot(m.ball.vx,m.ball.vy);
  assert(fast>slow*1.7);assert(m.ball.roll>short*2.8);
 }
});
test('perfect maximum-rated midfield shots stop as a recoverable loose ball before the goal in both halves',()=>{
 for(const side of [0,1])for(const half of [1,2])for(const dt of [.016,.05]){
  const m=make(side);m.half=half;const p=setup(m,1200);p.ovr=p.shot=99;
  m.shoot(p,true,PITCH.cy);const {center,distance,maxRange}=m.meter;
  assert(distance>maxRange);m.meter.progress=center;m.finishShot();
  const start={x:m.ball.x,y:m.ball.y},speed=Math.hypot(m.ball.vx,m.ball.vy),roll=speed*speed/(2*SHOT_DECEL);
  assert(roll<=SHOT_MAX_RANGE+1e-9);
  run(m,600,dt);
  assert.equal(m.score[side],0);assert.equal(m.ball.kind,'loose');
  assert.equal(Math.hypot(m.ball.vx,m.ball.vy),0);
  assert(Math.abs(Math.hypot(m.ball.x-start.x,m.ball.y-start.y)-roll)<.01);
  assert(m.ball.x>PITCH.left&&m.ball.x<PITCH.right);
  const q=m.ownPlayers(1-side)[2];q.x=m.ball.x;q.y=m.ball.y;m.step(.02);assert.equal(m.ball.owner,q);
 }
});
test('distance shrinks the green window while keeping existing difficulty assistance at close range',()=>{
 for(const difficulty of ['Easy','Medium','Hard']){
  const m=make(0,difficulty),p=setup(m,220);
  const widths=[];
  for(const distance of [220,550,850,1200]){
   p.x=m.goalX(0)-distance;m.syncBall(p);m.meter=null;m.shoot(p,true,PITCH.cy);
   widths.push(m.meter.width);
  }
  assert(widths[0]>widths[1]&&widths[1]>widths[2]&&widths[2]>widths[3]);
  assert(widths[3]<widths[0]*.3);
 }
});
test('controlled close-range finishing stays rewarding while long and poorly timed shots score less often',()=>{
 for(const difficulty of ['Easy','Medium','Hard']){
  const results={close:0,long:0,poor:0};
  for(let seed=1;seed<=72;seed++)for(const [name,distance,perfect] of [['close',230,true],['long',690,true],['poor',690,false]]){
   const m=make(seed%2,difficulty,rng(seed));const p=setup(m,distance,true);
   m.shoot(p,true,PITCH.cy+(seed%2?1:-1)*75);
   m.meter.progress=perfect?m.meter.center:.25;m.finishShot();
   results[name]+=run(m);
  }
  assert(results.close>results.long,difficulty+' '+JSON.stringify(results));
  assert(results.long>results.poor,difficulty+' '+JSON.stringify(results));
  assert(results.close>=24,difficulty+' '+JSON.stringify(results));
  assert(results.poor<=4,difficulty+' '+JSON.stringify(results));
 }
});
test('online guest receives the same power and distance display data from host',()=>{
 const host=make(0,'Hard',()=>.5,true),guest=new SoccerMatch(host.clubs[0],host.clubs[1],host.clubs[1].id);
 host.withControl(1,()=>{const p=setup(host,690);host.shoot(p,true,PITCH.cy);host.meter.progress=.3});
 assert(applySnapshot(guest,JSON.parse(JSON.stringify(snapshot(host)))));
 assert.equal(guest.meter.distance,host.meter.distance);
 assert.equal(guest.meter.maxRange,host.meter.maxRange);
 assert.equal(shotPowerFactor(guest.meter),shotPowerFactor(host.meter));
});
