import test from 'node:test';
import assert from 'node:assert/strict';
import {clubs} from './league.js';
import {SoccerMatch} from './match.js';
const make=(user=0,multiplayer=false)=>{
 const [home,away]=clubs();
 return new SoccerMatch(home,away,[home,away][user].id,{random:()=>0,multiplayer});
};
function setHeading(m,p,x,y){
 p.x=1300;p.y=680;p.phase=0;p.vx=x*100;p.vy=y*100;p.dribbleX=x;p.dribbleY=y;p.shield=0;
 m.syncBall(p);
}
test('rear tackles never steal from either side, even with a guaranteed random success',()=>{
 for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1],[Math.SQRT1_2,Math.SQRT1_2]]){
  for(const [user,explicit] of [[0,false],[1,true],[0,true]]){
   const m=make(user,true),p=m.ball.owner,o=m.ownPlayers(1)[9];
   setHeading(m,p,x,y);
   for(const behind of [5,15,25,37]){
    o.x=p.x-x*behind;o.y=p.y-y*behind;o.think=o.challenge=0;
    m.withControl(1,()=>m.tackle(o,explicit));
    assert.equal(m.ball.owner,p);
    assert.equal(m.stats[1].tackles,0);
    assert.equal(m.stats[1].fouls,0);
   }
  }
 }
});
test('front and side tackles are legal only within true ball reach; no teleport',()=>{
 for(const [rx,ry,valid] of [[20,0,true],[0,18,true],[0,-15,true],[45,0,false],[0,37,false],[-10,0,false]]){
  const m=make(1),p=m.ball.owner,o=m.current();
  setHeading(m,p,1,0);o.x=p.x+rx;o.y=p.y+ry;o.think=o.challenge=0;
  const before=[o.x,o.y];m.action('pass');
  assert.equal(m.ball.owner,valid?o:p,rx+','+ry);
  assert.deepEqual([o.x,o.y],before);
 }
});
test('AI outfield challenges and buffered human tackles cannot steal from behind',()=>{
 const m=make(),p=m.ball.owner,o=m.ownPlayers(1)[9];
 setHeading(m,p,1,0);
 o.x=p.x-18;o.y=p.y;o.think=o.challenge=0;o.job='press';
 m.ai(o,.02);assert.equal(m.ball.owner,p);
 assert(o.y!==p.y,'AI attempts a flanking approach');
 const n=make(1),carrier=n.ball.owner,def=n.current();
 setHeading(n,carrier,1,0);def.x=carrier.x-18;def.y=carrier.y;n.action('pass');
 assert(n.buffer);assert.equal(n.ball.owner,carrier);
 // A pending input should not bypass the geometry test.
 n.step(.01);assert.equal(n.ball.owner,carrier);
});
test('ball follows vertical motion and retains shielding orientation while standing still',()=>{
 const m=make(),p=m.current();
 m.move(p,0,-100,.02);m.syncBall(p);assert(m.ball.y<p.y);assert.equal(m.ball.x,p.x);
 m.move(p,0,0,.02);m.syncBall(p);
 assert(m.ball.y<p.y);assert.equal(m.ball.x,p.x);
 const o=m.ownPlayers(1)[9];o.x=p.x;o.y=p.y+12;p.shield=0;o.think=0;
 m.tackle(o);assert.equal(m.ball.owner,p);
});
test('directional pass favors the selected movement direction over an open backwards receiver',()=>{
 const m=make(),p=m.current(),others=m.ownPlayers(0).filter(q=>q!==p&&q.slot!=='GK');
 p.x=1300;p.y=680;
 const a=others[0],b=others[1];
 a.x=1300;a.y=480;b.x=1300;b.y=880;
 others.slice(2).forEach((q,i)=>{q.x=1000-i*10;q.y=950});
 m.ownPlayers(1).forEach(q=>{q.x=a.x+30;q.y=a.y+10});
 m.input.add('w');m.action('pass');assert.equal(m.ball.target,a);
});
