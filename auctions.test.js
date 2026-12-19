import test from 'node:test';
import assert from 'node:assert/strict';
import {newCareer,club,makeAuctions,auctionStatus,auctionReserved,pendingSignings,placeBid,closeAuctions,advance,rollover,maxWeeks,matchIncome,fixtures,funding,upgradeAuctions,promote,lineup} from './league.js';
const controlled=()=>{
 const s=newCareer('0-24'),user=club(s),rivals=s.teams.filter(c=>c.tier===0&&c!==user);
 const lots=s.auctions.filter(l=>l.tier===0);
 const original=lots[0];
 const lot={...original,start:100,step:10,bids:[]};
 const second={...lots[1],id:'test-second',player:{...lots[1].player,id:'test-second'},start:100,step:10,bids:[]};
 s.auctions=[lot,second];return {s,user,lot,second,rivals};
};
test('weekly auctions have one to three unique generated players per division, stable across reload and budgets',()=>{
 const s=newCareer('0-24');let seen=new Set(),ratings=new Set(),counts=new Set();
 for(let w=0;w<12;w++){
  for(let tier=0;tier<3;tier++){
   const lots=s.auctions.filter(l=>l.tier===tier);assert(lots.length>=1&&lots.length<=3);counts.add(lots.length);
   for(const lot of lots){
    assert(!seen.has(lot.id));seen.add(lot.id);ratings.add(lot.player.ovr);
    assert(lot.start<lot.player.fee);
    assert(lot.bids.every(b=>club(s,b.clubId).tier===tier&&b.clubId!==s.user&&b.max<=club(s,b.clubId).budget));
   }
  }
  assert.deepEqual(makeAuctions(s),s.auctions);
  advance(s,null,()=>.5);
 }
 assert.equal(counts.size,3);assert(ratings.size>15);
});
test('proxy bids rise competitively without charging more than the amount needed to lead',()=>{
 const {s,user,lot,rivals}=controlled(),[a,b]=rivals;
 lot.bids=[{clubId:a.id,max:200},{clubId:b.id,max:190}];
 assert.deepEqual(auctionStatus(lot),{leader:a.id,price:200,next:210,count:2,activity:[{clubId:a.id,amount:200},{clubId:b.id,amount:190}]});
 lot.bids=[{clubId:a.id,max:400}];
 assert.equal(auctionStatus(lot).price,100);
 const low=placeBid(s,lot.id,200);assert(low.ok&&!low.leading);assert.equal(low.price,210);
 const before=user.budget;
 const high=placeBid(s,lot.id,1000);assert(high.ok&&high.leading);assert.equal(high.price,410);
 assert.equal(auctionReserved(s),1000);assert.equal(user.budget,before);
 closeAuctions(s);assert.equal(user.budget,before-410);assert(user.squad.some(p=>p.id===lot.id));
 assert.equal(s.auctionHistory.find(r=>r.player.id===lot.id).winner,user.id);
 assert.equal(auctionReserved(s),0);assert.equal(pendingSignings(s),0);
 const after=user.budget;closeAuctions(s);assert.equal(user.budget,after);
});
test('ties favor existing bid; AI winner gets player and pays exact fee while losing user pays nothing',()=>{
 const {s,user,lot,rivals}=controlled(),a=rivals[0];
 lot.bids=[{clubId:a.id,max:200}];
 const cash=a.budget,userCash=user.budget;
 const bid=placeBid(s,lot.id,200);assert(bid.ok&&!bid.leading);assert.equal(auctionReserved(s),0);
 closeAuctions(s);
 assert.equal(a.budget,cash-200);assert(a.squad.some(p=>p.id===lot.id));assert.equal(user.budget,userCash);
 assert(!user.squad.some(p=>p.id===lot.id));assert.equal(s.auctionHistory.find(r=>r.player.id===lot.id).winner,a.id);
 assert.equal(s.auctionHistory.find(r=>r.player.id===lot.id).userBid,true);
});
test('reserve funds across auctions, reject invalid or foreign bids, and protect squad slots',()=>{
 const {s,user,lot,second}=controlled();user.budget=500;
 assert(!placeBid(s,lot.id,99).ok);assert(!placeBid(s,lot.id,Infinity).ok);assert(!placeBid(s,lot.id,100.1).ok);
 assert(placeBid(s,lot.id,450).ok);assert.equal(auctionReserved(s),450);
 assert(!placeBid(s,second.id,100).ok);
 user.budget=1000;
 const foreign={...second,tier:1,id:'foreign'};s.auctions.push(foreign);
 assert(!placeBid(s,foreign.id,100).ok);
 while(user.squad.length<31)user.squad.push({...user.squad[1],id:'reserve-'+user.squad.length});
 assert.equal(pendingSignings(s),1);assert(!placeBid(s,second.id,100).ok);
 assert(!promote(s,s.youth[0].id));
 closeAuctions(s);assert.equal(user.squad.length,32);assert.equal(user.budget,900);
});
test('all clubs receive fixture income and auction payments in same weekly cycle',()=>{
 const s=newCareer('1-0'),cash=new Map(s.teams.map(c=>[c.id,c.budget])),week=fixtures(s).slice(),expected=new Map(cash);
 const result=newCareer('1-0');result.auctions=[];advance(result,null,()=>.5);
 for(const f of fixtures(result,0)){
  const [h,a]=f.result;
  expected.set(f.home,cash.get(f.home)+matchIncome(club(s,f.home),true,h,a));
  expected.set(f.away,cash.get(f.away)+matchIncome(club(s,f.away),false,a,h));
 }
 advance(s,null,()=>.5);
 for(const r of s.auctionHistory)if(r.winner)expected.set(r.winner,expected.get(r.winner)-r.price);
 for(const c of s.teams)assert.equal(c.budget,expected.get(c.id));
 assert.equal(s.week,1);assert(week.every(f=>f.result));
});
test('legacy save upgrade preserves user funds, lineup and fixture history while adding missed AI receipts only once',()=>{
 const s=newCareer('0-24');s.auctions=[];advance(s,null,()=>.5);
 const user=club(s),original=JSON.stringify(user),cash=new Map(s.teams.map(c=>[c.id,c.budget]));
 delete s.auctionVersion;delete s.auctions;delete s.auctionHistory;s.market=[{id:'old-market'}];
 assert(upgradeAuctions(s));assert.equal(JSON.stringify(club(s)),original);assert(!('market' in s));
 const f=fixtures(s,0).find(f=>f.home!==s.user&&f.away!==s.user),[h,a]=f.result;
 assert.equal(club(s,f.home).budget,cash.get(f.home)+matchIncome(club(s,f.home),true,h,a));
 const after=JSON.stringify(s);assert(!upgradeAuctions(s));assert.equal(JSON.stringify(s),after);
 assert.equal(s.week,1);
});
test('two full seasons grow AI squads and budgets without duplicate players, invalid lineups, or negative cash',()=>{
 const s=newCareer('2-0');const winners=new Set();
 for(let year=0;year<2;year++){
  while(s.week<maxWeeks(s)){
   const lots=s.auctions.filter(l=>l.tier===club(s).tier);
   for(const l of lots){
    const free=club(s).budget-auctionReserved(s);
    const next=auctionStatus(l).next;
    if(free>=next&&club(s).squad.length+pendingSignings(s)<29&&l.player.ovr>club(s).base)placeBid(s,l.id,next);
   }
   advance(s,null,()=>.5);
   for(const r of s.auctionHistory.filter(r=>r.season===s.season&&r.week===s.week-1&&r.winner))winners.add(r.winner);
   const ids=s.teams.flatMap(c=>c.squad.map(p=>p.id));assert.equal(new Set(ids).size,ids.length);
   for(const c of s.teams){assert(c.budget>=0);assert(c.squad.length<=32);assert.equal(new Set(lineup(c).map(p=>p.id)).size,11)}
  }
  const before=s.teams.map(c=>({id:c.id,cash:c.budget,grant:funding(s,c).total}));
  assert(rollover(s));for(const prev of before)assert.equal(club(s,prev.id).budget,prev.cash+prev.grant-club(s,prev.id).lastContractSpend);
  assert(s.auctions.every(l=>l.bids.every(b=>club(s,b.clubId).tier===l.tier)));
 }
 assert(winners.size>=35);
});
