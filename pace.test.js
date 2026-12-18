import test from 'node:test';
import assert from 'node:assert/strict';
import {clubs} from './league.js';
import {SoccerMatch,MATCH_PACE,SHOT_TIMING_SECONDS,PITCH} from './match.js';
import {snapshot,applySnapshot,applyInput} from './online.js';
const match=(multiplayer=false)=>{const [h,a]=clubs();return new SoccerMatch(h,a,h.id,{multiplayer,random:()=>.5})};
test('player and ball simulation uses the new faster pace without extending the match clock',()=>{
 const m=match(),p=m.current(),x=p.x;
 m.setStick(1,0);m.step(.05);
 const speed=p.vx;
 assert(Math.abs((p.x-x)/speed-.05*MATCH_PACE)<1e-8);
 assert.equal(m.elapsed,.05);
 assert.equal(MATCH_PACE,.84);
 m.clearInput();m.action('shoot');m.step(.05);
 assert(Math.abs(m.meter.progress-.05/SHOT_TIMING_SECONDS)<1e-8);
});
test('selection remains until actual pass reception or manual switch',()=>{
 const m=match(),p=m.current(),q=m.ownPlayers(0)[5];
 m.pass(p,true,false,q);assert.equal(m.ball.target,q);assert.equal(m.current(),p);
 for(let i=0;i<100;i++){m.updateActive();assert.equal(m.current(),p)}
 m.give(q);assert.equal(m.current(),q);
 const enemy=m.nearest(1,q);m.give(enemy);
 assert.equal(m.current(),q,'enemy possession must not change defender');
 enemy.x=PITCH.left+40;enemy.y=PITCH.top+40;m.ball.x=enemy.x;m.ball.y=enemy.y;
 for(let i=0;i<20;i++)m.step(.05);
 assert.equal(m.current(),q,'nearest-player changes must not switch selected defender');
 const teammate=m.ownPlayers(0).find(p=>p!==q&&p.slot!=='GK');
 assert.equal(m.pointerAction(teammate,teammate),false);
 m.action('q');const switched=m.current();assert.notEqual(switched,q);
 for(let i=0;i<10;i++)m.updateActive();assert.equal(m.current(),switched);
 m.give(q);assert.equal(m.current(),q,'a new possession switches immediately');
});
test('a real completed pass changes selection only when ball contacts the receiver',()=>{
 const m=match(),p=m.current(),q=m.ownPlayers(0)[5];
 p.x=1000;p.y=700;q.x=1240;q.y=700;
 m.players.filter(r=>r!==p&&r!==q).forEach((r,i)=>{r.x=100+(i%10)*170;r.y=i<10?160:1150});
 m.ball.x=p.x;m.ball.y=p.y;
 m.pass(p,true,false,q);
 assert.equal(m.current(),p);assert.equal(m.ball.owner,null);
 let ticks=0;
 while(!m.ball.owner&&ticks++<150){assert.equal(m.current(),p);m.step(.02)}
 assert.equal(m.ball.owner,q);assert.equal(m.current(),q);
});
test('manual switching persists even with own possession, and idle joystick stops player',()=>{
 const m=match(),carrier=m.current();m.action('q');const p=m.current();
 assert.notEqual(p,carrier);assert.equal(m.ball.owner,carrier);
 m.updateActive();assert.equal(m.current(),p);
 m.action('q');assert.equal(m.current(),carrier);
 const op=m.nearest(1,carrier);m.give(op);
 const x=carrier.x,y=carrier.y;m.clearInput();m.moveControlled(carrier,.05);
 assert.equal(carrier.x,x);assert.equal(carrier.y,y);
});
test('camera has a comfort zone, then smoothly pans even on kickoff',()=>{
 const m=match();m.setViewport(730,690);const p=m.current(),start=m.camera.x;
 p.x+=18;m.ball.x=p.x;m.updateCamera(.03);assert.equal(m.camera.x,start);
 p.x=PITCH.right-12;m.ball.x=p.x;m.updateCamera(.016);
 assert(m.camera.x>start);assert(m.camera.x-start<m.camera.w*.04);
 const before=m.camera.x;
 m.kickoff(1);assert.equal(m.camera.ready,true);assert.equal(m.camera.x,before);
 m.updateCamera(.016);assert(Math.abs(m.camera.x-before)<m.camera.w*.04);
 for(let i=0;i<180;i++)m.updateCamera(.03);assert(m.camera.x>=0&&m.camera.x<=PITCH.width-m.camera.w);
});
test('guest selection is independent, retained during passes and sent in snapshots',()=>{
 const m=match(true),h=m.clubs[0],a=m.clubs[1],guest=new SoccerMatch(h,a,a.id);
 m.kickoff(1);const carrier=m.ball.owner,q=m.ownPlayers(1)[5];
 applyInput(m,{type:'action',key:'q'},0);const selected=m.withControl(1,()=>m.current());assert.notEqual(selected,carrier);
 assert(applySnapshot(guest,JSON.parse(JSON.stringify(snapshot(m)))));assert.equal(guest.current().id,selected.id);
 m.withControl(1,()=>m.pass(carrier,true,false,q));
 assert.equal(m.withControl(1,()=>m.current()),selected);
 m.give(q);assert.equal(m.withControl(1,()=>m.current()),q);
 assert(applySnapshot(guest,JSON.parse(JSON.stringify(snapshot(m)))));assert.equal(guest.current().id,q.id);
});
