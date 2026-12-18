import test from 'node:test';
import assert from 'node:assert/strict';
import {clubs} from './league.js';
import {SoccerMatch,PITCH,MATCH_PACE} from './match.js';
import {projectMatch,replayFrame,replayView,GOAL_REPLAY_SECONDS} from './presentation.js';
import {snapshot,applySnapshot} from './online.js';
const make=(mp=false)=>{
 const [h,a]=clubs();return new SoccerMatch(h,a,h.id,{multiplayer:mp,random:()=>.5});
};
test('projected stats use the selected lineup and give consistent totals',()=>{
 const m=make(),p=projectMatch(m);
 assert.equal(p.odds.reduce((a,b)=>a+b),100);assert.equal(p.possession.reduce((a,b)=>a+b),100);
 assert(p.goals.every(x=>x>0));assert(p.shots.every(x=>x>=2));
 const old=p.odds[0];m.ownPlayers(0).forEach(q=>{q.ovr=99;q.pass=99;q.shot=99});
 const next=projectMatch(m);assert(next.odds[0]>old);assert(next.possession[0]>p.possession[0]);assert(next.goals[0]>p.goals[0]);
 m.intro=true;const before=m.ball.owner;m.action('pass');m.step(.05);
 assert.equal(m.elapsed,0);assert.equal(m.ball.owner,before);assert.deepEqual(m.score,[0,0]);
});
test('goal replay captures actual moving frames and freezes match clock without changing live state',()=>{
 const m=make(),p=m.current();m.input.add('d');
 for(let i=0;i<25;i++)m.step(.025);
 m.ball.kicker=p;m.ball.owner=null;m.ball.x=PITCH.right;m.ball.y=PITCH.cy;
 m.goal(0);const g=m.highlight,clock=m.elapsed;
 assert.equal(g.scorer,p.name);assert.deepEqual(g.score,[1,0]);assert.equal(m.goalLog.length,1);
 assert(g.frames.length>2);
 const first=replayFrame(g.frames,0),last=replayFrame(g.frames,1),mid=replayFrame(g.frames,.5);
 assert.equal(last.ball.x,PITCH.right);assert(first.players[m.players.indexOf(p)].x<mid.players[m.players.indexOf(p)].x);
 const currentX=p.x,view=replayView(m,g,.5,PITCH);
 assert(view.isReplay);assert.equal(view.players.length,22);assert.notEqual(view.players[0],m.players[0]);assert.equal(p.x,currentX);
 assert(view.camera.x>=0&&view.camera.x<=PITCH.width-view.camera.w);
 assert(m.replayRemaining>GOAL_REPLAY_SECONDS-.01);for(let i=0;i<50;i++)m.step(.02);
 assert.equal(m.elapsed,clock);assert.deepEqual(m.score,[1,0]);m.skipReplay();m.step(.02);
 assert.equal(m.highlight,null);assert.equal(m.restart,null);assert.equal(m.ball.owner.side,1);
 assert.equal(m.goalLog.length,1);
});
test('replay buffer is bounded and clears between kickoffs',()=>{
 const m=make();for(let i=0;i<500;i++)m.step(.02);
 assert(m.replayBuffer.frames.length<=52);const f=m.replayBuffer.frames;
 assert(!f.length||f.at(-1).tick-f[0].tick<=3.5);
 m.kickoff(1);assert.equal(m.replayBuffer.frames.length,0);
});
test('goal kicks reset both lineups, with opposition outside box and a short outlet in either half',()=>{
 for(const half of [1,2])for(const side of [0,1]){
  const m=make();m.half=half;const d=m.dir(side),gx=m.goalX(1-side);
  for(const p of m.players){p.x=gx+d*45;p.y=PITCH.cy;p.vx=130;p.vy=50;p.dive=.3}
  m.setPiece(side,gx+d*30,PITCH.cy,'Goal kick · Test');const r=m.restart;m.restart=null;m.arrange(r);
  assert.equal(m.ball.owner.slot,'GK');assert.equal(m.ball.owner.side,side);assert.equal(m.piece.type,'Goal kick');
  for(const opp of m.ownPlayers(1-side))assert((opp.x-gx)*d>=380-1e-8);
  assert(m.players.every(p=>p.vx===0&&p.vy===0&&p.dive===0));
  const q=m.piece.target;assert(q&&q.side===side&&q.slot==='CB');
  assert(Math.hypot(q.x-m.ball.owner.x,q.y-m.ball.owner.y)<300);
  m.pass(m.ball.owner,m.isHuman(side),false,q);assert.equal(m.ball.target,q);assert.equal(m.piece,null);
 }
});
test('online guest captures replay from received match snapshots with score and restart synchronization',()=>{
 const host=make(true),[h,a]=host.clubs,guest=new SoccerMatch(h,a,a.id);
 for(let i=0;i<20;i++){host.step(.04);applySnapshot(guest,JSON.parse(JSON.stringify(snapshot(host))))}
 const p=host.ball.owner;host.ball.kicker=p;host.ball.owner=null;host.ball.x=PITCH.right;host.ball.y=PITCH.cy;host.goal(0);
 applySnapshot(guest,JSON.parse(JSON.stringify(snapshot(host))));
 assert.equal(guest.highlight.id,host.highlight.id);assert.deepEqual(guest.highlight.score,[1,0]);
 assert(guest.highlight.frames.length>1);assert.equal(guest.replayRemaining,host.replayRemaining);
 applySnapshot(guest,JSON.parse(JSON.stringify(snapshot(host))));assert.equal(guest.goalLog.length,1);
 for(let i=0;i<110;i++)host.step(.05);
 applySnapshot(guest,JSON.parse(JSON.stringify(snapshot(host))));assert.equal(guest.highlight,null);assert.equal(guest.replayRemaining,0);
});
