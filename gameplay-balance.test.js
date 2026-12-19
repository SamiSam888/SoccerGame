import test from 'node:test';
import assert from 'node:assert/strict';
import {clubs} from './league.js';
import {SoccerMatch,PITCH,skill} from './match.js';
import {DIFFICULTIES} from './difficulty.js';
import {applyInput} from './online.js';
const make=(difficulty='Medium',random=()=>.5,multiplayer=false)=>{
 const [h,a]=clubs();h.tactic=a.tactic='Balanced';return new SoccerMatch(h,a,h.id,{difficulty,random,multiplayer});
};
const park=m=>{for(const p of m.players){p.x=p.prevX=PITCH.cx;p.y=p.prevY=PITCH.top+50;p.vx=p.vy=0}};
test('individual pace, stamina, passing, shooting and defense meaningfully separate players at the same OVR',()=>{
 const m=make(),p=m.current(),q=m.ownPlayers(0)[5];
 park(m);p.x=900;p.y=PITCH.cy;q.x=1300;q.y=PITCH.cy;p.ovr=72;m.give(p);
 const run=rating=>{p.x=900;p.energy=100;p.pace=p.stamina=rating;m.move(p,100,0,.05,true);const speed=p.vx;let dir=1;for(let i=1;i<600;i++){if(p.x>2000)dir=-1;if(p.x<500)dir=1;m.move(p,dir*100,0,.05,true)}return [speed,p.energy]};
 const low=run(50),high=run(94);assert(high[0]>low[0]*1.55);assert(high[1]>low[1]+3);
 const pass=rating=>{p.x=900;p.y=PITCH.cy;p.pass=rating;m.give(p);m.pass(p,true,false,q);return Math.hypot(m.ball.vx,m.ball.vy)};
 assert(pass(94)>pass(50)*1.3);
 p.x=PITCH.right-260;p.y=PITCH.cy;const shot=rating=>{p.shot=rating;m.give(p);m.shoot(p,true,PITCH.cy);return [m.meter.width,m.meter.maxRange]};
 const weak=shot(50),strong=shot(94);assert(strong[0]>weak[0]*1.5);assert(strong[1]>weak[1]*1.5);
 for(const [def,win] of [[45,false],[95,true]]){
  const o=m.ownPlayers(1)[9];o.x=1200;o.y=680;o.ovr=o.pass=o.pace=72;o.dribbleX=1;o.dribbleY=0;
  p.x=1218;p.y=685;p.def=def;p.think=p.challenge=0;m.give(o);o.shield=0;m.random=()=>.72;m.tackle(p,true);assert.equal(m.ball.owner===p,win);
 }
 assert(skill({ovr:70,pace:90},'pace')>skill({ovr:70,pace:50},'pace'));
});
test('smart pass aim from the action thumb works independently of moving stick, including guest actions',()=>{
 for(const remote of [false,true]){
  const m=make('Medium',()=>.5,remote),side=remote?1:0;m.kickoff(side);
  const p=m.ball.owner,top=m.ownPlayers(side)[5],bottom=m.ownPlayers(side)[6];park(m);
  p.x=PITCH.cx;p.y=PITCH.cy;top.x=bottom.x=p.x;top.y=p.y-180;bottom.y=p.y+180;m.give(p);
  if(remote){applyInput(m,{type:'input',keys:['shift'],stick:{x:0,y:-1}},0);applyInput(m,{type:'action',key:'smart-pass',aim:{x:0,y:1}},0);
   m.withControl(side,()=>assert.deepEqual(m.movement(),{x:0,y:-1}));
  }else{m.setStick(0,-1);m.input.add('shift');m.action('smart-pass',{x:0,y:1});assert.deepEqual(m.movement(),{x:0,y:-1})}
  assert.equal(m.ball.target,bottom);
 }
});
test('loft button performs a cross high up the field and a finite, upfield clearance near own goal in either direction',()=>{
 for(const half of [1,2]){
  const m=make();m.half=half;m.kickoff(0);const p=m.current(),d=m.dir(0),gx=m.goalX(0),q=m.ownPlayers(0)[8];
  park(m);p.x=gx-d*280;p.y=PITCH.cy+330;q.x=gx-d*120;q.y=PITCH.cy;m.give(p);
  m.action('loft',{x:d*.4,y:-.9});assert.equal(m.ball.delivery,'Cross');assert.equal(m.ball.target,q);assert.equal(m.ball.kind,'pass');
  assert(m.stats[0].passes>0);
  p.x=m.goalX(1)+d*150;p.y=PITCH.cy;m.give(p);m.action('loft',{x:d,y:0});
  assert.equal(m.ball.kind,'clearance');assert.equal(m.ball.delivery,'Clearance');assert(m.ball.vx*d>0);assert(m.ball.decel>0);
  assert(m.ball.roll<=850);assert.equal(m.ball.target,null);
 }
});
test('medium attacks are faster than its defense and hard control assistance is close to medium',()=>{
 const m=make(),p=m.ownPlayers(1)[9];park(m);p.x=PITCH.cx;p.y=PITCH.cy;p.energy=100;
 m.ball.owner=null;m.move(p,100,0,.02,true);const defending=p.vx;
 m.give(p);p.energy=100;m.move(p,100,0,.02,true);assert(p.vx>defending*.93*1.13);
 const {Medium,Hard}=DIFFICULTIES;
 assert(Hard.shotTime/Medium.shotTime>.9);
 assert(Hard.userReceiveShield/Medium.userReceiveShield>.8);
 assert(Hard.receiverRadius/Medium.receiverRadius>.9);
});
test('defensive press button selects the closest player and does not override manual joystick movement',()=>{
 const m=make();m.kickoff(1);const enemy=m.ball.owner,nearest=m.ownPlayers(0)[6];park(m);enemy.x=PITCH.cx;enemy.y=PITCH.cy;nearest.x=enemy.x+100;nearest.y=enemy.y;m.syncBall(enemy);
 m.action('press-select');assert.equal(m.current(),nearest);
 m.input.add('press');let x=nearest.x;m.moveControlled(nearest,.05);assert(nearest.x<x);
 m.setStick(0,1);const y=nearest.y;m.moveControlled(nearest,.05);assert(nearest.y>y);
});

test('a real high-quality CPU shot can beat the user keeper on Medium, but Easy retains contact protection',()=>{
 for(const difficulty of ['Easy','Medium','Hard']){
  const m=make(difficulty,()=>.999);m.kickoff(1);const p=m.ball.owner,k=m.ownPlayers(0)[0];
  p.x=PITCH.left+250;p.y=PITCH.cy;p.ovr=p.shot=90;m.syncBall(p);
  k.x=k.prevX=PITCH.left+20;k.y=k.prevY=PITCH.cy;k.ovr=65;k.dive=0;
  m.kick(p,PITCH.left-35,PITCH.cy,820,'shot');
  Object.assign(m.ball,{x:k.x-3,y:k.y+8,vx:-820,vy:0});
  const saved=m.keeperContact(k.x+8,k.y+8);
  assert.equal(saved,difficulty==='Easy');assert.equal(m.stats[0].saves,difficulty==='Easy'?1:0);
 }
});
