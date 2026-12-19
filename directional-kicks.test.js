import test from 'node:test';
import assert from 'node:assert/strict';
import {clubs} from './league.js';
import {SoccerMatch,PITCH,PASS_CONE_DEGREES,DOUBLE_TAP_MS} from './match.js';
import {snapshot,applySnapshot,applyInput} from './online.js';
const make=(side=0,half=1,multiplayer=false,random=()=>.5)=>{
 const [h,a]=clubs(),m=new SoccerMatch(h,a,[h,a][side].id,{difficulty:'Medium',multiplayer,random});m.half=half;m.kickoff(side);return m;
};
const park=(m,p,aim={x:1,y:0})=>{
 p.x=PITCH.cx;p.y=PITCH.cy;p.vx=p.vy=0;p.dribbleX=aim.x;p.dribbleY=aim.y;
 for(const q of m.players)if(q!==p){q.x=p.x-aim.x*500;q.y=p.y-aim.y*500;q.vx=q.vy=0}
 m.syncBall(p);
};
const dot=(b,a)=>(b.vx*a.x+b.vy*a.y)/Math.hypot(b.vx,b.vy);
const limit=Math.cos(PASS_CONE_DEGREES*Math.PI/180);
test('automatic pass is strictly limited to ±50° in either direction and either half',()=>{
 for(const side of [0,1])for(const half of [1,2]){
  const m=make(side,half),p=m.ball.owner,d=m.dir(side),aim={x:d,y:0},[inside,outside]=m.ownPlayers(side).filter(q=>q!==p&&q.slot!=='GK');
  park(m,p,aim);m.setStick(d,0);
  const at=(q,degrees,range)=>{q.x=p.x+d*Math.cos(degrees*Math.PI/180)*range;q.y=p.y+Math.sin(degrees*Math.PI/180)*range};
  at(inside,49,300);at(outside,51,120);
  assert.equal(m.choosePass(p,true),inside,'even a closer receiver just outside the cone is ineligible');
  m.action('pass');assert.equal(m.ball.target,inside);assert(dot(m.ball,aim)>=limit-1e-9);
 }
});
test('no valid target keeps possession and never silently chooses behind the carrier',()=>{
 const m=make(),p=m.ball.owner;park(m,p);m.setStick(1,0);
 for(const key of ['pass','smart-pass','through','z']){
  m.action(key);assert.equal(m.ball.owner,p);assert.equal(m.stats[0].passes,0);assert.match(m.event,/No teammate/);
 }
});
test('tap follows movement and a stopped player uses their last vertical facing',()=>{
 const m=make(),p=m.ball.owner,[top,bottom]=m.ownPlayers(0).filter(q=>q!==p&&q.slot!=='GK');
 park(m,p,{x:0,y:-1});top.x=bottom.x=p.x;top.y=p.y-150;bottom.y=p.y+180;
 m.setStick(0,-1);m.moveControlled(p,.04);m.setStick();m.moveControlled(p,.04);
 assert.equal(p.vx,0);assert.equal(p.vy,0);
 assert.equal(m.choosePass(p,true),top);m.action('smart-pass');assert.equal(m.ball.target,top);
 m.give(p);m.setStick(0,1);m.action('smart-pass');assert.equal(m.ball.target,bottom);
});
test('right-thumb swipe overrides left-stick direction without changing movement',()=>{
 const m=make(),p=m.ball.owner,[top,bottom]=m.ownPlayers(0).filter(q=>q!==p&&q.slot!=='GK');
 park(m,p,{x:0,y:1});top.x=bottom.x=p.x;top.y=p.y-160;bottom.y=p.y+160;m.setStick(0,1);
 m.action('smart-pass',{x:0,y:-1});assert.equal(m.ball.target,top);assert.deepEqual(m.movement(),{x:0,y:1});
 // An exact teammate tap is deliberate aim and still works, independent
 // of the joystick, including when the user wants to pass backwards.
 m.give(p);assert(m.tapPlayer(m.players.indexOf(top)));assert.equal(m.ball.target,top);
});
test('through ball leads in the chosen backward direction; pass error cannot leave the cone',()=>{
 const m=make(0,1,false,()=>.9999),p=m.ball.owner,q=m.ownPlayers(0)[5];
 park(m,p,{x:-1,y:0});q.x=p.x-140;q.y=p.y;m.setStick(-1,0);m.action('through');
 assert.equal(m.ball.target,q);assert(m.ball.vx<0);assert(m.ball.roll>190);
 m.give(p);park(m,p);p.ovr=p.pass=35;const angle=49*Math.PI/180;q.x=p.x+Math.cos(angle)*420;q.y=p.y+Math.sin(angle)*420;m.setStick(1,0);
 m.action('pass');assert.equal(m.ball.target,q);assert(dot(m.ball,{x:1,y:0})>=limit-1e-9);
});
test('single Space stores the direction from the first tap rather than the later movement',()=>{
 const m=make(),p=m.ball.owner,[top,bottom]=m.ownPlayers(0).filter(q=>q!==p&&q.slot!=='GK');
 park(m,p,{x:0,y:-1});top.x=bottom.x=p.x;top.y=p.y-160;bottom.y=p.y+160;
 m.setStick(0,-1);m.space(100);m.setStick(0,1);m.flushSpace(100+DOUBLE_TAP_MS);
 assert.equal(m.ball.target,top);
});
test('clearance follows sideways or backward aim exactly; shot aim uses directional goal projection',()=>{
 const m=make(),p=m.ball.owner;
 for(const aim of [{x:0,y:-1},{x:-1,y:0},{x:.6,y:.8}]){
  m.give(p);park(m,p,aim);m.setStick(aim.x,aim.y);m.action('clear');
  assert.equal(m.ball.kind,'clearance');assert(dot(m.ball,aim)>.9999);
 }
 m.give(p);p.x=PITCH.right-220;p.y=PITCH.cy;p.dribbleX=1;p.dribbleY=0;m.syncBall(p);
 m.setStick(1,-.35);m.action('shoot');assert(m.meter.y<PITCH.cy);m.meter=null;
 m.setStick(1,.35);m.action('shoot');assert(m.meter.y>PITCH.cy);
});
test('cross button also respects the aiming cone and never auto-clears in the wrong direction',()=>{
 const m=make(),p=m.ball.owner,q=m.ownPlayers(0)[8];park(m,p);p.x=PITCH.right-290;p.y=PITCH.cy+250;
 for(const r of m.ownPlayers(0).filter(r=>r!==p)){r.x=p.x-300;r.y=p.y}
 q.x=p.x+130;q.y=p.y-280;m.syncBall(p);m.setStick(1,0);
 m.action('loft');assert.equal(m.ball.owner,p);assert.match(m.event,/No teammate/);
 m.action('loft',{x:.4,y:-.9});assert.equal(m.ball.target,q);assert.equal(m.ball.delivery,'Cross');assert(dot(m.ball,{x:.4/Math.hypot(.4,.9),y:-.9/Math.hypot(.4,.9)})>=limit-1e-9);
});
test('online guest receives stopped-facing direction and its directional pass is authoritative',()=>{
 const host=make(0,1,true);host.kickoff(1);const p=host.ball.owner,[top,bottom]=host.ownPlayers(1).filter(q=>q!==p&&q.slot!=='GK');park(host,p,{x:0,y:-1});
 top.x=bottom.x=p.x;top.y=p.y-150;bottom.y=p.y+150;
 const guest=new SoccerMatch(host.clubs[0],host.clubs[1],host.clubs[1].id);
 assert(applySnapshot(guest,JSON.parse(JSON.stringify(snapshot(host)))));assert.deepEqual(guest.kickDirection(guest.ball.owner),{x:0,y:-1});
 applyInput(host,{type:'input',keys:[],stick:{x:0,y:1}},0);
 applyInput(host,{type:'action',key:'smart-pass',aim:{x:0,y:-1}},0);assert.equal(host.ball.target,top);
});
test('throw-in defaults toward a legal outlet but directional aims never silently choose a receiver outside the sector',()=>{
 const m=make();m.setPiece(0,PITCH.cx,PITCH.top+8,'Throw-in · Test');const restart=m.restart;m.restart=null;m.arrange(restart);
 const p=m.ball.owner,q=m.piece.target,aim=m.kickDirection(p);
 assert(q&&m.inPassCone(p,q,aim));m.action('pass');assert.equal(m.ball.target,q);assert(dot(m.ball,aim)>=limit-1e-9);
});
