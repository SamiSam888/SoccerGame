/* Fictional career rules, 2026 real-world club-name snapshot. All players and ratings are generated. */
export const TIERS=['MLS','USL League One','USL League Two'];
const sets=[
`Atlanta United|ATL|#a42638
Charlotte FC|CLT|#36a9e1
Chicago Fire FC|CHI|#df3f50
FC Cincinnati|CIN|#fc792f
Columbus Crew|CLB|#eed13b
D.C. United|DC|#35383c
Inter Miami CF|MIA|#f79fc7
CF Montréal|MTL|#496bd4
Nashville SC|NSH|#e7d644
New England Revolution|NE|#303e79
New York City FC|NYC|#70b6e9
Orlando City SC|ORL|#7950b4
Philadelphia Union|PHI|#c8ac66
Red Bull New York|RBNY|#d62b4d
Toronto FC|TOR|#c63443
Austin FC|ATX|#51bb68
Colorado Rapids|COL|#914958
FC Dallas|DAL|#d3474e
Houston Dynamo FC|HOU|#fa7a34
Los Angeles FC|LAFC|#d9b867
LA Galaxy|LAG|#eae5ce
Minnesota United FC|MIN|#86c4de
Portland Timbers|POR|#41956b
Real Salt Lake|RSL|#be3748
St. Louis CITY SC|STL|#ef376e
San Diego FC|SD|#a8bdca
San Jose Earthquakes|SJ|#527ad4
Seattle Sounders FC|SEA|#70b947
Sporting Kansas City|SKC|#9dc0df
Vancouver Whitecaps FC|VAN|#e3edf8`,
`Athletic Club Boise|BOI|#775bbd
AV ALTA FC|AV|#eea044
Charlotte Independence|CIN|#4894b9
Chattanooga Red Wolves SC|CRW|#d34b44
Corpus Christi FC|CC|#55b1d5
Fort Wayne FC|FW|#4072ba
Forward Madison FC|MAD|#f29fc1
Greenville Triumph SC|GVL|#60a34b
FC Naples|NAP|#71c5db
New York Cosmos|COS|#2cab79
One Knoxville SC|KNX|#5496d3
Portland Hearts of Pine|HOP|#438864
Richmond Kickers|RIC|#e65b52
Sarasota Paradise|SAR|#f9b773
Spokane Velocity FC|SPO|#77c6cb
Union Omaha|OMA|#b4d751
Westchester SC|WSC|#78a1db`,
`Vermont Green FC|VT|#68b988
Ballard FC|BAL|#f6b090
Flint City Bucks|FLI|#508ad2
Des Moines Menace|DSM|#d94b49
FC Ambush|AMB|#e15994
AFC Ann Arbor|AA|#61a2d2
Kalamazoo FC|KZO|#68c3e0
Lansing City Football|LAN|#79c48e
Midwest United FC|MID|#3177ab
Oakland County FC|OAK|#7d63c7
Chicago Dutch Lions FC|CDL|#f7a34b
Minneapolis City SC|MPL|#c7cbd1
River Light FC|RIV|#45c9bb
Rochester FC|ROC|#e1b553
Rockford Raptors FC|RRF|#df6548
FC Buffalo|BUF|#e5c65a
Steel City FC|STE|#daba4b
Toledo Villa FC|TOL|#79b5db
Dayton Dutch Lions FC|DAY|#ec9248
San Francisco City FC|SFC|#d6b45b`
];
const rng=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const first=['Alex','Mateo','Lucas','Noah','Elias','Gabriel','Liam','Diego','Julian','Max','Owen','Kai','Samir','Andre','Nicolas','Leo','Emil','Isaac','Rafael','Daniel','Jonas','Felix','Tariq','Oscar','Hugo','Amir','Marcus','Ben','Theo','Javier'];
const last=['Reyes','Morgan','Silva','Hansen','Miller','Costa','Okafor','Diaz','Park','Novak','Carter','Rossi','Haddad','Keller','Santos','Brooks','Bennett','Flores','Sato','Cole','Fischer','Mendez','Reed','Vega','Martin','Nielsen','Lind','Rivera','Wright','Baker'];
export const FORMATIONS={
 '4-3-3':['GK','LB','CB','CB','RB','CM','DM','CM','LW','ST','RW'],
 '4-4-2':['GK','LB','CB','CB','RB','LM','CM','CM','RM','ST','ST'],
 '3-5-2':['GK','CB','CB','CB','LM','CM','DM','CM','RM','ST','ST'],
 '4-2-3-1':['GK','LB','CB','CB','RB','DM','DM','LW','AM','RW','ST']
};
export const role=p=>p==='GK'?'GK':/^[LR]B$|^CB$/.test(p)?'DEF':/^[LR]W$|^ST$/.test(p)?'FWD':'MID';
// Fictional tactical identities, stable for a club across seasons and saves.
export const TACTICS=Object.freeze({
 'Balanced':{description:'Flexible shape, support runners and measured pressing',width:1,depth:0,press:1,forwardBias:.67,passRange:270,dribble:1},
 'Possession':{description:'Short passing triangles, recycle the ball rather than force attacks',width:.93,depth:-35,press:1,forwardBias:.26,passRange:155,dribble:.63},
 'High press':{description:'Higher defensive line and two pressers in the opposing half',width:1,depth:70,press:2,forwardBias:.78,passRange:260,dribble:1},
 'Defensive':{description:'Compact low block, cautious fullbacks and deeper outlets',width:.8,depth:-150,press:1,forwardBias:.53,passRange:230,dribble:.85},
 'Wing play':{description:'Stay wide, overlap fullbacks, and cut the ball back from the flanks',width:1.48,depth:20,press:1,forwardBias:.62,passRange:295,dribble:1},
 'Central attack':{description:'Narrow combinations and direct runs through the middle',width:.65,depth:35,press:1,forwardBias:.89,passRange:225,dribble:1.12},
 'Counterattack':{description:'Sit deep, then break quickly with longer forward passes',width:1.12,depth:-100,press:1,forwardBias:1.02,passRange:345,dribble:1.18}
});
export const tacticProfile=name=>TACTICS[name]||TACTICS.Balanced;
export function clubTactic(id){
 const [tier,index]=String(id).split('-').map(Number);
 return Object.keys(TACTICS)[((index*3+tier*2)%7+7)%7]||'Balanced';
}
export function upgradeTactics(state){
 if(!state||state.tacticalVersion===1)return false;
 for(const c of state.teams)if(c.id!==state.user)c.tactic=clubTactic(c.id);else if(!Object.hasOwn(TACTICS,c.tactic))c.tactic='Balanced';
 state.tacticalVersion=1;return true;
}
export const canPlay=(p,slot)=>!!p&&(p.pos==='GK')===(slot==='GK');
export const positionFit=(p,slot)=>!canPlay(p,slot)?-1:p.pos===slot?2:role(p.pos)===role(slot)?1:0;
export const fitLabel=(p,slot)=>['Out of position','Related position','Natural position'][positionFit(p,slot)]||'Incompatible';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
// Fees in thousands of dollars. Interpolate between rating milestones.
const prices=[[43,85],[55,520],[60,850],[65,1400],[70,2500],[75,5500],[79,12000],[80,18000],[85,45000],[90,100000],[95,180000]];
export function transferFee(ovr){
 for(let i=1;i<prices.length;i++){
  const [lo,a]=prices[i-1],[hi,b]=prices[i];
  if(ovr<=hi)return Math.round(a+(b-a)*Math.max(0,ovr-lo)/(hi-lo));
 }
 return prices.at(-1)[1];
}
export function reprice(s){
 for(const list of [s.market,s.youth||[],...s.teams.map(c=>c.squad)])
  for(const p of list)p.fee=transferFee(p.ovr);
}
export function makePlayer(id,pos,base,random){
 let o=clamp(Math.floor(base+random()*15-7),43,91);
 let mod=()=>clamp(Math.round(o+random()*14-7),35,96);
 // Keep seeded names and shirt numbers stable after removing the random fee roll.
 const shirtNumber=()=>{random();return 1+Math.floor(random()*95)};
 return {id,name:first[Math.floor(random()*first.length)]+' '+last[Math.floor(random()*last.length)],pos,age:18+Math.floor(random()*16),ovr:o,pace:mod(),pass:mod(),shot:mod(),def:mod(),stamina:mod(),fee:transferFee(o),wage:Math.round((o-35)*.44),number:shirtNumber()};
}
export function clubs(){
 const random=rng(203126);
 return sets.flatMap((rows,tier)=>rows.split('\n').map((row,i)=>{
 let [name,short,color]=row.split('|'),id=tier+'-'+i,base=77-tier*9+Math.floor(random()*9)-4;
 let squad=[...FORMATIONS['4-3-3'],'GK','CB','LB','RB','CM','DM','AM','LW','RW','ST'].map((p,j)=>makePlayer(id+'p'+j,p,base,random));
 squad.forEach((p,j)=>p.number=j+1);
 return {id,name,short,color,tier,base,squad,budget:[14500,6500,2500][tier],formation:'4-3-3',tactic:clubTactic(id),lineup:[],played:0,w:0,d:0,l:0,gf:0,ga:0,pts:0};
 }));
}
export function teamPower(c){return lineup(c).reduce((s,p)=>s+p.ovr,0)/11}
export function lineup(c){
 const positions=FORMATIONS[c.formation],selected=new Set(),chosen=Array(11).fill(null);
 // Reserve all explicit choices first, so auto-fill never steals a player
 // from a later slot in a partially edited lineup.
 positions.forEach((pos,i)=>{
  const p=c.squad.find(p=>p.id===c.lineup?.[i]&&!selected.has(p.id)&&canPlay(p,pos));
  if(p){chosen[i]=p;selected.add(p.id)}
 });
 positions.forEach((pos,i)=>{
  if(chosen[i])return;
  const options=c.squad.filter(p=>!selected.has(p.id)&&canPlay(p,pos));
  const p=options.sort((a,b)=>(b.ovr+positionFit(b,pos)*10)-(a.ovr+positionFit(a,pos)*10))[0];
  if(!p)throw Error('Squad requires a goalkeeper and ten outfield players');
  chosen[i]=p;selected.add(p.id);
 });
 return chosen.map((p,i)=>({...p,slot:positions[i]}));
}
export function replaceLineup(c,slot,id){
 const xi=lineup(c),p=c.squad.find(p=>p.id===id),old=xi[slot];
 if(!old||!canPlay(p,old.slot)||old.id===id)return false;
 const ids=xi.map(p=>p.id),from=ids.indexOf(id);
 if(from>=0){if(!canPlay(old,xi[from].slot))return false;ids[from]=old.id}
 ids[slot]=id;c.lineup=ids;return true;
}
// Reassign the same XI when changing shape, preferring natural positions.
export function assignPositions(players,formation){
 const slots=FORMATIONS[formation],remaining=[...players],out=Array(11).fill(null);
 for(const level of [2,1,0])for(let i=0;i<slots.length;i++){
  if(out[i])continue;
  const candidates=remaining.filter(p=>positionFit(p,slots[i])===level);
  candidates.sort((a,b)=>(b.slot===slots[i]?20:0)+(b.ovr||0)/10-((a.slot===slots[i]?20:0)+(a.ovr||0)/10));
  if(candidates.length){out[i]=candidates[0];remaining.splice(remaining.indexOf(out[i]),1)}
 }
 return out;
}
export function reshapeLineup(c,formation){
 if(!FORMATIONS[formation]||formation===c.formation)return false;
 const assigned=assignPositions(lineup(c),formation);
 if(assigned.some(p=>!p))return false;
 c.formation=formation;c.lineup=assigned.map(p=>p.id);return true;
}
export function schedule(ids){
 let rotate=[...ids];if(rotate.length%2)rotate.push(null);
 let rounds=[];
 for(let r=0;r<rotate.length-1;r++){
 let pairs=[];for(let i=0;i<rotate.length/2;i++){
 let a=rotate[i],b=rotate[rotate.length-1-i];if(a&&b)pairs.push({home:r%2?b:a,away:r%2?a:b,result:null});
 }
 rounds.push(pairs);rotate.splice(1,0,rotate.pop());
 }
 return [...rounds,...rounds.map(r=>r.map(f=>({home:f.away,away:f.home,result:null})))];
}
export function newCareer(user){
 const teams=clubs();if(!teams.some(c=>c.id===user))throw Error('Unknown club');
 let s={version:1,tacticalVersion:1,user,season:2026,week:0,teams,calendar:[],market:[],news:['A new era begins. Three divisions, one football pyramid.'],history:[]};
 club(s).tactic='Balanced';beginSeason(s);academyPlayers(s);return s;
}
function beginSeason(s){
 s.week=0;s.calendar=TIERS.map((_,i)=>schedule(s.teams.filter(c=>c.tier===i).map(c=>c.id)));s.market=makeMarket(s);
}
export function club(s,id=s.user){return s.teams.find(t=>t.id===id)}
export function table(s,tier){return s.teams.filter(c=>c.tier===tier).sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.name.localeCompare(b.name))}
export function fixtures(s,w=s.week){return s.calendar.flatMap(r=>r[w]||[])}
export function nextFixture(s){return fixtures(s).find(f=>f.home===s.user||f.away===s.user)}
export const maxWeeks=s=>Math.max(...s.calendar.map(c=>c.length));
function poisson(mean,random){let k=0,p=1,limit=Math.exp(-mean);do{p*=random();k++}while(p>limit&&k<12);return k-1}
export function simulate(s,f,random=Math.random){let h=teamPower(club(s,f.home)),a=teamPower(club(s,f.away));return [poisson(clamp(1.60+(h-a)*.065,.35,3.6),random),poisson(clamp(1.25+(a-h)*.065,.3,3.3),random)]}
export function record(s,f,result){
 if(f.result)return false;f.result=result;
 const [h,a]=result;for(let [id,gf,ga] of [[f.home,h,a],[f.away,a,h]]){
 let c=club(s,id);c.played++;c.gf+=gf;c.ga+=ga;if(gf>ga){c.w++;c.pts+=3}else if(gf===ga){c.d++;c.pts++}else c.l++;
 }
 return true;
}
export function advance(s,result=null,random=Math.random){
 if(s.week>=maxWeeks(s))return false;
 const own=nextFixture(s);
 for(const f of fixtures(s))record(s,f,f===own&&result?result:simulate(s,f,random));
 if(own){let c=club(s),home=own.home===c.id,op=club(s,home?own.away:own.home),[h,a]=own.result;let gf=home?h:a,ga=home?a:h;let earnings=(home?180:110)+(gf>ga?115:gf===ga?55:15);c.budget+=earnings;s.news.unshift(c.short+' '+gf+'–'+ga+' '+op.short+' · '+(gf>ga?'Victory':gf===ga?'Draw':'Defeat')+' · +$'+earnings+'k');}
 academyPlayers(s);
 s.week++;
 if(s.week%8===0)for(const p of s.youth)develop(p,1);if(s.week%4===0)s.market=makeMarket(s);return true;
}
export function rollover(s){
 if(s.week<maxWeeks(s))return false;
 let ranks=TIERS.map((_,i)=>table(s,i)),u=club(s),rank=ranks[u.tier].indexOf(u)+1,old=u.tier;
 const grant=funding(s);academyPlayers(s);
 s.history.unshift({year:s.season,tier:old,rank,pts:u.pts,club:u.name,champion:ranks[0][0].name});
 for(let i=0;i<2;i++){ranks[i].slice(-3).forEach(c=>c.tier=i+1);ranks[i+1].slice(0,3).forEach(c=>c.tier=i);}
 let change=u.tier<old?'PROMOTED':u.tier>old?'RELEGATED':'Season complete';
 s.news.unshift(change+' · '+u.name+' starts '+(s.season+1)+' in '+TIERS[u.tier]);
 for(const c of s.teams){c.budget+=c===u?grant.total:[5000,2500,1100][c.tier];c.squad.forEach(p=>{p.age++;if(p.potential&&p.age<=24){develop(p,2);return}p.ovr=clamp(p.ovr+(p.age<25?1:p.age>32?-1:0),43,95)});Object.assign(c,{played:0,w:0,d:0,l:0,gf:0,ga:0,pts:0});}
 s.lastGrant=grant;
 s.news.unshift('Transfer funds +$'+grant.total+'k · '+change);
 const leaving=s.youth.filter(p=>++p.age>18);
 if(leaving.length)s.news.unshift('Aged out of the academy · '+leaving.map(p=>p.name).join(', '));
 s.youth=s.youth.filter(p=>p.age<=18);
 reprice(s);s.season++;beginSeason(s);intake(s,Math.min(4,12-s.youth.length));return true;
}
export function makeMarket(s){
 let r=rng(s.season*1000+s.week+club(s).budget),base=72-club(s).tier*8;
 const premium=rng(Math.imul(s.week+31*s.season,2654435761)+club(s).budget)()<[.65,.23,.08][club(s).tier]?Math.floor(r()*12):-1;
 const starBase=r()<.1?85:81;
 return ['GK','CB','LB','RB','DM','CM','AM','LW','RW','ST','ST','CB'].map((p,i)=>makePlayer('m'+s.season+'-'+s.week+'-'+i,p,i===premium?starBase:base,r));
}
export function sign(s,id){
 let c=club(s),p=s.market.find(p=>p.id===id);if(!p||c.budget<p.fee||c.squad.length>=32)return false;
 c.budget-=p.fee;c.squad.push({...p,number:Math.max(...c.squad.map(q=>q.number))+1});s.market=s.market.filter(p=>p.id!==id);s.news.unshift(p.name+' signs for '+c.short+' · $'+p.fee+'k');return true;
}
export function sell(s,id){
 let c=club(s),p=c.squad.find(p=>p.id===id);if(!p||c.squad.length<=16||c.squad.filter(q=>role(q.pos)===role(p.pos)).length<=(role(p.pos)==='GK'?2:role(p.pos)==='DEF'?5:4))return false;
 c.squad=c.squad.filter(q=>q.id!==id);c.lineup=c.lineup.map(v=>v===id?null:v);c.budget+=Math.round(p.fee*.65);s.news.unshift(p.name+' transferred out');return true;
}

