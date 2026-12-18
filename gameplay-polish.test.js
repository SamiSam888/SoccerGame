import test from 'node:test';
import assert from 'node:assert/strict';
import {clubs} from './league.js';
import {PITCH,SoccerMatch} from './match.js';
import {snapshot,applySnapshot} from './online.js';
const make=(side=0,difficulty='Easy',multiplayer=false)=>{
 const [h,a]=clubs();h.tactic=a.tactic='Possession';return new SoccerMatch(h,a,[h,a][side].id,{difficulty,multiplayer,random:()=>.5});
};
function arrange(m){
 const p=m.current(),d=m.dir(p.side),q=m.ownPlayers(p.side).find(x=>x.slot==='CM');
 for(const r of m.players){r.x=PITCH.left+100+r.i*15;r.y=PITCH.top+50;r.vx=r.vy=0}
 p.x=PITCH.cx;p.y=PITCH.cy;q.x=p.x+d*140;q.y=p.y+130;
 m.give(p);return {p,q,d};
}
test('highlighted space ahead of the teammate is a real lead pass in either attacking direction',()=>{
 for(const side of [0,1]){
  const m=make(side);m.kickoff(side);const {p,q,d}=arrange(m);
  const point={x:q.x+d*112,y:q.y};
  const option=m.leadOption(p,point);assert(option);assert.equal(option.player,q);
  assert(m.pointerAction(point,point,30));
  assert.equal(m.ball.target,q);assert.equal(m.ball.lead,true);
  assert(p.runUntil>m.tick);assert.equal(m.current(),p);
  assert.equal(p.animKind,1);
  // Receiving the run changes selection and rewards the completed pass.
  m.ai=(r,dt)=>{if(r===q)m.move(r,m.ball.x+m.ball.vx*.10-r.x,m.ball.y+m.ball.vy*.10-r.y,dt,true)};
  m.plan=()=>{};
  for(let i=0;i<220&&!m.ball.owner;i++)m.step(.02);
  assert.equal(m.ball.owner,q);assert.equal(m.current(),q);assert.equal(q.animKind,4);
  assert(m.event.startsWith('Through ball received'));
 }
});
test('possession AI stops recycling and commits to progressive play instead of passing sideways forever',()=>{
 for(const user of [0,1])for(const difficulty of ['Easy','Medium','Hard']){
  const m=make(user,difficulty),side=1-user,d=m.dir(side);m.kickoff(side);
  const p=m.ball.owner,q=m.ownPlayers(side).find(r=>r.slot==='CM'),r=m.ownPlayers(side).find(r=>r.slot==='LW');
  for(const x of m.players){if(x!==p&&x!==q&&x!==r){x.x=PITCH.cx;x.y=PITCH.top+30}}
  p.x=PITCH.cx;p.y=PITCH.cy;q.x=p.x-d*110;q.y=p.y+75;r.x=p.x+d*230;r.y=p.y-85;
  m.give(p);m.cpuFlow={side,high:(p.x-m.goalX(1-side))*d,progressAt:m.tick,recycles:0};
  const limit=difficulty==='Easy'?2:difficulty==='Medium'?3:4;
  for(let i=0;i<limit;i++){
   m.pass(p,false,false,q);m.give(p);
  }
  assert(m.cpuMustAdvance(p));assert.equal(m.progressivePass(p),r);
  m.tick+=1;p.shield=0;p.think=0;m.ai(p,.03);
  assert.equal(m.ball.target,r,'late possession must progress, not recycle');
  m.give(r);assert.equal(m.cpuMustAdvance(r),false,'real attacking progression restores possession style');
 }
});
test('possession receiver cannot immediately ping-pong the ball and a turnover resets the recycle budget',()=>{
 const m=make();m.kickoff(1);const p=m.ball.owner,q=m.ownPlayers(1).find(r=>r.slot==='CM');
 p.x=PITCH.cx;p.y=PITCH.cy;q.x=p.x-65;q.y=p.y+125;m.syncBall(p);
 for(const r of m.players)if(r!==p&&r!==q){r.x=PITCH.left+100;r.y=PITCH.top+30}
 m.choosePass=()=>q;p.shield=0;p.think=0;m.ai(p,.02);
 assert.equal(m.ball.owner,p,'must hold possession briefly before another pass');
 m.tick+=.70;p.shield=0;p.think=0;m.ai(p,.02);
 assert.equal(m.ball.target,q);
 m.give(m.ownPlayers(0)[5]);assert.equal(m.cpuFlow,null);
 assert.deepEqual(m.passChains,[0,0]);
});
test('new action poses synchronize to the online guest and appear on captured replay frames',()=>{
 const m=make(0,'Hard',true),[h,a]=m.clubs,guest=new SoccerMatch(h,a,a.id);
 const p=m.current(),q=m.ownPlayers(0)[5];m.pass(p,true,false,q);
 m.replayBuffer.record(m,true);
 assert.equal(m.replayBuffer.clip().at(-1).players[m.players.indexOf(p)].animKind,1);
 assert(applySnapshot(guest,JSON.parse(JSON.stringify(snapshot(m)))));
 assert.equal(guest.players[m.players.indexOf(p)].animKind,1);
 assert.equal(guest.players[m.players.indexOf(p)].animX,p.animX);
});
