import test from 'node:test';
import assert from 'node:assert/strict';
import {newCareer,club,rollover,maxWeeks,lineup,expiringPlayers,contractOffer,upgradeContracts,renewContract,signFreeAgent,auctionStatus,auctionReserved,placeBid,pendingSignings,funding} from './league.js';
import {SoccerMatch,MATCH_PACE} from './match.js';
import {clubs} from './league.js';
import {makeBackup,readBackup} from './backup.js';
const finish=s=>{s.week=maxWeeks(s);s.auctions=[];return rollover(s)};
test('existing saves gain stable contracts without changing squads, funds, or lineup',()=>{
 const s=newCareer('0-24'),c=club(s);c.lineup=lineup(c).map(p=>p.id);
 delete s.contractVersion;delete s.freeAgents;for(const t of s.teams)for(const p of t.squad)delete p.contractEnd;
 const before=JSON.stringify(c);assert(upgradeContracts(s));assert(expiringPlayers(s).length>0);
 assert.equal(JSON.stringify({...c,squad:c.squad.map(({contractEnd,...p})=>p)}),before);
 const after=JSON.stringify(s);assert(!upgradeContracts(s));assert.equal(JSON.stringify(s),after);
});
test('renew with actual bonus and a chosen term, respect committed auction funds and handle duplicate or invalid requests',()=>{
 const s=newCareer('0-24'),c=club(s),p=expiringPlayers(s)[0];
 const offer=contractOffer(p,s.season,3),cash=c.budget;
 assert.equal(offer.end,s.season+3);
 assert(renewContract(s,p.id,3).ok);assert.equal(p.contractEnd,offer.end);assert.equal(c.budget,cash-offer.signingFee);
 assert(!renewContract(s,p.id,3).ok);assert(!renewContract(s,'unknown',2).ok);
 const q=expiringPlayers(s)[0],lot=s.auctions.find(l=>l.tier===c.tier);lot.bids=[];lot.start=10;lot.step=10;
 c.budget=contractOffer(q,s.season,2).signingFee;assert(placeBid(s,lot.id,c.budget).ok);assert(auctionReserved(s)>0);
 assert(!renewContract(s,q.id,2).ok);
});
test('at rollover renewed players stay, other players leave for a populated free-agent market; sign them from any division',()=>{
 const s=newCareer('0-24'),c=club(s),expiring=expiringPlayers(s);
 const retained=expiring[0],leaving=expiring.slice(1),oldEnd=s.season;
 assert(renewContract(s,retained.id,2).ok);const cash=c.budget,grant=funding(s,c).total;
 c.lineup=lineup(c).map(p=>p.id);
 assert(finish(s));assert.equal(s.season,oldEnd+1);assert(c.squad.some(p=>p.id===retained.id));assert.equal(c.budget,cash+grant);
 for(const p of leaving){assert(!c.squad.some(q=>q.id===p.id));assert(!c.lineup.includes(p.id));assert(s.freeAgents.some(e=>e.player.id===p.id&&e.formerClub===c.id&&e.reason==='Contract expired'))}
 const entries=s.freeAgents.filter(e=>e.formerClub!==c.id);
 assert(entries.length>=50);assert(new Set(entries.map(e=>e.formerClub)).size>=20);
 const target=entries.find(e=>club(s,e.formerClub).tier!==c.tier);
 const offer=contractOffer(target.player,s.season,3,true),before=c.budget;
 assert(signFreeAgent(s,target.player.id,3).ok);assert.equal(c.budget,before-offer.signingFee);
 assert.equal(c.squad.find(p=>p.id===target.player.id).contractEnd,s.season+2);
 assert(!s.freeAgents.some(e=>e.player.id===target.player.id));assert(!signFreeAgent(s,target.player.id,3).ok);
 const ids=[...s.teams.flatMap(c=>c.squad.map(p=>p.id)),...s.freeAgents.map(e=>e.player.id)];assert.equal(new Set(ids).size,ids.length);
 const restored=readBackup(makeBackup(s,null,'Medium')).career;assert.deepEqual(restored,JSON.parse(JSON.stringify(s)));
});
test('when an entire squad expires emergency call-ups prevent an invalid lineup without secretly renewing its players',()=>{
 const s=newCareer('2-0'),c=club(s),old=c.squad.map(p=>p.id);c.squad.forEach(p=>p.contractEnd=s.season);
 c.lineup=lineup(c).map(p=>p.id);assert(finish(s));assert.equal(c.squad.length,11);
 assert(c.squad.every(p=>p.id.startsWith('emergency-')&&p.contractEnd===s.season));assert.equal(lineup(c).length,11);
 assert(old.every(id=>s.freeAgents.some(e=>e.player.id===id)));
 assert(s.teams.every(t=>t.squad.length>=11&&lineup(t).length===11));
});
test('free agency rejects duplicate players in backups and respects squad capacity',()=>{
 const s=newCareer('0-24');assert(finish(s));const c=club(s),e=s.freeAgents[0];
 while(c.squad.length<32)c.squad.push({...c.squad[1],id:'test-reserve-'+c.squad.length});
 assert(!signFreeAgent(s,e.player.id,1).ok);
 c.squad.pop();s.freeAgents.push({...e});
 assert.throws(()=>readBackup(makeBackup(s,null,'Medium')));
});
test('sprinting to minute ten still leaves ample stamina; low stamina ratings tire faster and halftime restores energy',()=>{
 const [h,a]=clubs(),m=new SoccerMatch(h,a,h.id),p=m.current();
 p.stamina=p.ovr=72;const ten=m.seconds*10/90*MATCH_PACE;
 m.move(p,100,0,ten,true);assert(p.energy>89&&p.energy<100);
 const run=rating=>{p.stamina=p.ovr=rating;p.energy=100;m.move(p,100,0,120,true);return p.energy};
 const low=run(50),high=run(95);assert(low>38);assert(high-low>30);
 p.energy=48;m.elapsed=m.seconds/2-.01;m.step(.05);assert.equal(m.half,2);assert(p.energy>60);
});
