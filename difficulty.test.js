import test from 'node:test';
import assert from 'node:assert/strict';
import {clubs} from './league.js';
import {SoccerMatch,PITCH} from './match.js';
import {DIFFICULTIES,loadDifficulty,saveDifficulty} from './difficulty.js';
const make=(difficulty,random=()=>.5,multiplayer=false,side=0)=>{
 const [h,a]=clubs();h.tactic=a.tactic='High press';
 const m=new SoccerMatch(h,a,[h,a][side].id,{difficulty,random,multiplayer});
 m.kickoff(side);return m;
};
test('difficulty setting defaults to Easy and persists without modifying match saves',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 assert.equal(loadDifficulty(storage),'Easy');
 assert(saveDifficulty(storage,'Medium'));assert.equal(loadDifficulty(storage),'Medium');
 assert(!saveDifficulty(storage,'Invalid'));assert.equal(loadDifficulty(storage),'Medium');
});
test('online matches never receive offline assists; only paused offline matches can change difficulty',()=>{
 const m=make('Easy',()=>.5,true);assert.equal(m.difficulty,'Hard');m.paused=true;
 assert(!m.changeDifficulty('Easy'));assert.deepEqual(m.userAssist(m.user),DIFFICULTIES.Hard);
 const offline=make('Hard');assert(!offline.changeDifficulty('Medium'));offline.paused=true;
 assert(offline.changeDifficulty('Medium'));assert.deepEqual(offline.assists,DIFFICULTIES.Medium);
 assert(!offline.changeDifficulty('Invalid'));
});
test('difficulty presets meaningfully widen space, slow opposing players, and reduce close marking',()=>{
 for(const side of [0,1]){
  const distances=[],marks=[];
  for(const difficulty of ['Easy','Medium','Hard']){
   const m=make(difficulty,()=>.5,false,side),p=m.current(),q=m.ownPlayers(1-side)[9];
   p.x=m.goalX(side)-m.dir(side)*350;p.y=PITCH.cy;m.syncBall(p);m.plan(1-side);
   marks.push(m.ownPlayers(1-side).filter(q=>q.mark).length);
   q.energy=100;const x=q.x;m.move(q,100,0,.1);distances.push(q.x-x);
  }
  assert.equal(marks[0],0);assert(marks[1]<=1);assert(distances[0]<distances[1]&&distances[1]<distances[2]);
 }
});
test('Easy and Medium protect possession longer, but never allow a rear steal',()=>{
 for(const difficulty of ['Easy','Medium','Hard']){
  const m=make(difficulty,()=>0),p=m.current(),q=m.ownPlayers(1)[9];
  m.ball.last=1;m.give(p);assert.equal(p.shield,DIFFICULTIES[difficulty].userTurnoverShield);
  p.x=1300;p.y=680;p.vx=100;p.vy=0;p.phase=0;m.syncBall(p);
  p.shield=0;q.x=p.x-10;q.y=p.y;q.think=q.challenge=0;m.tackle(q);
  assert.equal(m.ball.owner,p);
  q.x=p.x+18;q.y=p.y;m.tackle(q);assert.equal(m.ball.owner,q);
 }
});
test('Easy has a larger real reception zone and less generous CPU interceptions',()=>{
 for(const difficulty of ['Easy','Medium','Hard']){
  const m=make(difficulty),p=m.current(),q=m.ownPlayers(1)[2],r=m.ownPlayers(0)[2];
  m.players.forEach(x=>{x.x=x.prevX=1800;x.y=x.prevY=100});
  p.x=p.prevX=1200;p.y=p.prevY=680;q.x=q.prevX=1300;q.y=q.prevY=694;
  r.x=r.prevX=1400;r.y=r.prevY=680;
  Object.assign(m.ball,{owner:null,x:1340,y:680,last:0,passer:p,target:r,kind:'pass',lock:1,delivery:null});
  assert.equal(m.passContact(1250,680),difficulty==='Hard');
  if(difficulty==='Hard')assert.equal(m.ball.owner,q);
 }
});
test('shot timing on Easy has a visibly wider target and lasts longer',()=>{
 for(const difficulty of ['Easy','Medium','Hard']){
  const m=make(difficulty),p=m.current();p.x=m.goalX(0)-230;p.y=PITCH.cy;m.syncBall(p);m.shoot(p,true);
  assert(m.meter.width>=DIFFICULTIES[difficulty].shotWidth);
  m.step(.05);
  assert(Math.abs(m.meter.progress-.05/DIFFICULTIES[difficulty].shotTime)<1e-6);
 }
});
test('a sprint from kickoff reaches shooting range on Easy, unlike the original Hard defense',()=>{
 for(const seed of [1,2,3,4]){
  const advance=difficulty=>{
   let n=seed;const random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
   const m=make(difficulty,random),p=m.current(),x=p.x;
   m.setStick(1,0);m.input.add('shift');
   for(let i=0;i<450&&m.ball.owner===p;i++){
    if(m.goalX(0)-p.x<430){m.shoot(p,true);m.meter.progress=m.meter.center;m.finishShot();break}
    m.step(.04);
   }
   return {shots:m.stats[0].shots,distance:p.x-x};
  };
  const h=advance('Hard'),medium=advance('Medium'),e=advance('Easy');
  assert.equal(h.shots,0);assert.equal(e.shots,1);
  assert(medium.distance>h.distance&&e.distance>medium.distance);
 }
});