export function funding(s){
 const c=club(s),rows=table(s,c.tier),rank=rows.indexOf(c)+1;
 const tier=c.tier+(rank<=3&&c.tier>0?-1:rank>rows.length-3&&c.tier<2?1:0);
 const base=[5000,2500,1100][tier];
 const growth=Math.round(base*Math.min(10,s.history.length+1)*.05);
 const bonus=Math.round(base*.5*(rows.length-rank)/(rows.length-1));
 return {base,growth,bonus,total:base+growth+bonus};
}
function intake(s,count){
 const c=club(s),r=rng(s.season*10007+s.teams.indexOf(c)*7919);
 const positions=['GK','CB','RB','LB','DM','CM','AM','LW','RW','ST'];
 const start=Math.floor(r()*positions.length);
 for(let i=0;i<count;i++){
  const p=makePlayer('y'+s.season+'-'+i,positions[(start+i*3)%10],c.base-17,r);
  p.age=15+Math.floor(r()*3);
  p.potential=Math.min(95,p.ovr+12+Math.floor(r()*21));
  p.entry=p.ovr;
  s.youth.push(p);
 }
}
export function academyPlayers(s){
 if(!s.youth){s.youth=[];intake(s,6)}
 return s.youth;
}
function develop(p,n){
 const gain=Math.min(n,Math.max(0,p.potential-p.ovr));
 if(!gain)return;
 p.ovr+=gain;
 for(const k of ['pace','pass','shot','def','stamina'])p[k]=Math.min(99,p[k]+gain);
 p.fee=transferFee(p.ovr);
 p.wage=Math.round((p.ovr-35)*.44);
}
export function promote(s,id){
 const c=club(s),list=academyPlayers(s),i=list.findIndex(p=>p.id===id);
 if(i<0||c.squad.length>=32)return false;
 const [p]=list.splice(i,1);
 p.number=Math.max(...c.squad.map(q=>q.number))+1;
 c.squad.push(p);
 s.news.unshift(p.name+' joins the first team from the academy · '+p.ovr+' OVR');
 return true;
}

