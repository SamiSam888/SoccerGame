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
// Expanded fictional name pools; keep the two RNG draws so ratings, IDs and
// team strengths stay stable across seeded careers. Existing saves keep names.
const first=["Alex", "Mateo", "Lucas", "Noah", "Elias", "Gabriel", "Liam", "Diego", "Julian", "Max", "Owen", "Kai", "Samir", "Andre", "Nicolas", "Leo", "Emil", "Isaac", "Rafael", "Daniel", "Jonas", "Felix", "Tariq", "Oscar", "Hugo", "Amir", "Marcus", "Ben", "Theo", "Javier", "Aaron", "Adam", "Adrian", "Aidan", "Alvaro", "Andres", "Anthony", "Anton", "Arthur", "Axel", "Benjamin", "Bruno", "Caleb", "Cameron", "Carlos", "Cesar", "Christian", "Connor", "Cristian", "Dario", "David", "Declan", "Demetrius", "Dominic", "Dylan", "Eduardo", "Eli", "Elliot", "Emmanuel", "Enzo", "Eric", "Ethan", "Fabian", "Federico", "Finn", "Francisco", "George", "Gian", "Giovanni", "Gonzalo", "Hector", "Henry", "Ibrahim", "Ian", "Iker", "Ismael", "Ivan", "Jack", "Jacob", "James", "Jamal", "Jayden", "Jeremy", "Joel", "John", "Jordan", "Jose", "Joshua", "Juan", "Jude", "Karim", "Kenji", "Kevin", "Kian", "Lars", "Leonardo", "Leon", "Lorenzo", "Louis", "Luca", "Luis", "Luka", "Malik", "Manuel", "Marco", "Mario", "Mark", "Martin", "Mason", "Matias", "Matteo", "Michael", "Miguel", "Milan", "Mohammed", "Nathan", "Nathaniel", "Nico", "Niklas", "Oliver", "Omar", "Pablo", "Patrick", "Paul", "Pedro", "Peter", "Reece", "Rene", "Ricardo", "Robert", "Roman", "Ruben", "Ryan", "Santiago", "Sebastian", "Sergio", "Simon", "Stefan", "Thomas", "Tomas", "Tristan", "Victor", "Vincent", "William", "Xavier", "Youssef", "Zachary", "Zain", "Abdel", "Adriel", "Alejandro", "Alonso", "Anselmo", "Antonio", "Arjun", "Asher", "Bastian", "Bodhi", "Bryan", "Caden", "Callum", "Dante", "Devonte", "Dimitri", "Dusan", "Elian", "Esteban", "Ezequiel", "Farid", "Gael", "Grant", "Gustavo", "Haruto", "Harvey", "Hideo", "Idris", "Jalen", "Kaito", "Kamal", "Kellan", "Kofi", "Leonel", "Luciano", "Mamadou", "Marcel", "Marlon", "Mauricio", "Mehdi", "Moussa", "Nabil", "Nnamdi", "Olivier", "Ousmane", "Quincy", "Raheem", "Raul", "Remy", "Reynaldo", "Sacha", "Salim", "Sander", "Satoshi", "Sean", "Silas", "Takumi", "Thiago", "Tobias", "Yuki", "Yusuf", "Zeke"];
const last=["Reyes", "Morgan", "Silva", "Hansen", "Miller", "Costa", "Okafor", "Diaz", "Park", "Novak", "Carter", "Rossi", "Haddad", "Keller", "Santos", "Brooks", "Bennett", "Flores", "Sato", "Cole", "Fischer", "Mendez", "Reed", "Vega", "Martin", "Nielsen", "Lind", "Rivera", "Wright", "Baker", "Adams", "Aguilar", "Alvarez", "Andersen", "Anderson", "Aquino", "Armstrong", "Araujo", "Araya", "Aziz", "Bailey", "Ballard", "Banks", "Barbosa", "Barnes", "Barrera", "Barrett", "Bell", "Berger", "Blanco", "Bolton", "Brown", "Burke", "Burns", "Cabrera", "Campos", "Castillo", "Castro", "Chandler", "Chen", "Clarke", "Cohen", "Collins", "Contreras", "Cooper", "Cruz", "Cunningham", "Dalton", "Davies", "Dawson", "Delgado", "Dominguez", "Duarte", "Edwards", "Elliott", "Ellis", "Escobar", "Espinoza", "Evans", "Fernandez", "Ferreira", "Ford", "Foster", "Franco", "Garcia", "Gomez", "Gonzalez", "Grant", "Gray", "Greene", "Guerrero", "Gutierrez", "Hall", "Hamilton", "Harris", "Hassan", "Hawkins", "Hayes", "Hernandez", "Herrera", "Hill", "Ho", "Hoffmann", "Howard", "Hwang", "Ibrahim", "Ito", "Jackson", "James", "Jensen", "Johnson", "Jones", "Kim", "King", "Knight", "Ko", "Kovacevic", "Larsen", "Lee", "Lewis", "Lopez", "Machado", "Marin", "Martinez", "Mason", "Matsuda", "McCarthy", "McDonald", "McKay", "Medina", "Mertens", "Mitchell", "Molina", "Moreno", "Morris", "Murphy", "Nakamura", "Navarro", "Nelson", "Ng", "Nguyen", "OBrien", "Olsen", "Ortega", "Ortiz", "Owen", "Palmer", "Patterson", "Pereira", "Perez", "Peterson", "Phillips", "Pinto", "Popov", "Powell", "Price", "Ramos", "Rangel", "Ribeiro", "Ricci", "Richardson", "Rios", "Robinson", "Rodrigues", "Rodriguez", "Romero", "Rose", "Ruiz", "Sanchez", "Sandoval", "Schmidt", "Scott", "Serrano", "Shaw", "Singh", "Smith", "Soto", "Spencer", "Stewart", "Stone", "Suzuki", "Tanaka", "Taylor", "Thomas", "Thompson", "Torres", "Tran", "Turner", "Valdez", "Vargas", "Vasquez", "Villalobos", "Vu", "Walsh", "Wang", "Ward", "Watson", "Weber", "Wells", "Wilson", "Wood", "Yamada", "Young", "Zhang", "Zimmerman", "Adebayo", "Adeyemi", "Ahmed", "Alvarado", "Amadou", "Andrada", "Asante", "Bamba", "Boateng", "Cardoso", "Diallo", "Dube", "Elmas", "Farah", "Gueye", "Ibarra", "Kone", "Kouame", "Mensah", "Nascimento", "Nouri", "Nwosu", "Owusu", "Petrov", "Rahman", "Sarr", "Traore", "Toure", "Ueda", "Varela", "Vieira", "Vukovic"];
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
 for(const list of [s.market||[],s.youth||[],(s.freeAgents||[]).map(r=>r.player),...s.teams.map(c=>c.squad)])
  for(const p of list)p.fee=transferFee(p.ovr);
}
export function makePlayer(id,pos,base,random){
 let o=clamp(Math.floor(base+random()*15-7),43,91);
 let mod=()=>clamp(Math.round(o+random()*14-7),35,96);
 // Preserve the seeded random sequence for attributes and shirt numbers.
 const shirtNumber=()=>{random();return 1+Math.floor(random()*95)};
 return {id,name:first[Math.floor(random()*first.length)]+' '+last[Math.floor(random()*last.length)],pos,age:18+Math.floor(random()*16),ovr:o,pace:mod(),pass:mod(),shot:mod(),def:mod(),stamina:mod(),fee:transferFee(o),wage:Math.round((o-35)*.44),number:shirtNumber()};
}
export function clubs(){
 const random=rng(203126);
 return sets.flatMap((rows,tier)=>rows.split('\n').map((row,i)=>{
 let [name,short,color]=row.split('|'),id=tier+'-'+i,base=77-tier*9+Math.floor(random()*9)-4;
 let squad=[...FORMATIONS['4-3-3'],'GK','CB','LB','RB','CM','DM','AM','LW','RW','ST'].map((p,j)=>makePlayer(id+'p'+j,p,base,random));
 squad.forEach((p,j)=>p.number=j+1);
 return {id,name,short,color,tier,base,squad,budget:Math.round([14500,6500,2500][tier]*(.86+(base-(77-tier*9)+4)*.035)/50)*50,formation:'4-3-3',tactic:clubTactic(id),lineup:[],played:0,w:0,d:0,l:0,gf:0,ga:0,pts:0};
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
 let s={version:1,tacticalVersion:1,user,season:2026,week:0,teams,calendar:[],auctionVersion:1,auctions:[],auctionHistory:[],news:['A new era begins. Three divisions, one football pyramid.'],history:[]};
 club(s).tactic='Balanced';upgradeContracts(s);beginSeason(s);academyPlayers(s);return s;
}
function beginSeason(s){
 s.week=0;s.calendar=TIERS.map((_,i)=>schedule(s.teams.filter(c=>c.tier===i).map(c=>c.id)));s.auctions=makeAuctions(s);
}
// Contract end years are inclusive: an end year of 2026 means a player
// leaves when the 2026 season rolls over, not at its first fixture.
const CONTRACT_VERSION=1,MAX_FREE_AGENTS=750;
const hashId=id=>[...String(id)].reduce((h,ch)=>Math.imul(h^ch.charCodeAt(0),16777619)>>>0,2166136261);
const initialContract=(p,season)=>season+(hashId(p.id)%4);
const nextNumber=c=>Array.from({length:99},(_,i)=>i+1).find(n=>!c.squad.some(p=>p.number===n))||99;
const validEnd=(p,season)=>Number.isSafeInteger(p.contractEnd)&&p.contractEnd>=season&&p.contractEnd<=season+5;
export function upgradeContracts(s){
 if(!s||!Array.isArray(s.teams))return false;
 let changed=s.contractVersion!==CONTRACT_VERSION||!Array.isArray(s.freeAgents);
 if(!Array.isArray(s.freeAgents))s.freeAgents=[];
 s.contractVersion=CONTRACT_VERSION;
 for(const c of s.teams)for(const p of c.squad)if(!validEnd(p,s.season)){
  p.contractEnd=initialContract(p,s.season);changed=true;
 }
 return changed;
}
export const expiringPlayers=(s,c=club(s))=>c.squad.filter(p=>p.contractEnd<=s.season).sort((a,b)=>b.ovr-a.ovr);
export function contractOffer(p,season,years,free=false){
 if(![1,2,3,4].includes(years)||!p)return null;
 if(!free&&p.contractEnd>season+1)return null; // renewal window: final two seasons
 const end=free?season+years-1:Math.max(season,p.contractEnd)+years;
 if(!free&&end<=p.contractEnd)return null;
 const wage=Math.max(4,Math.round((p.ovr-35)*.44*(1+years*.045)));
 const signingFee=Math.max(20,Math.round(transferFee(p.ovr)*(free?.065+years*.009:.020+years*.009)/5)*5);
 return {end,years,wage,signingFee};
}
function applyContract(p,offer){
 p.contractEnd=offer.end;p.wage=offer.wage;
}
export function renewContract(s,id,years){
 upgradeContracts(s);
 const c=club(s),p=c.squad.find(p=>p.id===id),offer=contractOffer(p,s.season,years);
 if(!offer)return {ok:false,reason:'Choose a valid extension for a contract in its final two seasons.'};
 if(c.budget-auctionReserved(s)<offer.signingFee)return {ok:false,reason:'Not enough uncommitted transfer funds for the signing bonus.'};
 c.budget-=offer.signingFee;applyContract(p,offer);
 s.news.unshift(p.name+' renewed through '+offer.end+' · $'+offer.signingFee+'k signing bonus');
 return {ok:true,offer};
}
function addFreeAgent(s,c,p,season,reason){
 if(s.freeAgents.some(r=>r.player.id===p.id))return;
 s.freeAgents.unshift({player:{...p,contractEnd:season},formerClub:c.id,releasedSeason:season,reason});
}
function removeFromSquad(c,p){
 c.squad=c.squad.filter(q=>q.id!==p.id);c.lineup=c.lineup.map(id=>id===p.id?null:id);
}
function signPlayer(s,c,entry,offer){
 c.budget-=offer.signingFee;
 const p={...entry.player,number:nextNumber(c)};applyContract(p,offer);
 c.squad.push(p);s.freeAgents=s.freeAgents.filter(r=>r.player.id!==p.id);
 return p;
}
export function signFreeAgent(s,id,years){
 upgradeContracts(s);
 const c=club(s),entry=s.freeAgents.find(r=>r.player.id===id);
 const offer=entry&&contractOffer(entry.player,s.season,years,true);
 if(!offer)return {ok:false,reason:'This free agent or offer is no longer available.'};
 if(c.squad.length+pendingSignings(s)>=32)return {ok:false,reason:'No senior squad space available.'};
 if(c.budget-auctionReserved(s)<offer.signingFee)return {ok:false,reason:'Not enough uncommitted transfer funds for the signing bonus.'};
 if(s.teams.some(t=>t.squad.some(p=>p.id===id)))return {ok:false,reason:'This player already belongs to a club.'};
 const p=signPlayer(s,c,entry,offer);s.news.unshift(p.name+' signed on a free transfer through '+offer.end+' · $'+offer.signingFee+'k signing bonus');
 return {ok:true,offer};
}
function limitFreeAgents(s){
 // Preserve recent releases and useful players; expired older listings
 // retire/leave the modeled league, keeping save size bounded.
 s.freeAgents=s.freeAgents.filter(r=>r.releasedSeason>=s.season-2&&r.player.age<=40).slice(0,MAX_FREE_AGENTS);
}
function keepPlayable(s,c){
 const r=rng(hashId(c.id)+s.season*521);
 const recruit=pos=>{
  const p=makePlayer('emergency-'+s.season+'-'+c.id+'-'+c.squad.length,pos,c.base-23,r);
  p.age=19+Math.floor(r()*5);p.number=nextNumber(c);p.contractEnd=s.season;
  c.squad.push(p);
  if(c.id===s.user)s.news.unshift('Emergency academy call-up · '+p.name+' ('+pos+') on a one-season deal');
 };
 // Let all unrenewed players leave, even if the club was mismanaged.
 // A low-rated academy call-up prevents an unplayable career.
 if(!c.squad.some(p=>p.pos==='GK'))recruit('GK');
 const outfields=['CB','LB','RB','CM','DM','LW','RW','ST'];
 while(c.squad.filter(p=>p.pos!=='GK').length<10){
  const pos=outfields.slice().sort((a,b)=>c.squad.filter(p=>p.pos===a).length-c.squad.filter(p=>p.pos===b).length)[0];
  recruit(pos);
 }
}
function settleContracts(s){
 const departing=[];
 for(const c of s.teams){
  c.lastContractSpend=0;
  const expires=expiringPlayers(s,c),starters=new Set(lineup(c).map(p=>p.id));
  const r=rng(hashId(c.id)+s.season*1379);
  for(const p of expires){
   const essential=c.squad.length<=18||(p.pos==='GK'&&c.squad.filter(q=>q.pos==='GK').length<=2);
   const retain=essential||r()<(starters.has(p.id)?.73:.42);
   const offer=contractOffer(p,s.season,p.age>=32?1:2+Math.floor(r()*2));
   if(c.id!==s.user&&retain&&offer&&c.budget>=offer.signingFee){
    c.budget-=offer.signingFee;c.lastContractSpend+=offer.signingFee;applyContract(p,offer);
   }else{
    removeFromSquad(c,p);addFreeAgent(s,c,p,s.season,'Contract expired');
    if(c.id===s.user)departing.push(p.name);
   }
  }
 }
 if(departing.length)s.news.unshift('Contracts expired · '+departing.join(', ')+' joined free agency');
 limitFreeAgents(s);
}
function freeAgentWindow(s){
 if(!s.freeAgents.length||s.week<2||s.week%4!==0)return;
 const r=rng(s.season*39869+s.week*823);
 const ai=s.teams.filter(c=>c.id!==s.user&&c.squad.length<22&&r()<.28);
 for(const c of ai){
  const best=s.freeAgents.filter(e=>e.player.ovr>=c.base-10&&e.player.ovr<=c.base+11)
   .map(entry=>{const p=entry.player,depth=c.squad.filter(q=>role(q.pos)===role(p.pos)).length;
    return {entry,score:p.ovr+Math.max(0,(p.pos==='GK'?2:5)-depth)*5-p.age*.12,offer:contractOffer(p,s.season,2,true)};})
   .filter(o=>o.offer.signingFee<=c.budget*.13).sort((a,b)=>b.score-a.score)[0];
  if(best)signPlayer(s,c,best.entry,best.offer);
 }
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
// Every club earns the same tier-adjusted match income rules.
export function matchIncome(c,home,gf,ga){
 return Math.round(((home?180:110)+(gf>ga?115:gf===ga?55:15))*[1,.46,.23][c.tier]);
}
export function advance(s,result=null,random=Math.random){
 if(s.week>=maxWeeks(s))return false;
 upgradeAuctions(s);upgradeContracts(s);
 const own=nextFixture(s);
 for(const f of fixtures(s)){
  if(!record(s,f,f===own&&result?result:simulate(s,f,random)))continue;
  const [h,a]=f.result;
  for(const [id,home,gf,ga] of [[f.home,true,h,a],[f.away,false,a,h]]){
   const c=club(s,id),earnings=matchIncome(c,home,gf,ga);c.budget+=earnings;
   if(id===s.user){const op=club(s,home?f.away:f.home);s.news.unshift(c.short+' '+gf+'–'+ga+' '+op.short+' · '+(gf>ga?'Victory':gf===ga?'Draw':'Defeat')+' · +$'+earnings+'k')}
  }
 }
 closeAuctions(s);
 academyPlayers(s);
 s.week++;freeAgentWindow(s);
 if(s.week%8===0)for(const p of s.youth)develop(p,1);
 s.auctions=s.week<maxWeeks(s)?makeAuctions(s):[];
 return true;
}
export function rollover(s){
 if(s.week<maxWeeks(s))return false;
 upgradeAuctions(s);upgradeContracts(s);
 let ranks=TIERS.map((_,i)=>table(s,i)),u=club(s),rank=ranks[u.tier].indexOf(u)+1,old=u.tier;
 const grants=new Map(s.teams.map(c=>[c.id,funding(s,c)])),grant=grants.get(u.id);academyPlayers(s);
 s.history.unshift({year:s.season,tier:old,rank,pts:u.pts,club:u.name,champion:ranks[0][0].name});
 for(let i=0;i<2;i++){ranks[i].slice(-3).forEach(c=>c.tier=i+1);ranks[i+1].slice(0,3).forEach(c=>c.tier=i);}
 let change=u.tier<old?'PROMOTED':u.tier>old?'RELEGATED':'Season complete';
 s.news.unshift(change+' · '+u.name+' starts '+(s.season+1)+' in '+TIERS[u.tier]);
 for(const c of s.teams){c.budget+=grants.get(c.id).total;c.squad.forEach(p=>{p.age++;if(p.potential&&p.age<=24){develop(p,2);return}p.ovr=clamp(p.ovr+(p.age<25?1:p.age>32?-1:0),43,95)});Object.assign(c,{played:0,w:0,d:0,l:0,gf:0,ga:0,pts:0});}
 settleContracts(s);
 s.lastGrant=grant;
 s.news.unshift('Transfer funds +$'+grant.total+'k · '+change);
 const leaving=s.youth.filter(p=>++p.age>18);
 if(leaving.length)s.news.unshift('Aged out of the academy · '+leaving.map(p=>p.name).join(', '));
 s.youth=s.youth.filter(p=>p.age<=18);
 for(const entry of s.freeAgents)if(entry.releasedSeason<s.season)entry.player.age++;
 reprice(s);s.season++;limitFreeAgents(s);for(const c of s.teams)keepPlayable(s,c);beginSeason(s);intake(s,Math.min(4,12-s.youth.length));return true;
}
// Transfer auctions: one to three independent lots per division every week.
const auctionPositions=['GK','CB','LB','RB','DM','CM','AM','LM','RM','LW','RW','ST'];
const roundDown=(n,unit)=>Math.floor(n/unit)*unit;
function aiRelease(c,p){
 if(c.squad.length<26)return null;
 const starters=new Set(lineup(c).map(q=>q.id));
 const weakest=c.squad.filter(q=>!starters.has(q.id)&&role(q.pos)===role(p.pos)).sort((a,b)=>a.ovr-b.ovr)[0];
 return weakest&&p.ovr>=weakest.ovr+2?weakest.id:null;
}
function interest(c,p,lot,r){
 if(c.squad.length>=26&&!aiRelease(c,p))return null;
 const xi=lineup(c),same=xi.filter(q=>q.slot===p.pos),related=xi.filter(q=>role(q.slot)===role(p.pos));
 const starter=(same.length?same:related).reduce((min,q)=>Math.min(min,q.ovr),100);
 const depth=c.squad.filter(q=>role(q.pos)===role(p.pos)).length;
 const required=role(p.pos)==='GK'?2:role(p.pos)==='DEF'?6:role(p.pos)==='MID'?6:5;
 const need=Math.max(0,required-depth);
 const upgrade=p.ovr-starter;
 const potential=p.age<=22?3:p.age>=31?-4:0;
 const demand=upgrade+need*3+potential;
 // Managers skip weak players unless short of depth, and have individual valuations.
 if(demand<-4||r()<.14)return null;
 const strength=clamp(.55+demand*.045+need*.055,.43,1.40);
 const value=p.fee*strength*(.78+r()*.48);
 const limit=Math.floor(Math.min(value,c.budget*(.43+r()*.34)));
 if(limit<lot.start)return null;
 return {clubId:c.id,max:limit,priority:demand+Math.log1p(limit/lot.start)*3+r()*4};
}
export function makeAuctions(s){
 // Independent of changing cash or reloading: all listings are seeded by week, season and tier.
 const lots=[];
 for(let tier=0;tier<TIERS.length;tier++){
  const r=rng((Math.imul(s.season,2654435761)+Math.imul(s.week+1,1597334677)+Math.imul(tier+1,3812015801))>>>0);
  const count=1+Math.floor(r()*3),tierLots=[];
  for(let i=0;i<count;i++){
   const base=[73,65,56][tier];
   const roll=r(),rating=roll<.09?base+10+Math.floor(r()*9):roll<.32?base-9+Math.floor(r()*8):base-2+Math.floor(r()*12);
   const p=makePlayer('a'+s.season+'-'+s.week+'-'+tier+'-'+i,auctionPositions[Math.floor(r()*auctionPositions.length)],rating,r);
   const step=p.fee>=12000?250:p.fee>=3500?100:p.fee>=900?50:10;
   const start=Math.max(step,roundDown(p.fee*(.30+r()*.13),step));
   tierLots.push({id:p.id,tier,player:p,start,step,bids:[]});
  }
  // Each AI manager weighs every prospect and commits to its best affordable target.
  // One target per week prevents multiple simultaneous purchases exceeding money or squad space.
  for(const c of s.teams.filter(c=>c.tier===tier&&c.id!==s.user)){
   const options=tierLots.map(l=>({lot:l,bid:interest(c,l.player,l,r)})).filter(o=>o.bid).sort((a,b)=>b.bid.priority-a.bid.priority);
   if(options.length){const {lot,bid}=options[0];lot.bids.push({clubId:bid.clubId,max:bid.max})}
  }
  lots.push(...tierLots);
 }
 return lots;
}
export function auctionStatus(lot){
 const bids=[...lot.bids].sort((a,b)=>b.max-a.max); // stable sort: first bidder wins a tie
 const top=bids[0],second=bids[1];
 const price=top?Math.min(top.max,second?second.max+lot.step:lot.start):lot.start;
 return {leader:top?.clubId??null,price,next:top?price+lot.step:lot.start,count:bids.length,
  activity:bids.map((b,i)=>({clubId:b.clubId,amount:i===0?price:Math.min(b.max,price)}))};
}
export function auctionReserved(s,excludeId=null){
 return (s.auctions||[]).filter(l=>l.id!==excludeId&&auctionStatus(l).leader===s.user)
  .reduce((sum,l)=>sum+(l.bids.find(b=>b.clubId===s.user)?.max||0),0);
}
export function pendingSignings(s,excludeId=null){
 return (s.auctions||[]).filter(l=>l.id!==excludeId&&auctionStatus(l).leader===s.user).length;
}
export function placeBid(s,id,maximum){
 const c=club(s),lot=s.auctions?.find(l=>l.id===id);
 if(!lot||lot.tier!==c.tier||s.week>=maxWeeks(s))return {ok:false,reason:'This auction is not available to your club.'};
 const current=auctionStatus(lot);
 if(current.leader===c.id)return {ok:false,reason:'Your club already leads this auction.'};
 if(!Number.isSafeInteger(maximum)||maximum<current.next)return {ok:false,reason:'Enter at least the next bid amount.'};
 if(maximum>c.budget-auctionReserved(s,id))return {ok:false,reason:'Not enough uncommitted transfer funds.'};
 if(c.squad.length+pendingSignings(s,id)>=32)return {ok:false,reason:'No squad space for another signing.'};
 lot.bids=lot.bids.filter(b=>b.clubId!==c.id);
 lot.bids.push({clubId:c.id,max:maximum});
 const result=auctionStatus(lot);
 return {ok:true,leading:result.leader===c.id,price:result.price};
}
export function closeAuctions(s){
 upgradeContracts(s);
 for(const lot of s.auctions||[]){
  const status=auctionStatus(lot),winner=status.leader&&club(s,status.leader);
  let sold=false;
  if(winner&&winner.tier===lot.tier&&winner.budget>=status.price){
   const release=winner.id!==s.user?aiRelease(winner,lot.player):null;
   if(release){const p=winner.squad.find(p=>p.id===release);if(p){removeFromSquad(winner,p);addFreeAgent(s,winner,p,s.season,'Released by club');limitFreeAgents(s)}}
   if(winner.squad.length<32&&!winner.squad.some(p=>p.id===lot.id)){
    winner.budget-=status.price;
    const number=Array.from({length:99},(_,i)=>i+1).find(n=>!winner.squad.some(p=>p.number===n))||99;
    winner.squad.push({...lot.player,number,contractEnd:s.season+2});
    sold=true;
    if(winner.id===s.user)s.news.unshift(lot.player.name+' joins '+winner.short+' · Auction won for $'+status.price+'k');
   }
  }
  const userBid=lot.bids.some(b=>b.clubId===s.user);
  if(userBid&&(!sold||winner.id!==s.user))s.news.unshift('Auction lost · '+lot.player.name+(sold?' joins '+winner.short:' goes unsigned'));
  s.auctionHistory.unshift({season:s.season,week:s.week,tier:lot.tier,player:lot.player,winner:sold?winner.id:null,price:sold?status.price:0,userBid});
 }
 // One season of recent results is ample; keep storage bounded.
 s.auctionHistory=s.auctionHistory.slice(0,360);
 s.auctions=[];
}
export function upgradeAuctions(s){
 if(s.auctionVersion===1&&Array.isArray(s.auctions)&&Array.isArray(s.auctionHistory))return false;
 s.auctionVersion=1;s.auctionHistory=[];
 // Old AI clubs did not earn match receipts; credit recorded current-season income once.
 for(const f of s.calendar.flat(2).filter(f=>f?.result)){
  const [h,a]=f.result;
  for(const [id,home,gf,ga] of [[f.home,true,h,a],[f.away,false,a,h]])
   if(id!==s.user){const c=club(s,id);if(c)c.budget+=matchIncome(c,home,gf,ga)}
 }
 delete s.market;
 s.auctions=s.week<maxWeeks(s)?makeAuctions(s):[];
 return true;
}
export function sell(s,id){
 let c=club(s),p=c.squad.find(p=>p.id===id);if(!p||c.squad.length<=16||c.squad.filter(q=>role(q.pos)===role(p.pos)).length<=(role(p.pos)==='GK'?2:role(p.pos)==='DEF'?5:4))return false;
 c.squad=c.squad.filter(q=>q.id!==id);c.lineup=c.lineup.map(v=>v===id?null:v);c.budget+=Math.round(p.fee*.65);s.news.unshift(p.name+' transferred out');return true;
}

export function funding(s,c=club(s)){
 const rows=table(s,c.tier),rank=rows.indexOf(c)+1;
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
 if(i<0||c.squad.length+pendingSignings(s)>=32)return false;
 const [p]=list.splice(i,1);
 p.number=nextNumber(c);p.contractEnd=s.season+2;
 c.squad.push(p);
 s.news.unshift(p.name+' joins the first team from the academy · '+p.ovr+' OVR');
 return true;
}

