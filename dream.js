import {makePlayer, FORMATIONS, lineup, role, TACTICS} from './league.js?v=12';
const KEY='touchline-dream-v1';
const POS=['GK','LB','CB','CB','RB','CM','DM','CM','LW','ST','RW','GK','CB','CM','ST','LM','RM','AM','LB','RB'];
const ALL_POS=[...new Set(POS)];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
export const xpNeeded=p=>90+(p.ovr-48)*5;
function recruit(pos,base,random=Math.random){
 const p=makePlayer('dream-'+id(),pos,base,random);
 return {...p,number:1+Math.floor(random()*98),xp:0,potential:Math.min(94,p.ovr+5+Math.floor(random()*11)),appearances:0};
}
export function newDream(random=Math.random){
 const squad=POS.map((pos,i)=>({...recruit(pos,56,random),number:i+1}));
 return {version:1,club:{id:'dream',name:'Dream Squad',short:'DS',color:'#89d870',formation:'4-3-3',tactic:'Balanced',lineup:[],squad},matches:0,w:0,d:0,l:0,coins:0,scouts:0,history:[],offers:null};
}
export function loadDream(){
 try{const s=JSON.parse(localStorage.getItem(KEY));if(s?.version===1&&s.club?.squad?.length>=11&&FORMATIONS[s.club.formation])return s;}catch{}
 return newDream();
}
export function saveDream(s){try{localStorage.setItem(KEY,JSON.stringify(s));return true}catch{return false}}
export function opponent(s,random=Math.random){
 const base=clamp(54+Math.floor(s.w/2)*2,54,87);
 const names=['River City Rovers','Northstar Athletic','Union Harbor','Summit FC','Pioneer Sporting','Ironwood United'];
 const n=Math.floor(random()*names.length),name=names[n];
 return {id:'challenge',name,short:name.split(' ').map(s=>s[0]).join('').slice(0,3),color:'#d76d86',formation:'4-3-3',tactic:Object.keys(TACTICS)[(n+1)%Object.keys(TACTICS).length],lineup:[],squad:POS.map((pos,i)=>({...makePlayer('opp-'+i,pos,base,random),number:i+1}))};
}
export function reward(s,score,used,online=false){
 const [gf,ga]=score,win=gf>ga,draw=gf===ga;
 const xp=win?55:draw?38:25,coins=win?140:draw?80:45;
 s.matches++;s[win?'w':draw?'d':'l']++;
 s.coins+=coins;s.scouts+=win?3:draw?2:1;
 const upgraded=[];
 for(const p of s.club.squad){
  if(!used.includes(p.id))continue;
  p.appearances++;p.xp+=xp;
  while(p.xp>=xpNeeded(p)&&p.ovr<p.potential){
   p.xp-=xpNeeded(p);p.ovr++;for(const k of ['pace','pass','shot','def','stamina'])p[k]=Math.min(99,p[k]+1);
   if(!upgraded.includes(p.name))upgraded.push(p.name);
  }
  if(p.ovr>=p.potential)p.xp=0;
 }
 const h={gf,ga,coins,xp,scouts:win?3:draw?2:1,upgraded,online};
 s.history.unshift(h);s.history=s.history.slice(0,20);return h;
}
export function scout(s,random=Math.random){
 if(s.offers||s.scouts<3||s.club.squad.length>=60)return false;
 s.scouts-=3;
 const base=Math.min(86,60+Math.floor(s.w/3)*2+Math.floor(random()*6));
 const needed=ALL_POS.filter(pos=>s.club.squad.filter(p=>role(p.pos)===role(pos)).length<6);
 s.offers=Array.from({length:3},(_,i)=>recruit((i===0&&needed.length?needed:ALL_POS)[Math.floor(random()*(i===0&&needed.length?needed.length:ALL_POS.length))],base+(i===2&&random()<.20?8:0),random));
 return true;
}
export function claim(s,id){const p=s.offers?.find(p=>p.id===id);if(!p||s.club.squad.length>=60)return false;s.club.squad.push(p);s.offers=null;return true;}
export function train(s,id){const p=s.club.squad.find(p=>p.id===id);if(!p||p.ovr>=p.potential||s.coins<120)return false;s.coins-=120;p.ovr++;for(const k of ['pace','pass','shot','def','stamina'])p[k]=Math.min(99,p[k]+1);return true;}
export function release(s,id){
 const p=s.club.squad.find(p=>p.id===id);
 if(!p||s.club.squad.length<=16||s.club.squad.filter(q=>role(q.pos)===role(p.pos)).length<=({GK:2,DEF:4,MID:5,FWD:3}[role(p.pos)]))return false;
 s.club.squad=s.club.squad.filter(q=>q.id!==id);s.club.lineup=s.club.lineup.map(v=>v===id?null:v);return true;
}
export const usedPlayers=(m,side)=>[...new Set([...m.ownPlayers(side).map(p=>p.id),...m.appeared?.[side]||[]])];
