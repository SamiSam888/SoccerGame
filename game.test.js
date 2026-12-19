import test from 'node:test';
import assert from 'node:assert/strict';
import {clubs,newCareer,club,table,lineup,schedule,advance,rollover,maxWeeks,nextFixture,placeBid,auctionStatus,closeAuctions,sell,FORMATIONS} from './league.js';
import {SoccerMatch,PITCH,DOUBLE_TAP_MS} from './match.js';
test('2026 league snapshot and valid squads',()=>{let cs=clubs();assert.deepEqual([0,1,2].map(t=>cs.filter(c=>c.tier===t).length),[30,17,20]);for(let c of cs){for(let f of Object.keys(FORMATIONS)){c.formation=f;let xi=lineup(c);assert.equal(xi.length,11);assert.equal(new Set(xi.map(p=>p.id)).size,11);assert.equal(xi[0].pos,'GK')}}});
test('odd/even schedules are complete home-away round robins',()=>{for(let n of [17,20,30]){let ids=Array.from({length:n},(_,i)=>''+i),rs=schedule(ids),fs=rs.flat();assert.equal(fs.length,n*(n-1));assert.equal(new Set(fs.map(f=>f.home+' '+f.away)).size,fs.length);for(let r of rs)assert.equal(new Set(r.flatMap(f=>[f.home,f.away])).size,r.length*2)}});
test('finish season, preserve division size, apply promotion/relegation',()=>{let s=newCareer('1-0');for(let i=0;i<maxWeeks(s);i++){let f=nextFixture(s);advance(s,f?(f.home===s.user?[8,0]:[0,8]):null,()=>.5)}let c=club(s);assert.equal(c.played,32);assert.equal(c.pts,96);assert.equal(table(s,1)[0].id,c.id);assert.equal(rollover(s),true);assert.equal(c.tier,0);assert.equal(s.season,2027);assert.equal(c.played,0);assert.deepEqual([0,1,2].map(t=>table(s,t).length),[30,17,20]);assert.equal(s.history[0].rank,1)});
test('auction purchase and sale move cash and roster',()=>{let s=newCareer('0-24'),c=club(s),lot=s.auctions.find(l=>l.tier===c.tier),p=lot.player,fund=c.budget;lot.bids=[];assert(placeBid(s,lot.id,lot.start).ok);assert.equal(c.budget,fund);assert.equal(c.squad.length,21);closeAuctions(s);assert.equal(c.budget,fund-lot.start);assert.equal(c.squad.length,22);assert(!placeBid(s,lot.id,lot.start).ok);assert(sell(s,p.id));assert.equal(c.squad.length,21);assert.equal(c.budget,fund-lot.start+Math.round(p.fee*.65))});
test('live player control, pass, scoring, halftime and fulltime',()=>{let s=newCareer('0-24'),f=nextFixture(s),m=new SoccerMatch(club(s,f.home),club(s,f.away),f.home,{seconds:4,random:()=>.4});assert.equal(m.players.length,22);let p=m.current(),x=p.x;m.input.add('d');for(let i=0;i<5;i++)m.step(.02);assert(p.x>x);m.input.clear();const outlet=m.ownPlayers(0).find(q=>q.slot==='CM');m.action('x',{x:outlet.x-p.x,y:outlet.y-p.y});assert.equal(m.ball.owner,null);assert.equal(m.stats[0].passes,1);m.ball.x=PITCH.right-1;m.ball.y=PITCH.cy;m.ball.vx=600;m.ball.vy=0;m.ball.lock=1;m.step(.02);assert.equal(m.score[0],1);for(let i=0;i<800;i++){m.step(.02);if(m.paused)m.resume()}assert(m.ended);assert.equal(m.minute,90)});
test('defensive tackle grants possession; goalkeeper and AI remain finite',()=>{let c=clubs(),m=new SoccerMatch(c[0],c[1],c[1].id,{seconds:6,random:()=>.1});let op=m.ball.owner,p=m.current();p.x=op.x+20;p.y=op.y;op.shield=0;p.think=0;m.action('x');assert.equal(m.ball.owner,p);assert.equal(m.stats[p.side].tackles,1);for(let i=0;i<500;i++){m.step(.02);if(m.paused)m.resume();assert(m.players.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))}assert(m.ended)});

