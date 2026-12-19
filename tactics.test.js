import test from 'node:test';
import assert from 'node:assert/strict';
import {clubs,FORMATIONS} from './league.js';
import {SoccerMatch,PITCH} from './match.js';
const make=(formation='4-3-3',side=0,half=1)=>{
 const [h,a]=clubs();h.tactic=a.tactic='Balanced';[h,a][side].formation=formation;
 const m=new SoccerMatch(h,a,[h,a][side].id,{random:()=>.5});
 m.half=half;m.kickoff(side);return m;
};
test('all formations provide forward passing options and retain center backs in either half',()=>{
 for(const formation of Object.keys(FORMATIONS))for(const side of [0,1])for(const half of [1,2]){
  const m=make(formation,side,half),p=m.current(),d=m.dir(side);
  p.x=m.goalX(1-side)+d*1750;p.y=PITCH.cy;p.dribbleX=p.face=d;p.dribbleY=0;m.syncBall(p);m.plan(side);
  const mates=m.ownPlayers(side).filter(q=>q!==p&&q.slot!=='GK');
  const forward=mates.filter(q=>(q.tx-p.x)*d>30&&Math.hypot(q.tx-p.x,q.ty-p.y)<500);
  assert(forward.length>=3,formation+' has at least three targets in front of the ball');
  assert(forward.some(q=>q.ty<p.y-70)&&forward.some(q=>q.ty>p.y+70),'use both sides of pitch');
  assert(mates.filter(q=>q.slot==='CB').every(q=>(p.x-q.tx)*d>300),'rest defense stays behind attack');
  assert(mates.some(q=>q.slot!=='CB'&&(p.x-q.tx)*d>100&&Math.abs(q.ty-p.y)<280),'holding midfielder stays available');
 }
});
test('teammates run with a moving ball carrier rather than remaining in midfield',()=>{
 const m=make(),p=m.current();p.x=1250;p.y=PITCH.cy;
 for(let i=0;i<200;i++){
  m.tick+=.04;p.x+=3.7;m.syncBall(p);
  if(i%3===0){m.plan(0);m.plan(1)}
  for(const q of m.ownPlayers(0).filter(q=>q!==p))m.ai(q,.04);
 }
 const mates=m.ownPlayers(0).filter(q=>q!==p);
 assert(mates.filter(q=>q.x-p.x>30&&Math.hypot(q.x-p.x,q.y-p.y)<500).length>=3);
 assert(mates.filter(q=>q.slot==='CB').every(q=>q.x<p.x-300));
});
test('losing possession resets support runners to pressing and covering jobs',()=>{
 const m=make(),p=m.current();p.x=1800;p.y=PITCH.cy;m.syncBall(p);m.plan(0);
 const enemy=m.ownPlayers(1)[9];enemy.x=p.x+100;enemy.y=p.y;m.give(enemy);m.plan(0);
 const defenders=m.ownPlayers(0).filter(q=>q.slot!=='GK');
 assert(defenders.every(q=>q.recovering&&!q.running));
 assert.equal(defenders.filter(q=>q.job==='press').length,1);
 assert.equal(defenders.filter(q=>q.job==='cover').length,1);
 assert(defenders.filter(q=>q.mark).length<=2);
 assert(defenders.filter(q=>q.slot==='CB').every(q=>q.tx<enemy.x));
 m.tick+=3;m.plan(0);assert(defenders.every(q=>!q.recovering));
});
test('CPU cannot shoot immediately after a turnover, but can still shoot a settled open chance',()=>{
 const m=make(),q=m.ownPlayers(1)[9];q.x=PITCH.left+210;q.y=PITCH.cy;
 for(const p of m.ownPlayers(0))if(p.slot!=='GK'){p.x=1200;p.y=200}
 m.give(q);q.think=0;
 m.ai(q,.01);assert.equal(m.ball.owner,q);assert.equal(m.stats[1].shots,0);
 m.tick+=1;q.think=0;m.ai(q,.01);
 assert.equal(m.ball.kind,'shot');assert.equal(m.stats[1].shots,1);
});
test('close defender blocks a shot even during the shooter lock',()=>{
 const m=make(),p=m.current(),q=m.ownPlayers(1)[2];
 p.x=2000;p.y=PITCH.cy;q.x=p.x+35;q.y=p.y;
 for(const r of m.ownPlayers(1).filter(r=>r!==q)){r.x=2200;r.y=300}
 m.syncBall(p);m.kick(p,PITCH.right+35,PITCH.cy+5,800,'shot');
 const b=m.ball,ox=b.x,oy=b.y;b.x+=55;assert(b.lock>0);
 assert(m.shotBlock(ox,oy));assert.equal(b.kind,'rebound');assert.equal(b.last,1);
});
test('equal-rated computer-controlled defenders have equal legal challenge odds on both teams',()=>{
 for(const side of [0,1]){
  const m=make(),o=m.ownPlayers(1-side)[9],p=m.ownPlayers(side)[2];
  o.x=1300;o.y=680;o.vx=o.vy=0;o.dribbleX=1;o.dribbleY=0;
  p.x=o.x+15;p.y=o.y+5;p.ovr=p.def=o.ovr=o.pace=o.pass=75;
  m.give(o,0);o.shield=0;p.think=p.challenge=0;
  m.random=()=>.55;m.tackle(p);assert.equal(m.ball.owner,p);
 }
});
