import test from 'node:test';
import assert from 'node:assert/strict';
import {newDream,reward,scout,claim,train,usedPlayers,xpNeeded,release} from './dream.js';
import {SoccerMatch} from './match.js';
import {lineup,clubs} from './league.js';
import {safeTeam,snapshot,applySnapshot,applyInput,cleanCode,roomCode} from './online.js';

test('Dream squad has complete XI and independent progression',()=>{
 const s=newDream(),other=newDream();assert.equal(lineup(s.club).length,11);assert.equal(new Set(lineup(s.club).map(p=>p.id)).size,11);
 const p=s.club.squad[0],base=p.ovr; p.xp=xpNeeded(p)-1;
 const r=reward(s,[2,1],[p.id]);assert.equal(r.coins,140);assert.equal(s.w,1);assert.equal(s.scouts,3);assert.equal(p.ovr,base+1);assert.equal(p.appearances,1);assert.equal(other.matches,0);
 assert(scout(s));assert.equal(s.scouts,0);assert.equal(s.offers.length,3);assert(!scout(s));const recruit=s.offers[0];assert(claim(s,recruit.id));assert(!claim(s,recruit.id));assert.equal(s.club.squad.length,21);
 assert(train(s,recruit.id));assert.equal(s.coins,20);assert(!train(s,recruit.id));
});
test('room team data and input validated',()=>{
 const c=clubs()[0];assert.equal(safeTeam(c,'home').id,'home');assert.throws(()=>safeTeam({...c,squad:[]},'x'));assert.equal(cleanCode(' abcd-2345 '),'ABCD2345');assert.equal(roomCode().length,8);
});
test('host and guest control different players and share match state',()=>{
 let h=safeTeam(clubs()[0],'home'),a=safeTeam(clubs()[1],'away');
 let m=new SoccerMatch(h,a,'home',{multiplayer:true,seconds:3}),g=new SoccerMatch(h,a,'away');
 let home=m.ball.owner,hx=home.x;m.input.add('arrowright');m.step(.05);assert(home.x>hx);m.input.clear();
 m.kickoff(1);let away=m.ball.owner,ax=away.x;
 applyInput(m,{type:'input',keys:['arrowleft','invalid']},0);m.step(.05);assert(away.x<ax);assert.equal(m.user,0);assert(!m.input.has('arrowleft'));
 const outlet=m.ownPlayers(1).find(q=>q.slot==='CM');applyInput(m,{type:'action',key:'pass',aim:{x:outlet.x-away.x,y:outlet.y-away.y}},0);assert.equal(m.stats[1].passes,1);
 assert(applySnapshot(g,JSON.parse(JSON.stringify(snapshot(m)))));assert.deepEqual(g.score,m.score);assert.equal(g.current().side,1);assert.equal(g.ball.x,m.ball.x);
 for(let i=0;i<200&&!m.ended;i++){if(m.paused)m.resume();m.step(.05)}
 assert(m.ended);assert.equal(usedPlayers(m,0).length,11);assert(applySnapshot(g,JSON.parse(JSON.stringify(snapshot(m)))));assert(g.ended);
});
test('guest timed shot works and is replicated only to guest',()=>{
 const c=clubs(),m=new SoccerMatch(c[0],c[1],c[0].id,{multiplayer:true});
 m.kickoff(1);applyInput(m,{type:'action',key:'shoot'},0);assert.equal(m.meter.player.side,1);
 assert(snapshot(m).meter);m.meter.progress=m.meter.center;applyInput(m,{type:'action',key:'shoot'},0);assert.equal(m.stats[1].shots,1);assert.equal(m.meter,null);
});
