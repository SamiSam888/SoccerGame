import test from 'node:test';
import assert from 'node:assert/strict';
import {clubs} from './league.js';
import {SoccerMatch,PITCH} from './match.js';
import {applyInput} from './online.js';
const make=(user=0,random=()=>.5,multiplayer=false)=>{
 const [h,a]=clubs();return new SoccerMatch(h,a,[h,a][user].id,{random,multiplayer});
};
function arrangeCorner(m,side){
 m.setPiece(side,m.goalX(side)-m.dir(side)*7,PITCH.top+5,'Corner · Test');
 const r=m.restart;m.restart=null;m.arrange(r);
 return m.piece;
}
test('teammate tap next to goal always passes, even while in shot timing',()=>{
 const m=make(),p=m.current(),q=m.ownPlayers(0)[8];
 q.x=PITCH.right-18;q.y=PITCH.cy;
 m.shoot(p,true);assert(m.meter);
 assert(m.pointerAction({x:q.x,y:q.y-5},{x:q.x,y:q.y-5},40));
 assert.equal(m.meter,null);assert.equal(m.ball.target,q);assert.equal(m.stats[0].shots,0);
});
test('one direct player tap selects receiver by identity; online rejects opponent and invalid taps',()=>{
 const m=make(0,()=>.5,true);m.kickoff(1);
 const p=m.ball.owner,q=m.ownPlayers(1)[5],wrong=m.ownPlayers(0)[5];
 applyInput(m,{type:'tap-player',index:22},0);assert.equal(m.ball.owner,p);
 applyInput(m,{type:'tap-player',index:m.players.indexOf(wrong)},0);assert.equal(m.ball.owner,p);
 applyInput(m,{type:'tap-player',index:m.players.indexOf(q)},0);
 assert.equal(m.ball.target,q);assert.equal(m.stats[1].passes,1);
});
test('a repeated AI corner uses a different short routine, with no aerial header',()=>{
 const m=make(0,()=>.9);
 const first=arrangeCorner(m,1);assert.equal(first.shortCorner,false);
 m.pass(first.p,false,false,first.target);assert.equal(m.ball.delivery,'Corner');
 m.tick+=3;
 const second=arrangeCorner(m,1);
 assert.equal(second.shortCorner,true);
 assert(Math.hypot(second.target.x-second.p.x,second.target.y-second.p.y)<235);
 m.pass(second.p,false,false,second.target);assert.equal(m.ball.delivery,'Short corner');
 m.give(m.ownPlayers(0)[0]);assert.equal(m.cornerRun,null);
 assert.equal(arrangeCorner(m,1).shortCorner,false);
});
test('a contested corner cross can be headed clear and changes possession',()=>{
 const m=make(0,()=>0);
 const r=arrangeCorner(m,1);
 // First corner can be short; explicitly deliver to the central forward.
 const q=m.ownPlayers(1).find(p=>p.slot==='ST'&&p!==r.p)||m.ownPlayers(1)[9];
 m.pass(r.p,false,false,q);assert.equal(m.ball.delivery,'Corner');
 const b=m.ball,o=m.ownPlayers(0)[4];q.x=400;q.y=680;o.x=q.x+12;o.y=q.y;
 for(const p of m.players){
  if(p!==q&&p!==o){p.x=1000+p.i*50;p.y=110+(p.side*100)}
  p.prevX=p.x;p.prevY=p.y;
 }
 // A descending cross reaches the attacker with a defender beside him.
 Object.assign(b,{x:q.x,y:q.y,vx:80,vy:0,lock:0});
 assert(m.passContact(q.x-20,q.y));
 assert.equal(b.kind,'clearance');assert.equal(b.last,0);assert.equal(b.owner,null);
 assert(m.event.includes('Headed clear'));
});
test('an unchallenged cross produces a weaker and potentially wide header',()=>{
 const m=make(0,()=>.7),r=arrangeCorner(m,1),q=r.target;
 m.pass(r.p,false,false,q);
 for(const p of m.players){if(p!==q){p.x=1200+p.i*50;p.y=160}
  p.prevX=p.x;p.prevY=p.y}
 q.x=300;q.y=PITCH.cy;q.prevX=q.x;q.prevY=q.y;
 Object.assign(m.ball,{x:q.x,y:q.y,vx:-80,vy:0,lock:0});
 assert(m.passContact(q.x+20,q.y));assert.equal(m.ball.owner,q);assert(q.headerUntil>m.tick);
 m.random=()=>0;m.shoot(q,false);
 assert.equal(m.ball.header,true);assert.equal(m.ball.kind,'shot');assert(m.event.startsWith('Header'));
 const headerSpeed=Math.hypot(m.ball.vx,m.ball.vy);
 const crossing=m.ball.y+(PITCH.left-m.ball.x)*m.ball.vy/m.ball.vx;
 assert(Math.abs(crossing-PITCH.cy)>PITCH.goal,'poor header misses the posts');
 m.give(q);m.shoot(q,false);assert.equal(m.ball.header,false);
 assert(headerSpeed<Math.hypot(m.ball.vx,m.ball.vy)*.75);
});
test('keeper can parry a header back into play rather than conceding another corner',()=>{
 const m=make(),k=m.ownPlayers(0)[0];
 k.x=PITCH.left+20;k.y=PITCH.cy;k.prevX=k.x;k.prevY=k.y;k.dive=0;
 const b=m.ball;Object.assign(b,{owner:null,last:1,kind:'shot',header:true,x:k.x-5,y:k.y,vx:-500,vy:0});
 // Deliberately force a failed catch, then a rebound into play.
 let n=0;m.random=()=>n++===0?.999:.2;
 assert(m.keeperContact(k.x+12,k.y));assert.equal(b.kind,'rebound');assert(b.vx>0);assert.equal(b.last,0);
 assert.equal(m.stats[0].corners,0);assert.equal(m.stats[1].corners,0);assert.equal(m.restart,null);
});
test('AI corners progress into open play across varied random seeds',()=>{
 for(let seed=1;seed<=30;seed++){
  let x=seed,random=()=>((x=Math.imul(1664525,x)+1013904223|0)>>>0)/4294967296;
  const m=make(0,random);
  m.setPiece(1,PITCH.left+7,PITCH.top+5,'Corner · Test');
  let maxRun=0;
  for(let i=0;i<1300;i++){
   if(m.piece?.p.side===0)m.action('pass');
   m.step(.02);
   maxRun=Math.max(maxRun,m.cornerRun?.count||0);
  }
  assert(m.elapsed>10,'clock resumed after the corner, seed '+seed);
  assert(maxRun<5,'no endless repeated corners, seed '+seed);
 }
});
