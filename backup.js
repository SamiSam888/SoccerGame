import {FORMATIONS,TACTICS,clubs,canPlay} from './league.js?v=13';
import {validDifficulty} from './difficulty.js?v=3';
export const MAX_BACKUP_BYTES=4_500_000;
const integer=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const str=(s,max=160)=>typeof s==='string'&&s.length>0&&s.length<=max;
const id=s=>str(s,100)&&/^[a-zA-Z0-9_-]+$/.test(s);
const color=s=>typeof s==='string'&&/^#[a-fA-F0-9]{6}$/.test(s);
const positions=new Set(['GK','LB','CB','RB','LM','RM','CM','DM','AM','LW','RW','ST']);
const arr=(a,max)=>Array.isArray(a)&&a.length<=max;
const player=p=>p&&id(p.id)&&str(p.name)&&positions.has(p.pos)&&integer(p.age,15,120)&&integer(p.number,1,9999)&&
 ['ovr','pace','pass','shot','def','stamina'].every(k=>integer(p[k],1,100))&&
 ['fee','wage','potential','xp','appearances','entry'].every(k=>p[k]===undefined||integer(p[k]))&&(p.contractEnd===undefined||integer(p.contractEnd,2026,10005));
const team=(c,max)=>c&&id(c.id)&&str(c.name)&&str(c.short,12)&&color(c.color)&&Object.hasOwn(FORMATIONS,c.formation)&&
 Object.hasOwn(TACTICS,c.tactic)&&arr(c.squad,max)&&c.squad.every(player)&&new Set(c.squad.map(p=>p.id)).size===c.squad.length&&
 c.squad.some(p=>p.pos==='GK')&&c.squad.filter(p=>p.pos!=='GK').length>=10&&
 arr(c.lineup,11)&&c.lineup.every((v,i)=>v===null||id(v)&&c.squad.some(p=>p.id===v&&canPlay(p,FORMATIONS[c.formation][i])));
function career(s){
 const known=new Set(clubs().map(c=>c.id));
 if(!s||s.version!==1||!integer(s.season,2026,9999)||!integer(s.week,0,1000)||!known.has(s.user)||!arr(s.teams,67)||s.teams.length!==67||
 !s.teams.every(c=>team(c,32)&&known.has(c.id)&&integer(c.tier,0,2)&&['base','budget','played','w','d','l','gf','ga','pts'].every(k=>integer(c[k])))||
 new Set(s.teams.map(c=>c.id)).size!==67)return false;
 if(!Array.isArray(s.calendar)||s.calendar.length!==3||s.calendar.some(t=>!arr(t,1000)||t.some(round=>!arr(round,67)||round.some(f=>!f||!known.has(f.home)||!known.has(f.away)||f.home===f.away||f.result!==null&&(!Array.isArray(f.result)||f.result.length!==2||!f.result.every(n=>integer(n,0,999))))))||s.week>Math.max(...s.calendar.map(t=>t.length)))return false;
 if(!arr(s.news,30000)||!s.news.every(v=>typeof v==='string'&&v.length<=1000)||!arr(s.history,500)||!s.history.every(h=>h&&integer(h.year)&&integer(h.tier,0,2)&&integer(h.rank,1,67)&&integer(h.pts)&&str(h.club)&&str(h.champion)))return false;
 if(s.youth!==undefined&&(!arr(s.youth,12)||!s.youth.every(player)))return false;
 if(s.contractVersion!==undefined){
  if(s.contractVersion!==1||!arr(s.freeAgents,750)||!s.freeAgents.every(e=>e&&player(e.player)&&known.has(e.formerClub)&&integer(e.releasedSeason,2026,s.season)&&['Contract expired','Released by club'].includes(e.reason)))return false;
  if(!s.teams.every(c=>c.squad.every(p=>integer(p.contractEnd,s.season,s.season+5))&&(c.lastContractSpend===undefined||integer(c.lastContractSpend))))return false;
  const ids=[...s.teams.flatMap(c=>c.squad.map(p=>p.id)),...s.freeAgents.map(e=>e.player.id)];
  if(new Set(ids).size!==ids.length)return false;
 }
 if(s.lastGrant!==undefined&&(!s.lastGrant||!['base','growth','bonus','total'].every(k=>integer(s.lastGrant[k]))))return false;
 if(s.auctionVersion===1){
  if(!arr(s.auctions,9)||!s.auctions.every(l=>l&&id(l.id)&&player(l.player)&&l.id===l.player.id&&integer(l.tier,0,2)&&integer(l.start,1)&&integer(l.step,1)&&arr(l.bids,67)&&l.bids.every(b=>b&&known.has(b.clubId)&&integer(b.max,l.start)))||
   !arr(s.auctionHistory,360)||!s.auctionHistory.every(r=>r&&player(r.player)&&integer(r.season)&&integer(r.week)&&integer(r.tier,0,2)&&(r.winner===null||known.has(r.winner))&&integer(r.price)&&typeof r.userBid==='boolean'))return false;
 }else if(!arr(s.market,100)||!s.market.every(player))return false;
 return true;
}
function dream(s){
 return !!s&&s.version===1&&team(s.club,60)&&s.club.id==='dream'&&['matches','w','d','l','coins','scouts'].every(k=>integer(s[k]))&&
 s.club.squad.every(p=>integer(p.xp)&&integer(p.appearances)&&integer(p.potential,1,100))&&
 (s.offers===null||arr(s.offers,3)&&s.offers.every(player))&&arr(s.history,20)&&s.history.every(h=>h&&['gf','ga','coins','xp','scouts'].every(k=>integer(h[k]))&&arr(h.upgraded,60)&&h.upgraded.every(n=>str(n))&&typeof h.online==='boolean');
}
export function makeBackup(careerSave,dreamSave,difficulty){
 return JSON.stringify({format:'touchline-save',version:1,career:careerSave||null,dream:dreamSave||null,difficulty});
}
export function readBackup(text){
 if(typeof text!=='string'||text.length>MAX_BACKUP_BYTES)throw Error('Backup is too large.');
 const data=JSON.parse(text,(key,value)=>{
  if(['__proto__','prototype','constructor'].includes(key))throw Error('Invalid save format.');
  return value;
 });
 if(data?.format!=='touchline-save'||data.version!==1||(!data.career&&!data.dream)||
  (data.career!==null&&!career(data.career))||(data.dream!==null&&!dream(data.dream))||!validDifficulty(data.difficulty))throw Error('Not a valid Touchline save backup.');
 return data;
}
export function writeBackup(storage,data){
 const items=[...(data.career?[['touchline-career-v1',JSON.stringify(data.career)]]:[]),...(data.dream?[['touchline-dream-v1',JSON.stringify(data.dream)]]:[]),['touchline-difficulty-v1',data.difficulty]];
 const old=items.map(([k])=>[k,storage.getItem(k)]);
 try{for(const [k,v] of items)storage.setItem(k,v)}
 catch(e){for(const [k,v] of old){try{v===null?storage.removeItem(k):storage.setItem(k,v)}catch{}}throw e}
}
