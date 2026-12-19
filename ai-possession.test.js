import test from 'node:test';
import assert from 'node:assert/strict';
import {clubs} from './league.js';
import {SoccerMatch,PITCH} from './match.js';
const make=(tactic='Possession',seed=12,user=0,seconds=80)=>{
 const [h,a]=clubs();
 h.tactic=a.tactic='Balanced';[h,a][1-user].tactic=tactic;
 for(const p of [...h.squad,...a.squad])for(const k of ['ovr','pace','pass','shot','def','stamina'])p[k]=75;
 let n=seed;const random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
 const m=new SoccerMatch(h,a,[h,a][user].id,{difficulty:'Medium',seconds,random});m.kickoff(user);return m;
};
test('generated leagues have diverse, reproducible fictional first and last names',()=>{
 const all=clubs().flatMap(c=>c.squad),names=all.map(p=>p.name);
 assert(new Set(names).size>all.length*.96);
 assert(new Set(names.map(n=>n.split(' ')[0])).size>=200);
 assert(new Set(names.map(n=>n.split(' ')[1])).size>=220);
 assert.deepEqual(clubs().flatMap(c=>c.squad).map(p=>p.name),names);
});
test('even a low-block Normal team closes down a stationary human carrier from behind',()=>{
 for(const side of [0,1])for(const half of [1,2]){
  const m=make('Defensive',12,side);m.half=half;m.kickoff(side);
  const p=m.ball.owner,d=m.dir(side),q=m.ownPlayers(1-side)[9];m.random=()=>0;
  for(const r of m.players.filter(r=>r!==p&&r!==q)){r.x=PITCH.cx;r.y=PITCH.top+70;r.vx=r.vy=0}
  p.x=m.goalX(1-side)+d*230;p.y=PITCH.cy;p.dribbleX=d;p.dribbleY=0;p.vx=p.vy=0;
  q.x=p.x-d*165;q.y=p.y;q.vx=q.vy=0;m.syncBall(p);
  for(let i=0;i<260&&m.ball.owner===p;i++)m.step(.04);
  assert.notEqual(m.ball.owner,p,'idle ball carrier cannot stall indefinitely');
  assert(m.stats[1-side].tackles>=1,'defender must actually win a legal challenge');
 }
});
test('running into a touchline does not create fake velocity or an untouchable ball',()=>{
 const m=make(),p=m.current();p.x=PITCH.right-6;p.y=PITCH.cy;m.setStick(1,0);m.input.add('shift');
 for(let i=0;i<60;i++)m.moveControlled(p,.02);
 assert.equal(p.vx,0);assert(p.idleOnBall>1);
 const point=m.dribblePoint(p);assert(point.x<PITCH.right&&point.x>=PITCH.left);
 const q=m.ownPlayers(1)[9];q.x=p.x;q.y=p.y+10;p.shield=0;q.think=q.challenge=0;m.random=()=>0;
 assert(m.tackleReach(q,p));m.tackle(q);assert.equal(m.ball.owner,q);
});
test('Normal AI chooses a safe diagonal outlet instead of passing directly through a defender',()=>{
 const m=make();m.kickoff(1);const p=m.ball.owner,d=m.dir(1),q=m.ownPlayers(1)[5],r=m.ownPlayers(1)[6],op=m.ownPlayers(0)[5];
 for(const x of m.players){x.x=PITCH.left+100;x.y=PITCH.top+45;x.vx=x.vy=0}
 Object.assign(p,{x:PITCH.cx,y:PITCH.cy});Object.assign(q,{x:p.x+d*200,y:p.y});
 Object.assign(r,{x:p.x-d*70,y:p.y+150});Object.assign(op,{x:p.x+d*95,y:p.y});
 m.give(p);m.tick+=1;p.think=0;
 assert(!m.cpuPassOptions(p).some(o=>o.q===q));assert.equal(m.cpuPassOptions(p)[0]?.q,r);
 m.ai(p,.03);assert.equal(m.ball.target,r);assert.equal(m.ball.kind,'pass');
});
test('both teams receive possession credit for a controlled pass in flight, but not an unowned shot',()=>{
 for(const side of [0,1]){
  const m=make();m.kickoff(side);const p=m.ball.owner,q=m.ownPlayers(side)[5];m.plan=()=>{};m.ai=()=>{};
  for(const x of m.players){x.x=PITCH.left+100;x.y=PITCH.top+45;x.vx=x.vy=0}
  p.x=PITCH.cx;p.y=PITCH.cy;q.x=p.x+m.dir(side)*380;q.y=p.y;m.syncBall(p);
  m.pass(p,side===m.user,false,q);const before=m.stats[side].possession;m.step(.04);
  assert.equal(m.ball.owner,null);assert(m.stats[side].possession>before);assert.equal(m.stats[1-side].possession,0);
  m.kick(p,p.x+m.dir(side)*400,p.y,700,'shot');const credit=m.stats[side].possession;m.step(.04);
  assert.equal(m.stats[side].possession,credit);
 }
});
test('equal-rated Normal possession team competes for the ball and creates shots against idle opposition',()=>{
 const m=make('Possession',12,0,80);
 for(let i=0;i<6000&&!m.ended;i++){
  if(m.paused)m.resume();
  if(m.piece?.p.side===0)m.pass(m.piece.p,true,false,m.piece.target);
  m.step(.04);
 }
 assert(m.ended);
 const [human,ai]=m.stats,share=ai.possession/(human.possession+ai.possession);
 assert(share>.55,'idle opposition should not monopolize the ball');
 assert(ai.passes>=8&&ai.completed/ai.passes>.65,'CPU keeps the ball with real completed passes');
 assert(ai.shots>=2,'possession turns into genuine attempts');
 assert(ai.tackles>=2,'the CPU actively wins possession');
});
test('an active human-style press and passing strategy can still compete against Normal possession AI',()=>{
 // Equal ratings, realistic imperfect player inputs, no position overrides or
 // forced turnovers. Results vary with the seed; require both teams to play.
 const m=make('Possession',42,0,100);
 for(let i=0;i<7000&&!m.ended;i++){
  if(m.paused)m.resume();
  if(m.piece?.p.side===0)m.pass(m.piece.p,true,false,m.piece.target);
  const p=m.ball.owner;
  if(p?.side===0){
   m.setStick(m.dir(0),0);m.input.add('shift');m.input.delete('press');
   const op=m.nearest(1,p);
   if(m.tick-p.receivedAt>.3&&Math.hypot(p.x-op.x,p.y-op.y)<105){
    const q=m.choosePass(p,true)||m.ownPlayers(0).filter(q=>q!==p&&q.slot!=='GK'&&m.laneClearance(p,q,0)>32).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];if(q&&m.laneClearance(p,q,0)>32)m.tapPlayer(m.players.indexOf(q));
   }
   if(m.ball.owner===p&&Math.abs(m.goalX(0)-p.x)<370&&Math.abs(p.y-PITCH.cy)<240){
    m.shoot(p,true);if(m.meter){m.meter.progress=m.meter.center;m.finishShot()}
   }
  }else{m.setStick();if(p?.side===1){if(i%8===0)m.action('press-select');m.input.add('press')}else m.input.delete('press')}
  m.step(.04);
 }
 assert(m.ended);const [human,ai]=m.stats,share=ai.possession/(human.possession+ai.possession);
 assert(share>.30&&share<.75,'both sides can hold the ball');
 assert(human.completed>0&&human.shots>0,'human inputs still create chances');
 assert(ai.completed>0&&ai.shots>0,'CPU passes and attacks rather than stalls');
});