test('space single tap passes, double tap shoots, and does not pass first',()=>{
 const c=clubs();let m=new SoccerMatch(c[0],c[1],c[0].id,{random:()=>.5});
 m.space(100);assert.equal(m.stats[0].passes,0);m.flushSpace(100+DOUBLE_TAP_MS);assert.equal(m.stats[0].passes,1);
 m.kickoff(0);m.space(1000);m.space(1100);m.flushSpace(1500);assert(m.meter);assert.equal(m.stats[0].shots,0);assert.equal(m.stats[0].passes,1);m.meter.progress=m.meter.center;m.space(1550);assert.equal(m.stats[0].shots,1);assert.equal(m.ball.kind,'shot');
});
test('tap teammate selects exact pass recipient with reception assist; tap goal aims a shot',()=>{
 const c=clubs(),m=new SoccerMatch(c[0],c[1],c[0].id,{random:()=>.5});
 let q=m.ownPlayers(0)[5],passer=m.current();assert(m.pointerAction(q,q));assert.equal(m.ball.target,q);assert.equal(m.current(),passer);assert.equal(m.stats[0].passes,1);m.give(q);assert.equal(m.current(),q);
 m.kickoff(0);let spot={x:PITCH.right,y:PITCH.cy-PITCH.goal+12};assert(m.pointerAction(spot,spot));assert(m.meter);m.meter.progress=m.meter.center;m.finishShot();assert.equal(m.ball.kind,'shot');assert(m.ball.vy<0);
 m.kickoff(0);let p=m.current(),end={x:p.x+120,y:p.y+20};assert(m.pointerAction({x:p.x,y:p.y},end));assert(m.meter);m.meter.progress=m.meter.center;m.finishShot();assert.equal(m.ball.kind,'shot');
});
test('camera scrolls across larger pitch and always clamps to world',()=>{
 const c=clubs(),m=new SoccerMatch(c[0],c[1],c[0].id);assert(PITCH.right-PITCH.left>=1900);assert(PITCH.bottom-PITCH.top>=900);m.setViewport(730,690);let p=m.current(),before=m.camera.x;
 p.x=PITCH.right-6;p.y=PITCH.bottom-6;m.ball.x=p.x;m.ball.y=p.y;for(let i=0;i<120;i++)m.updateCamera(.03);
 assert(m.camera.x>before);assert(m.camera.x<=PITCH.width-m.camera.w);assert(m.camera.y<=PITCH.height-m.camera.h);
 p.x=PITCH.left+6;p.y=PITCH.top+6;m.ball.x=p.x;m.ball.y=p.y;for(let i=0;i<120;i++)m.updateCamera(.03);assert(m.camera.x>=0);assert(m.camera.x<before);
});
test('possession protection and equal-speed movement for equal player attributes',()=>{
 const c=clubs(),m=new SoccerMatch(c[0],c[1],c[0].id,{random:()=>.1});
 const p=m.current(),o=m.nearest(1,p);o.x=p.x+5;o.y=p.y;o.think=0;const shield=p.shield;assert(shield>=1.25);m.tackle(o);assert.equal(m.ball.owner,p);
 p.pace=o.pace=75;p.ovr=o.ovr=75;p.slot=o.slot='CM';p.energy=o.energy=100;m.ball.owner=null;o.x=400;p.x=400;p.y=100;o.y=150;m.move(p,100,0,.05);m.move(o,100,0,.05);assert(Math.abs(p.x-o.x)<1e-9);
});

