import {makeBackup,readBackup,writeBackup,MAX_BACKUP_BYTES} from './backup.js?v=4';
import {DIFFICULTIES,DEFAULT_DIFFICULTY,loadDifficulty,saveDifficulty,validDifficulty} from './difficulty.js?v=3';
import {TIERS,FORMATIONS,role,clubs,newCareer,club,table,lineup,teamPower,fixtures,nextFixture,maxWeeks,advance,rollover,sell,funding,upgradeAuctions,auctionStatus,auctionReserved,pendingSignings,placeBid,academyPlayers,promote,reprice,upgradeContracts,expiringPlayers,contractOffer,renewContract,signFreeAgent,TACTICS,tacticProfile,upgradeTactics,replaceLineup,reshapeLineup,canPlay,positionFit,fitLabel} from './league.js?v=13';
import {SoccerMatch,renderMatch,shotPowerFactor} from './match.js?v=30';
import {INTRO_SECONDS,GOAL_REPLAY_SECONDS,projectMatch,replayView} from './presentation.js?v=3';
import {PITCH} from './match.js?v=30';
import {joystickVector,mobileViewport,visibleViewport,viewportNeedsReset} from './mobile.js?v=3';
import {loadDream,saveDream,opponent,reward,scout,claim,train,release,xpNeeded,usedPlayers} from './dream.js?v=5';
import {Room,roomCode,cleanCode,safeTeam,snapshot,applySnapshot,applyInput,movementKeys} from './online.js?v=13';
const app=document.querySelector('#app'),KEY='touchline-career-v1';
let installPrompt=null,pendingBackup=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
window.addEventListener('appinstalled',()=>{installPrompt=null;document.documentElement.classList.add('standalone-app')});
document.documentElement.classList.toggle('standalone-app',standalone());
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
let mode='career',dream=loadDream(),dreamTab='team',dreamSlot=null,room=null,roomStatus='',roomJoin='',roomTeam='dream',matchKind='career',rewardSummary=null,onlineDream=false,onlineLast=0,onlineSent=0,remoteInputAt=0,halfAt=0,onlineStartAt=0;
let resetTouch=null,matchSlot=null,matchIncoming=null,matchPanel='team',squadFilter='all',dreamFilter='all';
let difficulty=DEFAULT_DIFFICULTY;try{difficulty=loadDifficulty(localStorage)}catch{}
let transferTier=null,transferTab='active',agentSearch='',agentPosition='all',agentSort='rating',agentLimit=24;
let state=null,page='overview',tierView=0,setupTier=0,selection='0-24',query='',match=null,raf=0,chosenSlot=null,notice='',matchSaved=false;
try{let s=JSON.parse(localStorage.getItem(KEY));if(s?.version===1&&s.teams?.length&&s.calendar?.length)state=s}catch{}
if(state){reprice(state);const tacticsChanged=upgradeTactics(state),auctionChanged=upgradeAuctions(state),contractsChanged=upgradeContracts(state);if(tacticsChanged||auctionChanged||contractsChanged)try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state))}catch{notice='Browser storage unavailable; keep this tab open.'}};
const money=n=>n>=1000?'$'+(n/1000).toFixed(2)+'m':'$'+n+'k';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brand=()=>'<div class="brand"><b class="brand-mark">T</b>TOUCH<span>LINE</span></div>';
const appBrand=()=>'<div class="app-brand-row">'+brand()+'<button class="mobile-app-tools" data-action="app-menu" aria-label="Install app or manage saves">☰ <span>'+(standalone()?'App &amp; saves':'Install app')+'</span></button></div>';
const crest=(c,size='')=>'<span class="crest '+size+'" style="--club:'+c.color+'">'+esc(c.short)+'</span>';
const btn=(label,action,cls='')=>'<button class="btn '+cls+'" data-action="'+action+'">'+label+'</button>';
const readClub=()=>club(state);
const setDifficulty=name=>{difficulty=name;try{saveDifficulty(localStorage,name)}catch{}};
const difficultyPicker=()=>'<div class="difficulty-picker"><div class="difficulty-label">Match difficulty</div><div class="difficulty-options" role="group" aria-label="Match difficulty">'+Object.keys(DIFFICULTIES).map(name=>'<button type="button" data-action="difficulty:'+name+'" aria-pressed="'+(name===difficulty)+'" class="'+(difficulty===name?'active':'')+'">'+name+'</button>').join('')+'</div><small>'+DIFFICULTIES[difficulty].description+'</small></div>';

const modeNav=()=>'<div class="mode-nav">'+[['career','Career'],['dream','Dream Squad'],['online','Online rooms']].map(([id,n])=>'<button class="'+(mode===id?'active':'')+'" data-action="mode:'+id+'">'+n+'</button>').join('')+'</div>';
const tierTabs=(selected,action)=>'<div class="tabs">'+TIERS.map((t,i)=>'<button class="'+(selected===i?'active':'')+'" data-action="'+action+':'+i+'">'+t+'</button>').join('')+'</div>';
const headings={overview:'Club overview',squad:'Squad & tactics',table:'League standings',fixtures:'Match calendar',academy:'Youth academy',transfers:'Transfer market',contracts:'Contracts',history:'Career history'};
const navs=[['overview','⌂','Clubhouse'],['squad','▣','Squad'],['table','≡','Standings'],['fixtures','▤','Fixtures'],['transfers','⇄','Transfers'],['academy','☆','Academy'],['history','◷','History']];
function shell(content){
 let c=readClub();return '<div class="layout"><aside class="sidebar">'+appBrand()+modeNav()+'<div class="club-panel">'+crest(c)+'<div><div class="club-name">'+esc(c.name)+'</div><small>'+TIERS[c.tier]+'</small></div></div><nav class="nav">'+navs.map(([id,s,l])=>'<button data-action="nav:'+id+'" class="'+(page===id?'active':'')+'"><span class="sym">'+s+'</span><span>'+l+'</span></button>').join('')+'<button class="mobile-more '+(['table','academy','history'].includes(page)?'active':'')+'" data-action="nav-more"><span class="sym">···</span><span>More</span></button></nav><div class="bottom">'+btn('New career','reset','secondary small')+'</div><div class="sidebar-footer">Original football career game<br>v0.3 · Offline save</div></aside><main class="main"><div class="topbar"><div><div class="eyebrow">Season '+state.season+' / '+headings[page]+'</div><h2>'+esc(c.name)+'</h2></div><div class="stats-inline"><span class="tag">Week '+Math.min(state.week+1,maxWeeks(state))+'</span><span class="tag good"><strong>'+money(c.budget)+'</strong></span></div></div>'+(notice?'<div class="notice">'+esc(notice)+'</div>':'')+content+'</main></div>';
}
function setup(){
 let options=clubs(),selected=options.find(c=>c.id===selection);
 app.innerHTML='<main class="setup">'+appBrand()+modeNav()+'<section class="setup-head"><div><div class="eyebrow">American soccer career</div><h1>Build your<br><span style="color:var(--green)">football legacy.</span></h1><p>Take control of a club. Play 11v11, build a squad and climb a connected three-division league pyramid.</p></div><div class="tag good">67 playable clubs</div></section><div class="toolbar">'+tierTabs(setupTier,'setup-tier')+'<input class="search" placeholder="Search clubs" id="club-search" value="'+esc(query)+'"></div><div class="club-grid" id="club-grid">'+setupCards(options)+'</div><div class="setup-footer"><div><div class="eyebrow">Selected club</div><strong>'+esc(selected.name)+'</strong> <small>'+TIERS[selected.tier]+'</small></div>'+btn('Start career  →','start')+'</div><p class="muted" style="font-size:11px;margin:12px 0">v0.3 · Fictional promotion rules and generated rosters. Not affiliated with MLS, USL or any club.</p></main>';
 document.querySelector('#club-search').addEventListener('input',e=>{query=e.target.value;document.querySelector('#club-grid').innerHTML=setupCards(options)})
}
function setupCards(options){return options.filter(c=>(query?c.name.toLowerCase().includes(query.toLowerCase()):c.tier===setupTier)).map(c=>'<button data-action="club:'+c.id+'" class="club-select '+(selection===c.id?'selected':'')+'">'+crest(c)+'<div><div class="club-name">'+esc(c.name)+'</div><small>'+TIERS[c.tier]+' · '+Math.round(teamPower(c))+' OVR</small></div></button>').join('')||'<p class="muted">No matching clubs.</p>'}
function fixtureDisplay(f){
 const h=club(state,f.home),a=club(state,f.away);
 return '<div class="fixture-card"><div class="eyebrow">'+TIERS[readClub().tier]+' · Matchday '+(readClub().played+1)+'</div><div class="versus"><div class="side">'+crest(h,'big')+esc(h.name)+'</div><b>VS</b><div class="side">'+crest(a,'big')+esc(a.name)+'</div></div><small>'+ (h.id===state.user?'Home match':'Away match')+' · '+Math.round(teamPower(h))+' / '+Math.round(teamPower(a))+' OVR</small><div class="fixture-styles"><span>'+esc(h.tactic)+'</span><span>'+esc(a.tactic)+'</span></div></div>';
}
function stats(c){let rank=table(state,c.tier).indexOf(c)+1;return '<div class="grid4">'+[['League position','#'+rank,'of '+table(state,c.tier).length+' clubs'],['League points',c.pts,c.w+'W · '+c.d+'D · '+c.l+'L'],['Squad rating',Math.round(teamPower(c)),'Starting XI'],['Goal difference',(c.gf-c.ga>0?'+':'')+(c.gf-c.ga),c.gf+' scored · '+c.ga+' conceded']].map(([label,value,sub])=>'<div class="stat"><div class="eyebrow">'+label+'</div><strong>'+value+'</strong><small>'+sub+'</small></div>').join('')+'</div>'}
function tableHtml(tier,compact=false){
 let rows=table(state,tier),u=readClub();if(compact){let ix=rows.indexOf(u),start=Math.max(0,Math.min(ix-2,rows.length-6));rows=rows.slice(start,start+6)}
 let full=table(state,tier);return '<div class="table-wrap"><table><thead><tr><th>#</th><th>Club</th><th>P</th><th>W</th><th>D</th><th>L</th>'+(!compact?'<th>GF</th><th>GA</th>':'')+'<th>GD</th><th>Pts</th></tr></thead><tbody>'+rows.map(c=>{let rank=full.indexOf(c)+1;return '<tr class="'+(c.id===state.user?'highlight ':'')+(tier>0&&rank<=3?'zone-up':tier<2&&rank>full.length-3?'zone-down':'')+'"><td>'+rank+'</td><td class="club-cell">'+crest(c,'sm')+esc(compact?c.short:c.name)+'</td><td>'+c.played+'</td><td>'+c.w+'</td><td>'+c.d+'</td><td>'+c.l+'</td>'+(!compact?'<td>'+c.gf+'</td><td>'+c.ga+'</td>':'')+'<td>'+(c.gf-c.ga)+'</td><td><strong>'+c.pts+'</strong></td></tr>'}).join('')+'</tbody></table></div>';
}
function contractChip(p){
 const urgent=p.contractEnd<=state.season;
 return '<span class="contract-chip '+(urgent?'expiring':p.contractEnd===state.season+1?'soon':'')+'">'+(urgent?'Expires this season':'Through '+p.contractEnd)+'</span>';
}
function contractAlert(){
 const expiring=expiringPlayers(state);
 return expiring.length?'<section class="card contract-alert"><div><strong>'+expiring.length+' contract'+(expiring.length===1?'':'s')+' expiring at season end</strong><small>Renew them or they become free agents.</small></div>'+btn('Manage contracts','nav:contracts','secondary small')+'</section>':'';
}
function overview(){
 let c=readClub(),f=nextFixture(state),finished=state.week>=maxWeeks(state),remaining=maxWeeks(state)-state.week;
 const open=state.auctions.filter(l=>l.tier===c.tier).length,pending=pendingSignings(state),summary=finished?'':'<section class="auction-summary card"><div><h3>Weekly transfer auctions</h3><small>'+open+' prospect'+(open===1?'':'s')+' available · '+(pending?pending+' leading bid'+(pending===1?'':'s'):'Bids close when you advance the week')+'</small></div>'+btn('View auctions','nav:transfers','secondary small')+'</section>';
 return '<section class="hero"><div><div class="eyebrow">'+(finished?'Final whistle':'The next chapter')+'</div><h1>'+(finished?'Season<br>complete.':f?'Matchday<br>'+String(c.played+1).padStart(2,'0')+'.':'Rest week.')+'</h1><p>'+(finished?'The standings are final. Review the table and begin your next season.':f?'Your starting XI is ready. Take the pitch, or simulate the result and manage your club.':'No fixture this week. Advance the calendar while the other divisions finish their rounds.')+'</p>'+(f&&!finished?difficultyPicker():'')+'<div class="actions">'+(finished?btn('Begin new season →','rollover'):f?btn('▶ Play match','play')+btn('Simulate','sim','secondary'):btn('Advance week','sim')+(remaining>1?btn('Advance to next match','skip','secondary'):'') )+'</div></div>'+(f?fixtureDisplay(f):'<div class="fixture-card"><div class="eyebrow">'+TIERS[c.tier]+'</div><div class="versus"><div class="side">'+crest(c,'big')+esc(c.name)+'</div></div><h3>'+c.pts+' points</h3><small>'+c.played+' matches played</small></div>')+'</section>'+contractAlert()+summary+stats(c)+'<div class="two"><section class="card"><div class="card-header"><h2>League table</h2>'+btn('Full table','nav:table','secondary small')+'</div>'+tableHtml(c.tier,true)+'</section><section class="card"><div class="card-header"><h2>Club news</h2><span class="tag">Latest</span></div>'+state.news.slice(0,6).map(n=>'<div class="line"><span>'+esc(n)+'</span></div>').join('')+'</section></div>';
}
const slots={
 '4-3-3':[[.5,.89],[.12,.68],[.38,.73],[.62,.73],[.88,.68],[.22,.46],[.5,.55],[.78,.46],[.12,.2],[.5,.14],[.88,.2]],
 '4-4-2':[[.5,.89],[.12,.69],[.38,.74],[.62,.74],[.88,.69],[.12,.43],[.38,.45],[.62,.45],[.88,.43],[.33,.17],[.67,.17]],
 '3-5-2':[[.5,.89],[.23,.72],[.5,.75],[.77,.72],[.08,.42],[.29,.44],[.5,.54],[.71,.44],[.92,.42],[.33,.17],[.67,.17]],
 '4-2-3-1':[[.5,.89],[.12,.69],[.38,.74],[.62,.74],[.88,.69],[.35,.53],[.65,.53],[.15,.30],[.5,.32],[.85,.30],[.5,.13]]
};
const tacticOptions=chosen=>Object.keys(TACTICS).map(t=>'<option '+(t===chosen?'selected':'')+'>'+t+'</option>').join('');
const shapeOptions=chosen=>Object.keys(FORMATIONS).map(f=>'<option '+(f===chosen?'selected':'')+'>'+f+'</option>').join('');
const playerSubtitle=p=>'<small class="player-subtitle">'+p.ovr+' OVR · '+p.pos+(p.age?' · Age '+p.age:'')+'</small>';
const energyBar=p=>'<span class="fitness-bar" aria-label="'+Math.round(p.energy)+' percent energy"><i style="width:'+Math.round(p.energy)+'%;background:'+(p.energy<42?'#f18d85':p.energy<70?'#f0ce79':'#b6e989')+'"></i></span>';
function pitchSheet(xi,formation,selected,action,live=false){
 return '<div class="pitch team-pitch"><div class="circle"></div>'+xi.map((p,i)=>{
  const fit=positionFit(p,p.slot),surname=p.name.split(' ').at(-1);
  return '<button class="slot team-slot '+(selected===i?'selected ':'')+(fit===0?'out-of-position':'')+'" aria-label="'+p.slot+' '+esc(p.name)+', '+p.ovr+' OVR'+(live?', '+Math.round(p.energy)+' percent energy':'')+'" aria-pressed="'+(selected===i)+'" style="left:'+Math.max(.105,Math.min(.895,slots[formation][i][0]))*100+'%;top:'+slots[formation][i][1]*100+'%" data-action="'+action+':'+i+'"><span class="slot-role">'+p.slot+(fit===0?' !':'')+'</span><span class="slot-name">'+esc(surname)+'</span><span class="slot-rating">'+p.ovr+' OVR</span>'+(live?energyBar(p):'')+'</button>';
 }).join('')+'</div>';
}
function squadEditor(c,selectedIndex,kind,filter){
 const xi=lineup(c),selected=xi[selectedIndex],ids=new Set(xi.map(p=>p.id)),prefix=kind==='dream'?'dream-':'',formationId=prefix+'formation',tacticId=prefix+'tactic';
 const detailAction=kind==='dream'?'dream-details':'player';
 const visible=[...c.squad].filter(p=>(filter==='all'||(filter==='xi'?ids.has(p.id):!ids.has(p.id)))&&(!selected||canPlay(p,selected.slot)));
 visible.sort((a,b)=>selected?positionFit(b,selected.slot)-positionFit(a,selected.slot)||b.ovr-a.ovr:Number(ids.has(b.id))-Number(ids.has(a.id))||b.ovr-a.ovr);
 let roster=visible.map(p=>{
  const starter=ids.has(p.id),isSelected=selected?.id===p.id;
  return '<div class="roster-row '+(isSelected?'selected':'')+'"><button class="roster-player" data-action="'+(selected&&!isSelected?prefix+'replace:'+p.id:!selected&&starter?prefix+'slot:'+xi.findIndex(q=>q.id===p.id):detailAction+':'+p.id)+'"><div class="roster-number">'+p.number+'</div><div class="roster-text"><strong>'+esc(p.name)+'</strong>'+playerSubtitle(p)+(kind==='career'?contractChip(p):'')+'<small class="roster-fit">'+(selected?fitLabel(p,selected.slot):starter?'Starting XI · '+xi.find(q=>q.id===p.id).slot:'Reserve')+'</small></div>'+(selected&&!isSelected?'<span class="roster-action">'+(starter?'Swap':'Start')+'</span>':isSelected?'<span class="roster-action">Selected</span>':'')+'</button>'+btn('Details',detailAction+':'+p.id,'secondary small roster-details')+'</div>';
 }).join('')||'<p class="muted roster-empty">No eligible players in this list.</p>';
 return '<div class="squad-manager"><section class="card lineup-card"><div class="card-header"><div><h2>Starting XI</h2><small>'+Math.round(teamPower(c))+' OVR · '+xi.length+' players</small></div>'+btn('Best XI',prefix+'auto','secondary small')+'</div><div class="formation-controls"><label>Formation<select id="'+formationId+'" aria-label="Formation">'+shapeOptions(c.formation)+'</select></label><label>Playing style<select id="'+tacticId+'" aria-label="Playing style">'+tacticOptions(c.tactic)+'</select></label></div><p class="tactic-description">'+esc(tacticProfile(c.tactic).description)+'</p>'+pitchSheet(xi,c.formation,selectedIndex,prefix+'slot')+'<div class="selection-hint">'+(selected?'<div><strong>'+esc(selected.name)+'</strong>'+playerSubtitle(selected)+'</div>'+btn('Cancel',prefix+'slot:'+selectedIndex,'secondary small'):'<span>Tap a position, then a teammate to swap or a reserve to start.</span>')+'</div></section><section class="card roster-card"><div class="card-header"><div><h2>'+(selected?'Choose for '+selected.slot:'Squad')+'</h2><small>'+(selected?'Natural positions appear first':c.squad.length+' players')+'</small></div></div><div class="roster-tabs">'+[['all','All'],['xi','Starting XI'],['bench','Bench']].map(([id,label])=>'<button class="'+(filter===id?'active':'')+'" data-action="'+prefix+'filter:'+id+'">'+label+'</button>').join('')+'</div><div class="roster-list">'+roster+'</div></section></div>';
}
function squad(){return '<div class="toolbar"><div><h1 class="squad-title">Squad & tactics</h1><small>Manage your lineup and playing style.</small></div>'+btn('Contracts · '+expiringPlayers(state).length+' expiring','nav:contracts','secondary')+'</div>'+squadEditor(readClub(),chosenSlot,'career',squadFilter)}
function contracts(){
 const c=readClub(),list=[...c.squad].sort((a,b)=>a.contractEnd-b.contractEnd||b.ovr-a.ovr),expired=expiringPlayers(state);
 return '<div class="toolbar"><div><h1>Contracts</h1><small>Season '+state.season+' · Agreements expire at season end</small></div>'+btn('Back to squad','nav:squad','secondary small')+'</div>'+
 '<div class="contract-summary"><div class="card"><small>Expiring this season</small><strong class="contract-warning">'+expired.length+'</strong></div><div class="card"><small>Expiring next season</small><strong>'+list.filter(p=>p.contractEnd===state.season+1).length+'</strong></div><div class="card"><small>Available funds</small><strong>'+money(c.budget-auctionReserved(state))+'</strong></div></div>'+
 '<section class="card contract-list"><div class="card-header"><h2>Senior squad</h2><small>'+list.length+' players</small></div>'+list.map(p=>'<div class="contract-row"><div class="portrait">'+p.pos+'</div><div class="contract-player"><strong>'+esc(p.name)+'</strong>'+playerSubtitle(p)+contractChip(p)+'</div><div class="contract-end"><small>Expiry</small><strong>'+p.contractEnd+'</strong></div>'+(p.contractEnd<=state.season+1?btn('Renew','renew:'+p.id,'small'):'<button class="btn secondary small" disabled>Under contract</button>')+'</div>').join('')+'</section>';
}
function contractDialog(p,free=false,entry=null){
 const c=readClub(),available=c.budget-auctionReserved(state);
 const offers=[1,2,3,4].map(years=>contractOffer(p,state.season,years,free)).filter(Boolean);
 const body='<div class="contract-dialog-player"><div class="portrait">'+p.pos+'</div><div><strong>'+esc(p.name)+'</strong>'+playerSubtitle(p)+(free?'<small>Former club: '+esc(club(state,entry.formerClub)?.name||'Unattached')+'</small>':contractChip(p))+'</div></div><p>'+(free?'No transfer fee. Choose a deal and pay the signing bonus.':'Extend the player’s contract and prevent a departure.')+'</p><div class="contract-offers">'+offers.map(o=>'<button class="contract-offer" data-action="'+(free?'sign-agent':'confirm-renew')+':'+p.id+':'+o.years+'" '+(o.signingFee>available||free&&c.squad.length+pendingSignings(state)>=32?'disabled':'')+'><div><strong>Until end of '+o.end+'</strong><small>'+o.years+' season'+(o.years===1?'':'s')+' '+(free?'deal':'extension')+'</small></div><div><small>Signing bonus</small><b>'+money(o.signingFee)+'</b><small>Salary '+money(o.wage)+'/wk (info)</small></div><span class="contract-offer-cta">'+(free?'Sign':'Renew')+'</span></button>').join('')+'</div><p><small>Signing bonus comes from available transfer funds ('+money(available)+'). Salary remains informational in this game.</small></p>';
 modal(free?'Sign free agent':'Renew contract',body,btn('Cancel','close','secondary'));
}
function agentResults(){
 const list=state.freeAgents.filter(e=>(agentPosition==='all'||e.player.pos===agentPosition)&&(!agentSearch||[e.player.name,club(state,e.formerClub)?.name||''].some(s=>s.toLowerCase().includes(agentSearch.toLowerCase()))));
 list.sort((a,b)=>agentSort==='young'?a.player.age-b.player.age||b.player.ovr-a.player.ovr:agentSort==='recent'?b.releasedSeason-a.releasedSeason||b.player.ovr-a.player.ovr:b.player.ovr-a.player.ovr||a.player.age-b.player.age);
 const c=readClub();
 return '<div class="agent-count"><strong>'+list.length+' available</strong><small>Showing '+Math.min(agentLimit,list.length)+'</small></div>'+(list.length?'<div class="agent-grid">'+list.slice(0,agentLimit).map(e=>{const p=e.player,former=club(state,e.formerClub),offer=contractOffer(p,state.season,1,true);return '<article class="card free-agent"><div class="agent-former">'+(former?crest(former,'sm'):'')+'<div><small>Former club</small><strong>'+esc(former?.name||'Unattached')+'</strong></div><span class="tag agent-tag">FREE</span></div><div class="player-top"><div class="portrait">'+p.pos+'</div><div><h3>'+esc(p.name)+'</h3>'+playerSubtitle(p)+'</div><span class="rating">'+p.ovr+'</span></div><div class="attributes">'+[['PAC',p.pace],['PAS',p.pass],['SHO',p.shot],['DEF',p.def],['STA',p.stamina]].map(([k,v])=>'<span>'+k+'<strong>'+v+'</strong></span>').join('')+'</div><div class="agent-bottom"><div><small>Bonus from</small><b>'+money(offer.signingFee)+'</b></div>'+btn('Offer contract','free-agent:'+p.id,'small')+'</div><small>'+esc(e.reason)+' · '+e.releasedSeason+'</small></article>'}).join('')+'</div>':'<section class="card"><h3>No matching free agents</h3><p>Released players enter the market when their contracts expire. More may arrive as clubs change their squads.</p></section>')+(list.length>agentLimit?'<div class="agent-more">'+btn('Show more','agents-more','secondary')+'</div>':'');
}
function freeAgency(){
 return '<section class="card free-agency-intro"><div><h2>Free agents</h2><small>Sign released players from any division. No transfer fee — just a contract signing bonus.</small></div><span class="tag good">'+state.freeAgents.length+' players</span></section><div class="agent-filters"><input class="search" id="agent-search" placeholder="Search name or former club" aria-label="Search free agents" value="'+esc(agentSearch)+'"><select id="agent-position" aria-label="Filter by position">'+['all','GK','CB','LB','RB','DM','CM','AM','LM','RM','LW','RW','ST'].map(p=>'<option value="'+p+'" '+(agentPosition===p?'selected':'')+'>'+(p==='all'?'All positions':p)+'</option>').join('')+'</select><select id="agent-sort" aria-label="Sort free agents">'+[['rating','Highest OVR'],['young','Youngest'],['recent','Recently released']].map(([id,label])=>'<option value="'+id+'" '+(agentSort===id?'selected':'')+'>'+label+'</option>').join('')+'</select></div><div id="agent-results">'+agentResults()+'</div>';
}
function standings(){return '<div class="toolbar"><h1 style="font-size:46px">League standings</h1>'+tierTabs(tierView,'tier')+'</div><div class="card"><div class="card-header"><h2>'+TIERS[tierView]+'</h2><span class="tag">'+state.season+' season</span></div>'+tableHtml(tierView)+'<div class="line"><span class="muted">'+(tierView>0?'▲ Top 3 promoted. ':'')+(tierView<2?'▼ Bottom 3 relegated.':'Bottom division: no relegation.')+' Tiebreakers: points, goal difference, goals scored.</span></div></div>'}
function calendar(){
 let c=readClub(),rounds=state.calendar[c.tier],all=rounds.flatMap((r,i)=>r.filter(f=>f.home===state.user||f.away===state.user).map(f=>({...f,week:i})));
 return '<div class="toolbar"><h1 style="font-size:46px">Match calendar</h1><span class="tag">'+all.length+' league matches</span></div><div class="card"><div class="table-wrap"><table><thead><tr><th>Week</th><th>Opponent</th><th>Venue</th><th>Score</th><th>Result</th></tr></thead><tbody>'+all.map(f=>{let h=f.home===state.user,o=club(state,h?f.away:f.home),res=f.result?(h?f.result:[...f.result].reverse()):null;return '<tr class="'+(f.week===state.week?'highlight':'')+'"><td>'+String(f.week+1).padStart(2,'0')+'</td><td class="club-cell">'+crest(o,'sm')+esc(o.name)+'</td><td>'+(h?'Home':'Away')+'</td><td>'+(res?res.join(' – '):'—')+'</td><td>'+(res?'<span style="color:'+(res[0]>res[1]?'var(--green)':res[0]<res[1]?'var(--red)':'var(--muted)')+'">'+(res[0]>res[1]?'WIN':res[0]<res[1]?'LOSS':'DRAW')+'</span>':f.week===state.week?'Next':'Scheduled')+'</td></tr>'}).join('')+'</tbody></table></div></div>';
}
function forecast(){
 const g=funding(state);
 return '<section class="card" style="margin-bottom:18px"><div class="line"><h3>'+(state.season+1)+' projected allocation</h3><strong>+'+money(g.total)+'</strong></div><p>Division '+money(g.base)+' · Career growth '+money(g.growth)+' · Finish bonus '+money(g.bonus)+'</p><small>Based on current standings. Unspent funds carry over. Annual growth adds 5% of the division payment per season, up to 50%.</small>'+(state.lastGrant?'<p>Received this season · '+money(state.lastGrant.total)+'</p>':'')+'</section>';
}
function academy(){
 const c=readClub(),list=academyPlayers(state),left=maxWeeks(state)-state.week;
 return '<div class="toolbar"><h2>Youth academy</h2><span class="tag good">Senior squad '+c.squad.length+'/32</span></div>'+
 '<section class="card" style="margin-bottom:18px"><p>Players gain 1 OVR every eight weeks until they reach their potential. After promotion they gain up to 2 OVR per season through age 24.</p><small>Promote 18-year-olds before the season ends. Up to four recruits join each season, with room for 12. '+(left>=8-state.week%8?'Next training in '+(8-state.week%8)+' weeks.':'Training resumes next season.')+'</small></section>'+
 '<div class="market-grid">'+list.map(p=>'<section class="card market-player"><div class="player-top"><div class="portrait">'+p.pos+'</div><div><h3>'+esc(p.name)+'</h3>'+playerSubtitle(p)+'</div><span class="rating" style="margin-left:auto">'+p.ovr+'</span></div><div class="line"><span>Potential</span><strong>'+p.potential+' OVR</strong></div><progress style="width:100%;accent-color:var(--green)" value="'+p.ovr+'" max="'+p.potential+'"></progress><p>Growth +'+(p.ovr-p.entry)+' OVR'+(p.age===18?' · Final season':'')+'</p><button class="btn" data-action="promote:'+p.id+'" '+(c.squad.length+pendingSignings(state)>=32?'disabled':'')+'>'+(c.squad.length+pendingSignings(state)>=32?'No available squad space':'Promote for free')+'</button></section>').join('')+'</div>'+(list.length?'':'New recruits arrive next season.');
}
const auctionMoney=n=>'$'+Number(n).toLocaleString('en-US')+'k';
function auctionCard(lot,ownTier){
 const c=readClub(),p=lot.player,status=auctionStatus(lot),leader=status.leader?club(state,status.leader):null,leading=leader?.id===c.id;
 const available=c.budget-auctionReserved(state,lot.id),ownMax=lot.bids.find(b=>b.clubId===c.id)?.max;
 const full=c.squad.length+pendingSignings(state,lot.id)>=32;
 const canBid=ownTier&&!leading&&!full&&available>=status.next;
 const buttonText=!ownTier?'Different division':leading?'Your club leads':full?'No squad space':available<status.next?'Insufficient available funds':'Place max bid';
 const position=c.squad.filter(q=>q.pos===p.pos).sort((a,b)=>b.ovr-a.ovr)[0];
 return '<article class="card auction-card"><div class="auction-card-top"><small>Est. value '+money(p.fee)+'</small><span class="tag '+(leading?'good':'')+'">'+(leading?'Leading':ownMax?'Outbid':status.count?status.count+' bidders':'No bids')+'</span></div><div class="player-top"><div class="portrait">'+p.pos+'</div><div><h3>'+esc(p.name)+'</h3>'+playerSubtitle(p)+'</div><span class="rating">'+p.ovr+'</span></div><div class="attributes">'+[['PAC',p.pace],['PAS',p.pass],['SHO',p.shot],['DEF',p.def],['STA',p.stamina]].map(([k,v])=>'<span>'+k+'<strong>'+v+'</strong></span>').join('')+'</div>'+(ownTier?'<small class="auction-squad-fit">'+(position?'Your best '+p.pos+': '+position.ovr+' OVR':'No natural '+p.pos+' in your squad')+'</small>':'')+'<div class="auction-price"><div><small>'+(leader?'Current bid':'Opening price')+'</small><strong>'+money(status.price)+'</strong></div>'+(leader?'<div><small>Opening price</small><b>'+money(lot.start)+'</b></div>':'')+'</div><div class="auction-leader">'+(leader?crest(leader,'sm')+'<div><small>Leading club</small><strong>'+esc(leader.name)+'</strong></div>':'<div><small>No bids placed yet</small><strong>Be the first bidder</strong></div>')+'</div>'+(leading?'<div class="auction-winning">Your max bid '+auctionMoney(ownMax)+' is reserved. You pay '+auctionMoney(status.price)+' if you win at the deadline.</div>':ownTier?'<form class="auction-bid-form" data-auction-bid="'+lot.id+'"><label for="bid-'+lot.id+'">Max bid ($k)</label><div class="auction-input-row"><input id="bid-'+lot.id+'" name="maximum" type="number" inputmode="numeric" min="'+status.next+'" max="'+Math.max(status.next,available)+'" step="1" value="'+status.next+'" '+(!canBid?'disabled':'')+' required><button class="btn" type="submit" '+(!canBid?'disabled':'')+'>'+buttonText+'</button></div><small>Next bid '+auctionMoney(status.next)+(ownMax?' · Your last max '+auctionMoney(ownMax):'')+'</small></form>':'<small class="auction-squad-fit">Only clubs in '+TIERS[lot.tier]+' can bid.</small>')+'<details class="auction-activity"><summary>Bid activity ('+status.count+')</summary>'+(status.activity.length?status.activity.map(b=>{const rival=club(state,b.clubId);return '<div class="auction-activity-row">'+crest(rival,'sm')+'<span>'+esc(rival.name)+(b.clubId===status.leader?' <small>· leading</small>':'')+'</span><b>'+money(b.amount)+'</b></div>'}).join(''):'<small>No bids yet.</small>')+'</details></article>';
}
function auctionResults(tier){
 const rows=state.auctionHistory.filter(r=>r.tier===tier).slice(0,30);
 return '<section class="card auction-results"><div class="card-header"><h2>Recent auction results</h2><small>Latest '+rows.length+'</small></div>'+(rows.length?rows.map(r=>{const winner=r.winner?club(state,r.winner):null;return '<div class="auction-result-row"><div class="portrait">'+r.player.pos+'</div><div><strong>'+esc(r.player.name)+'</strong>'+playerSubtitle(r.player)+'<small>'+r.season+' · Week '+(r.week+1)+'</small></div><div class="auction-result-club">'+(winner?crest(winner,'sm')+'<span>'+esc(winner.name)+(r.userBid&&winner.id!==state.user?' · Outbid':'')+'</span>':'<span>Unsigned</span>')+'</div><strong class="'+(r.winner===state.user?'auction-green':'')+'">'+(winner?money(r.price):'—')+'</strong></div>'}).join(''):'<p class="muted">The first auctions will finish when you advance the week.</p>')+'</section>';
}
function auctionFinances(tier){
 const rows=state.teams.filter(c=>c.tier===tier).sort((a,b)=>b.budget-a.budget);
 return '<section class="card"><div class="card-header"><h2>Club transfer budgets</h2><small>Fictional game finances</small></div><div class="table-wrap"><table><thead><tr><th>Club</th><th>Squad OVR</th><th>Players</th><th>Budget</th></tr></thead><tbody>'+rows.map(c=>'<tr class="'+(c.id===state.user?'highlight':'')+'"><td class="club-cell">'+crest(c,'sm')+esc(c.name)+'</td><td>'+Math.round(teamPower(c))+'</td><td>'+c.squad.length+'</td><td><strong>'+money(c.budget)+'</strong></td></tr>').join('')+'</tbody></table></div></section>'+(tier===readClub().tier?forecast():'');
}
function market(){
 const c=readClub(),tier=transferTier??c.tier,lots=state.auctions.filter(l=>l.tier===tier),reserved=auctionReserved(state),pending=pendingSignings(state);
 const header='<div class="toolbar auction-toolbar"><div><h1>Transfer market</h1><small>Season '+state.season+' · Week '+Math.min(state.week+1,maxWeeks(state))+'</small></div><span class="tag good">'+(state.week>=maxWeeks(state)?'Season complete':'Closes at end of week')+'</span></div>';
 const budget='<section class="auction-wallet card"><div><small>Total budget</small><strong>'+money(c.budget)+'</strong></div><div><small>Reserved bids</small><strong>'+money(reserved)+'</strong></div><div><small>Available to bid</small><strong class="auction-green">'+money(c.budget-reserved)+'</strong></div><div><small>Squad space</small><strong>'+Math.max(0,32-c.squad.length-pending)+'</strong></div></section>';
 const tabs='<div class="auction-filters">'+(transferTab==='free'?'':tierTabs(tier,'auction-tier'))+'<div class="roster-tabs auction-tabs">'+[['active','Weekly auctions'],['free','Free agents ('+state.freeAgents.length+')'],['results','Results'],['finances','Club budgets']].map(([id,label])=>'<button class="'+(transferTab===id?'active':'')+'" data-action="auction-tab:'+id+'">'+label+'</button>').join('')+'</div></div>';
 const content=transferTab==='free'?freeAgency():transferTab==='results'?auctionResults(tier):transferTab==='finances'?auctionFinances(tier):'<div class="auction-help">'+(tier===c.tier?'Set the most you are willing to pay. Your club automatically bids only as much as needed to lead. The winner signs when you advance the week.':'Viewing '+TIERS[tier]+' auctions. Your club can only bid in '+TIERS[c.tier]+'.')+'</div>'+(lots.length?'<div class="auction-grid">'+lots.map(l=>auctionCard(l,tier===c.tier)).join('')+'</div>':'<section class="card"><h3>Auctions closed</h3><p>The next batch arrives at the start of the new season.</p></section>');
 return header+budget+tabs+content;
}
function history(){return '<div class="toolbar"><h1 style="font-size:46px">Career history</h1>'+btn('New career','reset','secondary small')+'</div><div class="card">'+(state.history.length?state.history.map(h=>'<div class="line"><div><h3>'+h.year+' · '+TIERS[h.tier]+'</h3><small>MLS champion: '+esc(h.champion)+'</small></div><strong>#'+h.rank+' · '+h.pts+' pts</strong></div>').join(''):'<h2>Make history.</h2><p class="muted" style="margin-top:12px">Your completed seasons, final positions and champions will appear here.</p>')+'</div>'}
function render(){if(mode==='dream'){renderDream();return}if(mode==='online'){renderOnline();return}if(!state){setup();return}app.innerHTML=shell(({overview,squad,table:standings,fixtures:calendar,transfers:market,contracts,academy,history}[page]||overview)());if(page==='squad'){document.querySelector('#formation').onchange=e=>{reshapeLineup(readClub(),e.target.value);chosenSlot=null;save();render()};document.querySelector('#tactic').onchange=e=>{readClub().tactic=e.target.value;save();render()}}if(page==='transfers'&&transferTab==='free'){
 const refresh=()=>{agentLimit=24;document.querySelector('#agent-results').innerHTML=agentResults()};
 document.querySelector('#agent-search').oninput=e=>{agentSearch=e.target.value;refresh()};
 document.querySelector('#agent-position').onchange=e=>{agentPosition=e.target.value;refresh()};
 document.querySelector('#agent-sort').onchange=e=>{agentSort=e.target.value;refresh()};
 }}
function modal(title,body,actions){let old=document.querySelector('.modal-back');if(old)old.remove();let el=document.createElement('div');el.className='modal-back';el.innerHTML='<div class="modal" role="dialog" aria-modal="true"><h2>'+title+'</h2>'+body+'<div class="actions">'+actions+'</div></div>';app.append(el)}
function openAppMenu(){
 const already=standalone(),iphone=/iPhone|iPad|iPod/.test(navigator.userAgent);
 const guide=already?'<p class="app-installed">Touchline is running as a home-screen app.</p>':iphone?'<p>Open this site in Safari. Tap Share, then Add to Home Screen, enable Open as Web App and tap Add. Launch Touchline from its new icon.</p>':'<p>Open Touchline in your phone browser and choose Add to Home Screen or Install app from its menu.</p>';
 modal('App &amp; saves',guide+(!already&&installPrompt?'<div class="app-menu-actions">'+btn('Install Touchline','install-app')+'</div>':'')+'<div class="save-tools"><h3>Transfer your save</h3><p>Some browsers keep home-screen app saves separate. Export before installing, then import in the app if your progress is missing.</p><div class="app-menu-actions">'+btn('Export saves','export-save','secondary')+'<label class="btn secondary import-label" for="import-save-file">Import saves</label><input type="file" id="import-save-file" accept=".json,application/json" hidden></div></div>',btn('Close','close','secondary'));
 const file=document.querySelector('#import-save-file');
 file.onchange=async()=>{
  const chosen=file.files?.[0];if(!chosen)return;
  try{
   if(chosen.size>MAX_BACKUP_BYTES)throw Error('Backup is too large.');
   pendingBackup=readBackup(await chosen.text());
   modal('Restore saved progress?','<p>This will replace the saved modes included in this backup.</p><p>'+(pendingBackup.career?'Career: '+esc(club(pendingBackup.career).name)+' · Season '+pendingBackup.career.season+' · Week '+(pendingBackup.career.week+1)+'<br>':'')+(pendingBackup.dream?'Dream Squad: '+esc(pendingBackup.dream.club.name)+' · '+pendingBackup.dream.matches+' matches':'')+'</p>',btn('Cancel','cancel-restore','secondary')+btn('Restore saves','confirm-restore'));
  }catch(e){pendingBackup=null;modal('Invalid backup','<p>Choose a Touchline save file exported from the game. Your current progress is unchanged.</p>',btn('Back','app-menu','secondary'))}
 };
}
async function exportSaves(){
 try{
  const file=new File([makeBackup(state,dream,difficulty)],'touchline-save.json',{type:'application/json'});
  if(typeof navigator.share==='function'&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'Touchline save'});return}
  const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }catch(e){if(e.name!=='AbortError')modal('Save export unavailable','<p>Try opening Touchline directly in Safari, then export again.</p>',btn('Back','app-menu','secondary'))}
}
function handle(action){
 let [a,v,value]=action.split(':');notice='';
 if(a==='app-menu'&&!match){pendingBackup=null;openAppMenu();return}
 if(a==='install-app'&&!match&&installPrompt){const prompt=installPrompt;installPrompt=null;prompt.prompt().then(()=>prompt.userChoice).then(()=>openAppMenu()).catch(()=>openAppMenu());return}
 if(a==='export-save'&&!match){exportSaves();return}
 if(a==='cancel-restore'){pendingBackup=null;openAppMenu();return}
 if(a==='confirm-restore'&&!match&&pendingBackup){
  try{const data=pendingBackup;if(data.career){reprice(data.career);upgradeTactics(data.career);upgradeAuctions(data.career);upgradeContracts(data.career)}writeBackup(localStorage,data);
   if(data.career)state=data.career;if(data.dream)dream=data.dream;difficulty=data.difficulty;
   pendingBackup=null;mode='career';page='overview';transferTier=null;notice='Saved progress restored.';render();
  }catch{pendingBackup=null;modal('Could not restore saves','<p>Browser storage could not save the backup. Your current progress has not been replaced.</p>',btn('Back','app-menu','secondary'))}return;
 }
 if(a==='nav-more'&&state&&!match){modal('Club menu','<div class="more-menu">'+[['table','League standings'],['academy','Youth academy'],['contracts','Contracts'],['history','Career history']].map(([id,label])=>btn(label,'nav:'+id,'secondary')).join('')+btn('App &amp; saves','app-menu','secondary')+btn('New career','reset','danger')+'</div>',btn('Close','close','secondary'));return}
 
 if(a==='difficulty'&&validDifficulty(v)&&!match){setDifficulty(v);render();return}
 if(a==='mode'){closeRoom();mode=v;dreamSlot=null;render();return}
 if(a.startsWith('dream-')){handleDream(a,v);return}
 if(a.startsWith('room-')){handleRoom(a,v);return}
 if(a==='kickoff-now'&&match?.intro&&matchKind!=='online'){match.introUntil=0;return}
 if(a==='skip-highlight'&&match&&matchKind!=='online'){match.skipReplay();return}
 if(matchKind==='online'&&match&&['pause','resume','reshape','substitute','exit-match','abandon'].includes(a)){if(a==='exit-match'||a==='abandon'){leaveOnline('You left the room.');}return}
 if(a==='club'){selection=v;setup();return}if(a==='setup-tier'){setupTier=+v;query='';setup();return}if(a==='start'){state=newCareer(selection);tierView=club(state).tier;transferTier=null;page='overview';save();render();return}if(a==='close'){document.querySelector('.modal-back')?.remove();return}
 if(a==='nav'){page=v;chosenSlot=null;squadFilter='all';if(v==='table')tierView=readClub().tier;if(v==='transfers'){transferTier=readClub().tier;transferTab='active';agentLimit=24}render();return}if(a==='tier'){tierView=+v;render();return}
 if(a==='sim'){advance(state);save();render();return}if(a==='skip'){while(state.week<maxWeeks(state)&&!nextFixture(state))advance(state);save();render();return}if(a==='rollover'){
  const expires=expiringPlayers(state);
  if(expires.length){modal('End-of-season contracts','<p>'+expires.length+' player'+(expires.length===1?' will':'s will')+' leave if you start the new season without renewing.</p><div class="contract-departures">'+expires.map(p=>'<div class="line"><strong>'+esc(p.name)+'</strong><span>'+p.pos+' · '+p.ovr+' OVR</span></div>').join('')+'</div><p>They will join the free-agent market.</p>',btn('Review contracts','nav:contracts','secondary')+btn('Start new season','confirm-rollover'));return}
  a='confirm-rollover';
 }
 if(a==='confirm-rollover'){if(rollover(state)){tierView=readClub().tier;page='transfers';transferTab='free';agentSearch='';agentPosition='all';agentLimit=24;notice='New season started. Browse released players or return to the Clubhouse.';save()}render();return}
 if(a==='renew'){const p=readClub().squad.find(p=>p.id===v);if(p)contractDialog(p);return}
 if(a==='free-agent'){const e=state.freeAgents.find(e=>e.player.id===v);if(e)contractDialog(e.player,true,e);return}
 if(a==='confirm-renew'||a==='sign-agent'){
  const result=a==='confirm-renew'?renewContract(state,v,+value):signFreeAgent(state,v,+value);
  notice=result.ok?(a==='confirm-renew'?'Contract renewed through ':'Free agent signed through ')+result.offer.end+'.':result.reason;
  if(result.ok)save();render();return;
 }
 if(a==='agents-more'){agentLimit+=24;document.querySelector('#agent-results').innerHTML=agentResults();return}
 if(a==='match-panel'){matchPanel=v;overlay();return}
 if(a==='match-slot'&&match?.paused&&!match.ended){
  const i=+v;
  if(matchSlot===i){matchSlot=null;matchIncoming=null}
  else if(matchSlot!==null&&match.swapSlots(matchSlot,i)){matchSlot=null;matchIncoming=null}
  else{matchSlot=i;matchIncoming=null}
  overlay();return;
 }
 if(a==='match-bench'&&match?.paused&&matchSlot!==null){
  const q=match.bench.find(p=>p.id===v),off=match.sheet()[matchSlot];
  if(canPlay(q,off.slot)&&match.subs.length<5)matchIncoming=v;
  overlay();return;
 }
 if(a==='match-cancel'){matchSlot=null;matchIncoming=null;overlay();return}
 if(a==='substitute'&&match?.paused){
  const j=match.bench.findIndex(p=>p.id===matchIncoming);
  if(matchSlot!==null&&match.substitute(matchSlot,j)){matchSlot=null;matchIncoming=null;overlay()}
  return;
 }
 if(a==='play'){startMatch();return}if(a==='pause'){togglePause();return}if(a==='resume'){matchSlot=matchIncoming=null;match?.resume();overlay();return}if(a==='exit-match'){if(match?.ended){endMatch();return}match.paused=true;clearMatchInput();match.spacePress=null;match.aim=null;overlay('exit');return}if(a==='abandon'){clearMatchInput();resetTouch=null;cancelAnimationFrame(raf);match=null;render();return}if(a==='continue-match'){endMatch();return}
 if(a==='filter'){squadFilter=v;render();return}
 if(a==='slot'){
  const i=+v,c=readClub(),xi=lineup(c);
  if(chosenSlot===i)chosenSlot=null;
  else if(chosenSlot!==null&&xi[i]&&replaceLineup(c,chosenSlot,xi[i].id)){chosenSlot=null;save()}
  else{chosenSlot=i;squadFilter='all'}
  render();return
 }
 if(a==='auto'){readClub().lineup=[];chosenSlot=null;save();render();return}
 if(a==='replace'){if(chosenSlot!==null&&replaceLineup(readClub(),chosenSlot,v)){chosenSlot=null;save();render()}return}
 if(a==='player'){let p=readClub().squad.find(p=>p.id===v);modal(esc(p.name),'<p>'+p.pos+' · Age '+p.age+' · Overall '+p.ovr+'</p>'+contractChip(p)+'<div class="attributes">'+[['Pace',p.pace],['Passing',p.pass],['Shooting',p.shot],['Defending',p.def],['Stamina',p.stamina]].map(([l,n])=>'<span>'+l+'<strong>'+n+'</strong></span>').join('')+'</div><p>Transfer offer: '+money(Math.round(p.fee*.65))+'</p>',btn('Close','close','secondary')+(p.contractEnd<=state.season+1?btn('Renew contract','renew:'+p.id):'')+btn('Sell player','sell:'+p.id,'danger'));return}
 if(a==='sell'){notice=sell(state,v)?'Player sold. Transfer funds have been added.':'Cannot sell: minimum squad or position depth would be violated.';save();render();return}
 if(a==='promote'){notice=promote(state,v)?'Promoted to the senior squad. Choose your lineup in Squad.':'No space in the squad.';save();render();return}
 if(a==='auction-tier'&&[0,1,2].includes(+v)){transferTier=+v;render();return}
 if(a==='auction-tab'&&['active','free','results','finances'].includes(v)){transferTab=v;render();return}
 if(a==='reset'){modal('Start over?','<p>This will permanently replace this browser’s current career save. Your current club, season and players will be lost.</p>',btn('Cancel','close','secondary')+btn('New career','confirm-reset','danger'));return}if(a==='confirm-reset'){state=null;try{localStorage.removeItem(KEY)}catch{};query='';setupTier=0;setup();return}
}
app.addEventListener('submit',e=>{
 const form=e.target.closest('[data-auction-bid]');if(!form)return;
 e.preventDefault();
 const result=placeBid(state,form.dataset.auctionBid,Number(form.elements.maximum.value));
 notice=result.ok?(result.leading?'You are the leading bidder at '+auctionMoney(result.price)+'. The signing completes at the end of the week.':'Another club outbid you. Current bid: '+auctionMoney(result.price)+'. You can raise your maximum.'):result.reason;
 if(result.ok)save();render();
});
app.addEventListener('click',e=>{let a=e.target.closest('[data-action]');if(a)handle(a.dataset.action)});
function startMatch(){
 let f=nextFixture(state);if(!f)return;let h=club(state,f.home),a=club(state,f.away);
 launchMatch(h,a,state.user,'career');
}
function pregameHtml(m,online){
 const p=projectMatch(m),[h,a]=m.clubs,team=(c,i)=>'<div class="intro-team side-'+i+'" style="--team-color:'+c.color+'">'+crest(c,'big')+'<strong>'+esc(c.name)+'</strong><small>'+c.formation+' · '+Math.round(p.teams[i].ovr)+' OVR</small><small class="intro-style">'+esc(m.tactic(i))+'</small></div>';
 const stat=(label,values)=>'<div class="intro-stat"><b>'+values[0]+'</b><span>'+label+'</span><b>'+values[1]+'</b></div>';
 const [hw,draw,aw]=p.odds;
 return '<section class="intro-stage" aria-label="Pre-match summary"><div class="intro-beams" aria-hidden="true"></div><div class="intro-panel"><div class="intro-eyebrow">TOUCHLINE <span> / </span> MATCH PREVIEW'+(online?'':' · '+m.difficulty.toUpperCase())+'</div><div class="intro-fixture">'+team(h,0)+'<div class="intro-vs">VS</div>'+team(a,1)+'</div><div class="intro-projections"><div class="intro-odds"><span>'+esc(h.short)+' '+hw+'%</span><span>Draw '+draw+'%</span><span>'+aw+'% '+esc(a.short)+'</span></div><div class="intro-odds-bar" aria-hidden="true"><i style="width:'+hw+'%"></i><i style="width:'+draw+'%"></i><i style="width:'+aw+'%"></i></div>'+stat('Expected goals',p.goals.map(v=>v.toFixed(1)))+stat('Projected possession',p.possession.map(v=>v+'%'))+stat('Projected shots',p.shots)+stat('Attack rating',p.teams.map(t=>Math.round(t.attack)))+stat('Defense rating',p.teams.map(t=>Math.round(t.defense)))+'</div><div class="intro-footer"><small>Left stick edge sprints · tap or swipe Pass · Through leads a run</small>'+(online?'<strong>Kickoff shortly</strong>':btn('Kick off','kickoff-now','small'))+'</div><div class="intro-timer" aria-hidden="true"><i></i></div></div></section>';
}
function highlightHtml(m,g,online){
 const club=m.clubs[g.side];
 return '<section class="goal-presentation" aria-label="Goal highlight"><div class="goal-card"><div class="goal-club">'+crest(club,'sm')+'<div><strong id="goal-title">GOAL!</strong><small>'+esc(g.scorer)+' · '+g.minute+'′</small></div></div><div class="goal-score">'+g.score.join(' : ')+'</div></div><div class="replay-footer"><span id="replay-label">GOAL HIGHLIGHT</span><div class="replay-track"><i id="replay-progress"></i></div>'+(online?'':btn('Skip','skip-highlight','secondary small'))+'</div></section>';
}
function launchMatch(h,a,user,kind){
 matchSaved=false;rewardSummary=null;matchSlot=matchIncoming=null;matchPanel='team';matchKind=kind;onlineLast=onlineSent=remoteInputAt=halfAt=0;onlineStartAt=performance.now();
 const online=kind==='online',host=online&&room?.host;
 match=new SoccerMatch(h,a,user,{multiplayer:!!host,difficulty:online?'Hard':difficulty,onEnd:(score)=>{completeMatch(score);if(host)room?.send(snapshot(match));overlay()}});
 match.intro=true;match.introUntil=performance.now()+INTRO_SECONDS*1000;
 app.innerHTML='<main class="match-view"><div class="match-top">'+brand()+'<div class="actions">'+(online?'<span class="tag good online-status">ONLINE · '+(host?'HOST':'GUEST')+'</span>':'<button class="btn secondary small match-menu" data-action="pause" aria-label="Pause · Tactics"><span class="desktop-label">Pause · Tactics</span><span class="mobile-label" aria-hidden="true">Ⅱ</span></button>')+' <button class="btn secondary small match-menu" data-action="exit-match" aria-label="Exit"><span class="desktop-label">Exit</span><span class="mobile-label" aria-hidden="true">×</span></button>'+'</div></div><div class="scorebar"><div class="score-team">'+crest(h)+'<span class="team-full">'+esc(h.name)+'</span></div><div class="score-center"><strong id="score">0 : 0</strong><div id="clock"><span id="clock-time">00:00 · 1ST</span><span id="clock-odds"></span></div></div><div class="score-team">'+'<span class="team-full">'+esc(a.name)+'</span>'+crest(a)+'</div></div><div class="stadium"><canvas id="pitch" width="1040" height="690" aria-label="Live eleven-a-side soccer match"></canvas><div id="event" class="match-banner" hidden></div><div id="shot-meter" hidden style="position:absolute;bottom:13%;left:50%;transform:translateX(-50%);width:min(78%,340px);background:#0a1626f5;color:white;border-radius:12px;padding:12px 16px;text-align:center;pointer-events:none;font:bold 13px system-ui;box-shadow:0 5px 20px #0006"><span class="desktop-label">TAP AGAIN IN GREEN · E / C / SPACE</span><span class="mobile-label">TAP SHOOT IN GREEN</span><div style="display:flex;justify-content:space-between;gap:5px;margin-top:5px;font-size:10px;color:#d6e7da"><span id="shot-power">POWER 28%</span><span id="shot-range"></span></div><div style="position:relative;height:15px;margin-top:6px;background:linear-gradient(90deg,#ed725c,#ffc759 60%,#ed725c);border-radius:5px"><div id="sweet" style="position:absolute;height:100%;background:#2ddc84;box-shadow:inset 0 0 0 2px #baffcb"></div><div id="needle" style="position:absolute;top:-4px;height:23px;width:4px;background:white;box-shadow:0 0 0 2px #142137;border-radius:3px;transform:translateX(-50%)"></div></div></div><div id="presentation" hidden></div><div id="overlay"></div></div><div class="match-bottom"><div class="active-info"><strong id="active-name"></strong><small id="active-pos" style="margin-left:8px"></small><div class="energy"><i id="energy"></i></div></div><div class="keys"><span class="key">WASD / ↑↓←→</span> Move · <span class="key">F / X</span> Pass / tackle · <span class="key">E / C</span> Shoot twice · <span class="key">Q</span> Switch · <span class="key">Z / V / B</span> Through / cross / clear · <span class="key">SHIFT</span> Sprint</div><div id="possession" class="tag good"></div></div><div class="aim-hint">Move or face your target · tap Pass or swipe to aim · tap a teammate for an exact pass</div><div class="touch-controls"><button type="button" id="joystick" class="joystick" aria-label="Move player joystick"><span class="joystick-cross" aria-hidden="true"></span><span id="joystick-knob" class="joystick-knob" aria-hidden="true"></span><span class="joystick-sprint" aria-hidden="true">SPRINT EDGE</span></button><div class="touch-actions"><button data-key="through" aria-label="Through ball or hold to press">Through</button><button data-key="loft" aria-label="Cross or clear the ball">Cross</button><button data-key="pass" aria-label="Pass in your facing direction, swipe to aim, tackle when defending">Pass</button><button data-key="shoot" aria-label="Shoot or switch player">Shoot</button></div></div></main>';
 // Put the same controls directly over the pitch on desktop and mobile.
 const stage=document.querySelector('#presentation');stage.innerHTML=pregameHtml(match,online);stage.hidden=false;
 const controls=document.querySelector('.touch-controls');
 document.querySelector('.stadium').append(controls);
 const view=document.querySelector('.match-view'),joy=document.querySelector('#joystick'),knob=document.querySelector('#joystick-knob');
 view.classList.add('is-intro');
 const canvas=document.querySelector('#pitch'),ctx=canvas.getContext('2d'),touchQuery=matchMedia('(pointer: coarse), (max-width: 720px), (max-height: 520px) and (orientation: landscape)');
 let last=performance.now(),lastSize='',lastVisual=null,lastTouch=null,pointer=null,stickPointer=null,shownGoal=0;
 const actionButtons=[...document.querySelectorAll('[data-key]')];
 function moveStick(e){
  if(!match||match.paused||match.ended||stickPointer!==e.pointerId)return;
  const r=joy.getBoundingClientRect(),radius=r.width*.33;
  const v=joystickVector(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,radius);
  match.setStick(v.x,v.y);const sprint=Math.hypot(v.x,v.y)>.91;if(sprint)match.input.add('shift');else match.input.delete('shift');joy.classList.toggle('sprinting',sprint);knob.style.transform='translate('+v.knobX+'px,'+v.knobY+'px)';
 }
 function releaseStick(){
  const id=stickPointer;stickPointer=null;match?.setStick();match?.input.delete('shift');knob.style.transform='translate(0px,0px)';joy.classList.remove('engaged','sprinting');
  if(id!==null&&joy.hasPointerCapture(id))joy.releasePointerCapture(id);
 }
 resetTouch=()=>{
  releaseStick();if(match)match.passAim=null;for(const b of actionButtons){b.classList.remove('held');if(b.dataset.pointer){const id=Number(b.dataset.pointer);delete b.dataset.pointer;if(b.hasPointerCapture(id))b.releasePointerCapture(id)}}
 };
 joy.addEventListener('pointerdown',e=>{
  if(!match||match.paused||match.ended||stickPointer!==null||e.button!==0)return;
  e.preventDefault();e.stopPropagation();stickPointer=e.pointerId;joy.setPointerCapture(e.pointerId);joy.classList.add('engaged');moveStick(e)
 });
 joy.addEventListener('pointermove',moveStick);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])joy.addEventListener(name,e=>{if(stickPointer===e.pointerId)releaseStick()});
 // Action thumb is independent of the movement stick. Tap for a smart
 // pass, or swipe from the button toward a receiver without stopping.
 for(const b of actionButtons){
  const k=b.dataset.key;let down=null;
  b.addEventListener('pointerdown',e=>{
   if(!match||match.paused||match.ended||match.intro||match.highlight||b.dataset.pointer||e.button!==0)return;
   e.preventDefault();e.stopPropagation();b.dataset.pointer=String(e.pointerId);b.setPointerCapture(e.pointerId);b.classList.add('held');
   const owns=match.ball.owner?.side===match.user;
   down={x:e.clientX,y:e.clientY,owns};
   if(k==='shoot')sendAction(owns?'shoot':'shoot-switch');
   if(k==='pass'&&!owns)sendAction('smart-pass');
   if(k==='through'&&!owns){sendAction('press-select');match.input.add('press')}
  });
  b.addEventListener('pointermove',e=>{
   if(b.dataset.pointer!==String(e.pointerId)||!down?.owns||!match||!['pass','through','loft'].includes(k))return;
   const dx=e.clientX-down.x,dy=e.clientY-down.y,n=Math.hypot(dx,dy);
   match.passAim=n>14?{x:dx/n,y:dy/n}:null;
  });
  b.addEventListener('pointerup',e=>{
   if(b.dataset.pointer!==String(e.pointerId)||!down)return;
   const dx=e.clientX-down.x,dy=e.clientY-down.y,length=Math.hypot(dx,dy),aim=length>14?{x:dx/length,y:dy/length}:null;
   if(k==='pass'&&down.owns&&match?.ball.owner?.side===match?.user)sendAction('smart-pass',aim);
   if(k==='through'&&down.owns&&match?.ball.owner?.side===match?.user)sendAction('through',aim);
   if(k==='loft')sendAction('loft',aim);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,e=>{
   if(b.dataset.pointer!==String(e.pointerId))return;delete b.dataset.pointer;b.classList.remove('held');down=null;if(match)match.passAim=null;
   if(k==='through')match?.input.delete('press');
  });
 }
 function fit(){
  const touch=touchQuery.matches||new URLSearchParams(location.search).get('touch')==='1';
  const visual=visibleViewport(window.innerWidth,window.innerHeight,window.visualViewport);
  const reset=viewportNeedsReset(lastVisual,visual)||lastTouch!==null&&lastTouch!==touch;
  if(touch!==lastTouch)view.classList.toggle('is-touch',touch);
  if(touch&&(!lastVisual||Object.keys(visual).some(k=>visual[k]!==lastVisual[k])||lastTouch!==touch)){
   view.style.setProperty('--visual-width',visual.width+'px');view.style.setProperty('--visual-height',visual.height+'px');
   view.style.setProperty('--visual-x',visual.x+'px');view.style.setProperty('--visual-y',visual.y+'px');
  }
  lastVisual=visual;lastTouch=touch;
  const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
  const size=touch?mobileViewport(width,height):{w:1040,h:650};
  const signature=[touch,size.w,size.h,width,height].join(':');
  if(signature===lastSize)return;const changed=!!lastSize;lastSize=signature;
  if(changed&&reset){clearMatchInput();pointer=null;match.aim=null}
  canvas.width=size.w;canvas.height=size.h;match.touchHud=touch;match.screenScale=width/size.w;match.setViewport(size.w,size.h,changed&&!reset&&touch);
  if(touch){
   const bottom=parseFloat(getComputedStyle(view).getPropertyValue('--safe-bottom'))||0;
   match.touchSafeBottom=bottom*size.h/Math.max(1,height);
   match.hideTouchMap=width<430||height<290;
  }
 }
 fit();
 const point=e=>{let r=canvas.getBoundingClientRect(),c=match.camera;return {x:c.x+(e.clientX-r.left)/r.width*c.w,y:c.y+(e.clientY-r.top)/r.height*c.h}};
 const tapRadius=e=>Math.max(27,Math.min(80,(e.pointerType==='touch'?25:19)*match.camera.w/Math.max(1,canvas.clientWidth)));
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointerdown',e=>{if(!match||match.paused||match.ended||pointer)return;e.preventDefault();if(e.button===2){sendAction('shoot');return}if(e.button!==0)return;let p=point(e);
  if(match.ball.owner?.side===match.user&&match.piece?.type!=='Penalty'){
   const target=match.targetAt(p,tapRadius(e));
   if(target){sendTap(match.players.indexOf(target));return}
  }
  canvas.setPointerCapture(e.pointerId);pointer={id:e.pointerId,start:p,screen:{x:e.clientX,y:e.clientY}};if(match.ball.owner?.side===match.user)match.aim={start:p,end:p}});
 canvas.addEventListener('pointermove',e=>{if(!match||!pointer||pointer.id!==e.pointerId)return;if(match.aim)match.aim.end=point(e)});
 canvas.addEventListener('pointerup',e=>{if(!match||!pointer||pointer.id!==e.pointerId)return;let end=point(e),radius=tapRadius(e);let start=pointer.start;
  // Avoid interpreting camera movement as a swipe; a tap uses the world point at release.
  if(Math.hypot(e.clientX-pointer.screen.x,e.clientY-pointer.screen.y)<10)start=end;
  sendPointer(start,end,radius);match.aim=null;pointer=null;});
 for(let type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{pointer=null;if(match)match.aim=null});

 function frame(now){if(!match)return;let m=match,dt=Math.min((now-last)/1000,.05);last=now;fit();
 if(m.intro&&((!online||host)&&now>=m.introUntil||online&&!host&&m.elapsed>0)){m.intro=false;clearMatchInput()}
 if(m.intro){
  const timer=stage.querySelector('.intro-timer i');if(timer)timer.style.transform='scaleX('+Math.max(0,Math.min(1,(m.introUntil-now)/(INTRO_SECONDS*1000)))+')';
 }else if(view.classList.contains('is-intro')){view.classList.remove('is-intro');stage.hidden=true;stage.innerHTML='';clearMatchInput()}
 if(matchKind==='online'){
  if(!room||room.closed)return;
  if(room.host){
   if(m.paused&&!m.ended){if(!halfAt)halfAt=now;if(now-halfAt>2400){m.resume();halfAt=0;overlay()}}
   if(now-remoteInputAt>1200)m.withControl(1,()=>m.clearInput());
   m.withControl(1,()=>m.flushSpace(now));m.flushSpace(now);
   // Brief countdown allows the guest to finish loading before kickoff.
   if(!m.intro)m.step(dt);
   if(now-onlineSent>55||m.ended){onlineSent=now;room.send(snapshot(m))}
  }else if(now-onlineSent>60){onlineSent=now;room.send({type:'input',keys:movementKeys(m.input),stick:m.stick})}
 }else if(!m.intro){m.flushSpace(now);m.step(dt)}
 const remaining=m.replayRemaining,g=m.highlight;
 if(g&&remaining>0&&!m.intro){
  if(shownGoal!==g.id){shownGoal=g.id;clearMatchInput();stage.innerHTML=highlightHtml(m,g,online);stage.hidden=false;view.classList.add('is-highlight')}
  const age=GOAL_REPLAY_SECONDS-remaining,progress=Math.max(0,Math.min(1,(age-.65)/(GOAL_REPLAY_SECONDS-.65)));
  const celebrating=age<.65;
  stage.classList.toggle('goal-sting',celebrating);
  document.querySelector('#goal-title').textContent=celebrating?'GOAL!':'GOAL REPLAY';
  document.querySelector('#replay-label').textContent=celebrating?'GOAL HIGHLIGHT':'REPLAY';
  document.querySelector('#replay-progress').style.width=(progress*100)+'%';
  renderMatch(ctx,replayView(m,g,celebrating?1:progress,PITCH));
 }else{
  if(shownGoal){shownGoal=0;view.classList.remove('is-highlight');stage.classList.remove('goal-sting');stage.hidden=true;stage.innerHTML='';clearMatchInput()}
  m.updateCamera(dt);renderMatch(ctx,m);
 }
 const meter=document.querySelector('#shot-meter'),shot=m.meter?.player?.side===m.user?m.meter:null;
 meter.hidden=!shot||m.paused;
 if(shot){
  const zone=document.querySelector('#sweet').style;
  zone.left=(shot.center-shot.width)*100+'%';zone.width=shot.width*200+'%';
  document.querySelector('#needle').style.left=shot.progress*100+'%';
  document.querySelector('#shot-power').textContent='POWER '+Math.round(shotPowerFactor(shot)*100)+'%';
  const distance=shot.distance??Math.hypot(m.goalX(m.user)-shot.player.x,PITCH.cy-shot.player.y);
  document.querySelector('#shot-range').textContent=Math.round(distance/(PITCH.right-PITCH.left)*105)+'m'+(Number.isFinite(shot.maxRange)&&distance>shot.maxRange?' · TOO FAR':distance>580?' · LONG':'');
 }
 const owns=m.ball.owner?.side===m.user,depth=owns?(m.ball.owner.x-m.goalX(1-m.user))*m.dir(m.user):0;
 view.classList.toggle('is-defending',!owns);
 for(const [key,label] of [['shoot',shot?'Finish!':owns?'Shoot':'Switch'],['pass',owns?'Pass':'Tackle'],['through',owns?'Through':'Press'],['loft',owns&&depth>=840?'Cross':'Clear']]){
  const button=document.querySelector('[data-key="'+key+'"]');if(button.textContent!==label)button.textContent=label;
 }
 document.querySelector('#score').textContent=m.score.join(' : ');document.querySelector('#clock-time').textContent=String(m.minute).padStart(2,'0')+':00 · '+(m.half===1?'1ST':'2ND');if(!m.touchHud)document.querySelector('#clock-odds').textContent=' · WIN '+m.odds()[m.user*2]+'%';let p=m.current(),e=document.querySelector('#event');e.hidden=!!shot||m.flash<=0||m.intro||!!shownGoal;e.textContent=m.event;e.classList.toggle('positive',/Perfect|linked passes|Through ball received|Clean tackle/.test(m.event));document.querySelector('#active-name').textContent=p?.name||'';document.querySelector('#active-pos').textContent=p?p.slot+' · '+p.ovr+' OVR':'';document.querySelector('#energy').style.width=(p?.energy||0)+'%';document.querySelector('#possession').textContent=m.piece?m.piece.type.toUpperCase():m.ball.owner?.side===m.user?(m.ball.owner.shield>0?'PROTECTED':'IN POSSESSION'):m.ball.owner?'DEFENDING':'LOOSE BALL';
 if((m.paused||m.ended)&&stickPointer!==null)clearMatchInput();
 if(matchKind==='online'&&m.ended){completeMatch(m.score);overlay()}else if(matchKind==='online'&&!m.paused&&document.querySelector('.match-overlay'))overlay();else if(m.paused&&!document.querySelector('.match-overlay'))overlay();if(!m.ended)raf=requestAnimationFrame(frame)}
 raf=requestAnimationFrame(frame);
}
function teamSheet(m){
 const xi=m.sheet(),off=matchSlot!==null?xi[matchSlot]:null,on=m.bench.find(p=>p.id===matchIncoming),remaining=5-m.subs.length;
 const reserve=[...m.bench].filter(p=>!off||canPlay(p,off.slot)).sort((a,b)=>off?positionFit(b,off.slot)-positionFit(a,off.slot)||b.ovr-a.ovr:b.ovr-a.ovr);
 const compare=off?'<div class="sub-comparison"><div><small>Selected starter</small><strong>'+esc(off.name)+'</strong>'+playerSubtitle(off)+'<small>'+Math.round(off.energy)+'% energy</small>'+energyBar(off)+'</div><span class="sub-arrow">→</span><div><small>Replacement</small>'+(on?'<strong>'+esc(on.name)+'</strong>'+playerSubtitle(on)+'<small>100% energy · '+fitLabel(on,off.slot)+'</small>':'<strong>Choose a reserve</strong><small>Or tap another starter to swap positions.</small>')+'</div></div><div class="sub-buttons">'+btn('Cancel','match-cancel','secondary small')+'</div>':'<p class="selection-hint">Select a starter on the pitch. Tap a second starter to swap positions, or select a reserve to substitute.</p>';
 return '<div class="team-management"><section class="match-lineup"><div class="formation-controls"><label>Formation<select id="match-shape" aria-label="Match formation">'+shapeOptions(m.shape)+'</select></label><label>Playing style<select id="match-tactic" aria-label="Match playing style">'+tacticOptions(m.tactic(m.user))+'</select></label></div><p class="tactic-description">'+esc(tacticProfile(m.tactic(m.user)).description)+'</p>'+pitchSheet(xi,m.shape,matchSlot,'match-slot',true)+'<small class="muted">Formation and lineup changes apply to this match only.</small></section><section class="match-reserves"><div class="card-header"><h3>Substitutes</h3><span class="tag '+(remaining?'good':'')+'">'+remaining+' / 5 left</span></div>'+compare+'<div class="match-bench-list">'+reserve.map(p=>'<button class="bench-player '+(p===on?'selected':'')+'" data-action="match-bench:'+p.id+'" '+(!off||!remaining?'disabled':'')+'><span class="roster-number">'+p.number+'</span><span class="roster-text"><strong>'+esc(p.name)+'</strong>'+playerSubtitle(p)+'<small>'+(off?fitLabel(p,off.slot):'100% energy')+'</small></span>'+(off?'<span class="bench-delta">'+(p.ovr-off.ovr>=0?'+':'')+(p.ovr-off.ovr)+'</span>':'')+'</button>').join('')+(reserve.length?'':'<p class="muted">No eligible reserves.</p>')+'</div>'+(m.subs.length?'<div class="sub-log"><h3>Changes made</h3>'+m.subs.map(x=>'<small>'+esc(x)+'</small>').join('')+'</div>':'')+'</section></div>';
}
function overlay(mode=''){
 let el=document.querySelector('#overlay');if(!el||!match)return;let m=match;
 if(!m.paused&&!m.ended){el.innerHTML='';return}
 const oldScroll=el.querySelector('.tactics-modal')?.scrollTop||0;
 clearMatchInput();let final=m.ended,half=m.half===2&&m.minute===45;
 if(matchKind==='online'&&!final){el.innerHTML='<div class="match-overlay"><div class="modal"><h2>Half time</h2><p>Second half begins shortly.</p></div></div>';return}
 let total=m.stats[0].possession+m.stats[1].possession||1;
 let stats='<div class="match-result-stats">'+[['Shots',m.stats[0].shots,m.stats[1].shots],['Saves',m.stats[0].saves,m.stats[1].saves],['Completed',m.stats[0].completed,m.stats[1].completed],['Passes',m.stats[0].passes,m.stats[1].passes],['Possession',Math.round(m.stats[0].possession/total*100)+'%',Math.round(m.stats[1].possession/total*100)+'%'],['Fouls',m.stats[0].fouls,m.stats[1].fouls],['Corners',m.stats[0].corners,m.stats[1].corners],['Throw-ins',m.stats[0].throws,m.stats[1].throws],['Tackles',m.stats[0].tackles,m.stats[1].tackles]].map(([l,h,a])=>'<strong>'+h+'</strong><span>'+l+'</span><strong>'+a+'</strong>').join('')+'</div>';
 const managing=!final&&mode!=='exit',tabs=managing?'<div class="management-tabs"><button data-action="match-panel:team" class="'+(matchPanel==='team'?'active':'')+'">Team management</button><button data-action="match-panel:stats" class="'+(matchPanel==='stats'?'active':'')+'">Match stats</button></div>':'';
 const difficultyControl=managing&&matchKind!=='online'?'<div class="pause-difficulty"><label for="match-difficulty">Match difficulty</label><select id="match-difficulty" aria-label="Match difficulty">'+Object.keys(DIFFICULTIES).map(n=>'<option '+(n===m.difficulty?'selected':'')+'>'+n+'</option>').join('')+'</select><small>'+DIFFICULTIES[m.difficulty].description+'</small></div>':'';
 const score='<div class="pause-score"><div><div class="eyebrow">'+(final?'Match complete':mode==='exit'?'Leave match?':half?'Half time':'Match paused')+'</div><div class="pause-teams">'+esc(m.clubs[0].name)+' vs '+esc(m.clubs[1].name)+'</div></div><div class="score-large">'+m.score.join(' — ')+'</div></div>';
 let body=mode==='exit'?'<p>Leaving now will discard the match. No result or progression will be saved.</p>':managing?(matchPanel==='team'?teamSheet(m):'<p>Win probabilities · '+m.odds().join('% / ')+'%</p>'+stats):stats+(m.goalLog.length?'<div class="final-goals"><strong>Goals</strong>'+m.goalLog.map(g=>'<div><small>'+g.minute+'′</small><span>'+esc(g.scorer)+'</span><b>'+g.score.join(' : ')+'</b></div>').join('')+'</div>':'')+(m.subs.length?'<div class="sub-log">'+m.subs.map(x=>'<small>'+esc(x)+'</small>').join('')+'</div>':'')+(rewardSummary?rewardHtml(rewardSummary):'');
 el.innerHTML='<div class="match-overlay" style="grid-template-rows:minmax(0,1fr);overflow:auto"><div class="modal '+(managing?'tactics-modal':'')+'" style="max-height:100%;overflow:auto">'+score+difficultyControl+tabs+body+'<div class="actions '+(managing?'management-footer':'')+'">'+(final?btn(matchKind==='career'?'Return to club':matchKind==='dream'?'Return to Dream Squad':'Back to online rooms','continue-match'):mode==='exit'?btn('Resume','resume')+btn('Discard match','abandon','danger'):(matchPanel==='team'&&matchIncoming!==null?btn('Confirm substitution','substitute')+btn(half?'Start second half':'Resume match','resume','secondary'):btn(half?'Start second half':'Resume match','resume')))+'</div></div></div>';
 if(managing){
  const modal=el.querySelector('.tactics-modal');modal.scrollTop=oldScroll;
  const shape=el.querySelector('#match-shape'),tactic=el.querySelector('#match-tactic');
  if(shape)shape.onchange=()=>{if(m.changeShape(shape.value)){matchSlot=matchIncoming=null;overlay()}};
  if(tactic)tactic.onchange=()=>{if(m.changeTactic(tactic.value))overlay()};
  const setting=el.querySelector('#match-difficulty');if(setting)setting.onchange=()=>{if(m.changeDifficulty(setting.value)){setDifficulty(setting.value);overlay()}};
 }
}
function clearMatchInput(){match?.clearInput();resetTouch?.()}
function togglePause(){if(!match||match.intro||match.ended||matchKind==='online')return;match.paused=!match.paused;clearMatchInput();match.spacePress=null;match.aim=null;overlay()}
function endMatch(){clearMatchInput();resetTouch=null;cancelAnimationFrame(raf);match=null;page='overview';if(matchKind==='online'){closeRoom();roomStatus='Match complete.'}matchKind='career';render()}
window.addEventListener('keydown',e=>{if(!match)return;if(['SELECT','INPUT','TEXTAREA'].includes(e.target.tagName))return;if(match.intro||match.highlight)return;let k=e.key.toLowerCase();if(match.paused&&k!=='escape'&&k!=='p')return;if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','shift',' ','x','z','c','e','f','q','v','b','escape','p'].includes(k)){e.preventDefault();if(k==='escape'||k==='p'){if(!e.repeat)togglePause();return}if(k===' '){if(!e.repeat)sendSpace();return}match.input.add(k);if(!e.repeat)sendAction(k==='e'?'shoot':k==='f'?'pass':k==='v'?'loft':k==='b'?'clear':k)}})
window.addEventListener('keyup',e=>match?.input.delete(e.key.toLowerCase()));
function backgroundMatch(){if(match&&!match.ended){clearMatchInput();match.spacePress=null;match.aim=null;if(matchKind!=='online'&&!match.intro&&!match.highlight){match.paused=true;overlay()}else if(room&&!room.host)room.send({type:'input',keys:[],stick:{x:0,y:0}})}}
window.addEventListener('blur',backgroundMatch);document.addEventListener('visibilitychange',()=>{if(document.hidden)backgroundMatch()});
function completeMatch(score){
 if(matchSaved||!match)return;
 matchSaved=true;
 if(matchKind==='career'){advance(state,score);save();return}
 if(matchKind==='dream'||(matchKind==='online'&&onlineDream)){
  const own=match.user,ordered=own===0?score:[score[1],score[0]];
  rewardSummary=reward(dream,ordered,usedPlayers(match,own),matchKind==='online');saveDream(dream);
 }
}
function rewardHtml(r){return '<div class="dream-reward"><strong>'+(r.gf>r.ga?'Victory':r.gf===r.ga?'Draw':'Defeat')+' rewards</strong><div>+'+r.coins+' coins · +'+r.scouts+' scout credits · +'+r.xp+' XP per used player</div>'+(r.upgraded.length?'<small>Improved: '+esc(r.upgraded.join(', '))+'</small>':'')+'</div>'}
function modeShell(title,body){return '<main class="setup mode-page">'+appBrand()+modeNav()+'<div class="toolbar mode-title"><div><div class="eyebrow">Touchline</div><h1>'+title+'</h1></div></div>'+(notice?'<div class="notice">'+esc(notice)+'</div>':'')+body+'</main>'}
function playerCard(p,action,label,disabled=false){
 return '<div class="card dream-player"><div class="player-top"><div class="portrait">'+esc(p.pos)+'</div><div><h3>'+esc(p.name)+'</h3>'+playerSubtitle(p)+'<small>Potential '+p.potential+' · '+p.appearances+' matches</small></div><span class="rating">'+p.ovr+'</span></div><div class="attributes">'+[['PAC',p.pace],['PAS',p.pass],['SHO',p.shot],['DEF',p.def],['STA',p.stamina]].map(([k,v])=>'<span>'+k+'<strong>'+v+'</strong></span>').join('')+'</div><small>'+(p.ovr>=p.potential?'Maximum potential':p.xp+' / '+xpNeeded(p)+' XP')+'</small><progress value="'+(p.ovr>=p.potential?1:p.xp)+'" max="'+(p.ovr>=p.potential?1:xpNeeded(p))+'"></progress><button class="btn small" data-action="'+action+'" '+(disabled?'disabled':'')+'>'+label+'</button></div>';
}
function renderDream(){
 saveDream(dream);
 const c=dream.club;
 const stats='<div class="grid4 dream-stats">'+[['Squad OVR',Math.round(teamPower(c)),'Starting XI'],['Record',dream.w+'–'+dream.d+'–'+dream.l,'W · D · L'],['Coins',dream.coins,'Earned in matches'],['Scout credits',dream.scouts,'3 for a new signing']].map(([l,v,sub])=>'<div class="stat"><div class="eyebrow">'+l+'</div><strong>'+v+'</strong><small>'+sub+'</small></div>').join('')+'</div>';
 const tabs='<div class="tabs">'+[['team','Starting XI'],['club','Player collection'],['scout','Scouting'],['results','Results']].map(([id,n])=>'<button class="'+(dreamTab===id?'active':'')+'" data-action="dream-tab:'+id+'">'+n+'</button>').join('')+'</div>';
 let content='';
 if(dreamTab==='team')content=squadEditor(c,dreamSlot,'dream',dreamFilter);
 if(dreamTab==='club')content='<div class="card-header"><h2>Player collection</h2><span class="tag">'+c.squad.length+'/60 players</span></div><p class="muted">Players develop through match XP. Spend 120 earned coins for one additional OVR, up to potential.</p><div class="market-grid">'+[...c.squad].sort((a,b)=>b.ovr-a.ovr).map(p=>playerCard(p,'dream-details:'+p.id,'Player details')).join('')+'</div>';
 if(dreamTab==='scout')content='<section class="card"><h2>Scout new talent</h2><p>Win: 3 credits · Draw: 2 · Loss: 1. Spend 3 credits to choose one of three free recruits. Your scouts find stronger players as you win more matches.</p>'+(dream.offers?'Choose one signing below.':c.squad.length>=60?'Squad full. Release a reserve from Player collection.':'<button class="btn" data-action="dream-scout" '+(dream.scouts<3?'disabled':'')+'>Scout 3 players · 3 credits</button>')+'</section>'+(dream.offers?'<div class="market-grid">'+dream.offers.map(p=>playerCard(p,'dream-claim:'+p.id,'Sign player')).join('')+'</div>':'');
 if(dreamTab==='results')content='<section class="card"><h2>Match history</h2>'+(dream.history.length?dream.history.map(r=>'<div class="line"><div><strong>'+r.gf+' – '+r.ga+'</strong> <span class="tag">'+(r.gf>r.ga?'WIN':r.gf===r.ga?'DRAW':'LOSS')+'</span><br><small>'+(r.online?'Online':'AI challenge')+' · +'+r.coins+' coins · +'+r.xp+' XP</small></div><small>+'+r.scouts+' scout credits</small></div>').join(''):'<p>No matches yet. Play your first challenge.</p>')+'</section>';
 app.innerHTML=modeShell('Dream Squad','<section class="hero dream-hero"><div><div class="eyebrow">Earn every signing</div><h2>'+esc(c.name)+'</h2><p>Build a team from scratch. Play matches to discover recruits, earn training coins and level up your XI.</p>'+difficultyPicker()+'<div class="actions">'+btn('▶ Play AI challenge','dream-play')+btn('Play a friend','dream-online','secondary')+'</div></div><div class="dream-emblem">'+crest(c,'big')+'<input id="dream-name" maxlength="30" aria-label="Squad name" value="'+esc(c.name)+'"><small>Custom club name</small></div></section>'+stats+'<div class="toolbar">'+tabs+'</div>'+content);
 const name=document.querySelector('#dream-name');name.onchange=()=>{c.name=name.value.trim().slice(0,30)||'Dream Squad';c.short=c.name.split(/\s+/).map(w=>w[0]).join('').toUpperCase().slice(0,4)||'DS';saveDream(dream);renderDream()};
 const f=document.querySelector('#dream-formation'),t=document.querySelector('#dream-tactic');
 if(f)f.onchange=()=>{reshapeLineup(c,f.value);dreamSlot=null;saveDream(dream);renderDream()};
 if(t)t.onchange=()=>{c.tactic=t.value;saveDream(dream);renderDream()};
}
function handleDream(a,v){
 const c=dream.club,p=c.squad.find(p=>p.id===v);
 if(a==='dream-tab'){dreamTab=v;dreamSlot=null;dreamFilter='all'}
 else if(a==='dream-filter'){dreamFilter=v}
 else if(a==='dream-slot'){
  const i=+v,xi=lineup(c);
  if(dreamSlot===i)dreamSlot=null;
  else if(dreamSlot!==null&&xi[i]&&replaceLineup(c,dreamSlot,xi[i].id))dreamSlot=null;
  else{dreamSlot=i;dreamFilter='all'}
 }
 else if(a==='dream-auto'){c.lineup=[];dreamSlot=null}
 else if(a==='dream-replace'&&p&&dreamSlot!==null){if(replaceLineup(c,dreamSlot,v))dreamSlot=null}
 else if(a==='dream-play'){mode='dream';return launchMatch(c,opponent(dream),c.id,'dream')}
 else if(a==='dream-online'){roomTeam='dream';mode='online';return render()}
 else if(a==='dream-scout'){if(!scout(dream))notice='You need three scout credits and squad space.'}
 else if(a==='dream-claim'){if(claim(dream,v))notice='New player signed! Select them in Starting XI.'}
 else if(a==='dream-details'&&p){modal(esc(p.name),playerCard(p,'dream-train:'+p.id,'Train · 120 coins',dream.coins<120||p.ovr>=p.potential),btn('Close','close','secondary')+btn('Release player','dream-confirm-release:'+p.id,'danger'));return}
 else if(a==='dream-confirm-release'&&p){modal('Release '+esc(p.name)+'?','<p>This permanently removes the player from Dream Squad.</p>',btn('Cancel','close','secondary')+btn('Release','dream-release:'+p.id,'danger'));return}
 else if(a==='dream-release'){notice=release(dream,v)?'Player released.':'Cannot release: minimum squad or position depth required.'}
 else if(a==='dream-train'){notice=train(dream,v)?'Training complete: +1 OVR.':'Not enough coins or maximum potential reached.'}
 if(!saveDream(dream))notice='Browser storage unavailable.';
 renderDream();
}
function closeRoom(){room?.close();room=null;roomStatus=''}
function chosenTeam(){return roomTeam==='career'&&state?readClub():roomTeam==='club'?clubs().find(c=>c.id===selection)||clubs()[0]:dream.club}
function renderOnline(){
 const c=chosenTeam();
 const selectionHtml='<label class="eyebrow" for="online-team">Your team</label><select id="online-team" '+(room?'disabled':'')+'><option value="dream" '+(roomTeam==='dream'?'selected':'')+'>Dream Squad</option>'+(state?'<option value="career" '+(roomTeam==='career'?'selected':'')+'>Career club</option>':'')+'<option value="club" '+(roomTeam==='club'?'selected':'')+'>Exhibition club</option></select>'+(roomTeam==='club'?'<select id="online-club" '+(room?'disabled':'')+'>'+clubs().map(c=>'<option value="'+c.id+'" '+(c.id===selection?'selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select>':'');
 const connected=room?.ready;
 const lobby=room?'<section class="card room-card"><div class="eyebrow">'+(room.host?'Your private room':'Joining private room')+'</div><div class="room-code">'+esc(room.code)+'</div><p>'+esc(roomStatus)+'</p><div class="actions">'+(room.host?btn('Copy room code','room-copy','secondary'):'')+(room.host&&connected?btn('▶ Start match','room-start'):'')+btn('Leave room','room-leave','secondary')+'</div>'+(connected?'<div class="line"><strong>'+esc(room.team.name)+'</strong><span>VS</span><strong>'+esc(room.remoteTeam.name)+'</strong></div>':'')+'</section>':'<div class="two"><section class="card room-card"><h2>Create a room</h2><p>Host a private 11v11 match. Share the room code with your friend.</p>'+btn('Create room','room-create')+'</section><section class="card room-card"><h2>Join a friend</h2><label for="room-code" class="eyebrow">Room code</label><input id="room-code" placeholder="ABCDEFGH" maxlength="8" autocomplete="off" autocapitalize="characters" value="'+esc(roomJoin)+'">'+btn('Join room','room-join')+'</section></div>';
 app.innerHTML=modeShell('Online rooms','<section class="card online-team"><div>'+crest(c,'big')+'<div><h2>'+esc(c.name)+'</h2><small>'+Math.round(teamPower(c))+' OVR · '+c.formation+'</small></div></div><div class="online-pickers">'+selectionHtml+'</div></section>'+(roomStatus&&!room?'<div class="notice">'+esc(roomStatus)+'</div>':'')+lobby+'<section class="card"><h3>How to play</h3><p>Choose a team, create or join a room, then play head-to-head using the same controls as career mode. Dream Squad earns progression for completed matches. Keep both tabs open; a peer-to-peer link requires compatible networks. Casual rooms are not ranked.</p></section>');
 document.querySelector('#online-team').onchange=e=>{roomTeam=e.target.value;renderOnline()};
 const clubSelect=document.querySelector('#online-club');if(clubSelect)clubSelect.onchange=e=>{selection=e.target.value;renderOnline()};
 const input=document.querySelector('#room-code');if(input){input.oninput=()=>{roomJoin=cleanCode(input.value);input.value=roomJoin};input.onkeydown=e=>{if(e.key==='Enter')handleRoom('room-join')}}
}
function handleRoom(a){
 if(a==='room-leave'){closeRoom();roomStatus='Room closed.';return renderOnline()}
 if(a==='room-copy'){navigator.clipboard?.writeText(room.code).then(()=>{roomStatus='Code copied. Share it with a friend.';renderOnline()}).catch(()=>{roomStatus='Select and copy the room code above.';renderOnline()});return}
 if(a==='room-start'){room?.start();return}
 if(a!=='room-create'&&a!=='room-join')return;
 if(room)return;
 const host=a==='room-create',code=host?roomCode():roomJoin;
 if(code.length!==8){roomStatus='Enter the full 8-character room code.';return renderOnline()}
 onlineDream=roomTeam==='dream';roomStatus=host?'Opening room…':'Finding room…';
 room=new Room({host,code,team:safeTeam(chosenTeam(),host?'online-home':'online-away'),
 onStatus:s=>{roomStatus=s;if(!match)renderOnline()},
 onReady:()=>{roomStatus=host?'Opponent connected. Start when ready.':'Opponent connected. Waiting for host.';renderOnline()},
 onStart:()=>{const h=host?room.team:room.remoteTeam,a=host?room.remoteTeam:room.team;launchMatch(h,a,host?h.id:a.id,'online')},
 onData:msg=>{
  if(!match||matchKind!=='online')return;
  if(host){if(msg.type==='input')remoteInputAt=performance.now();applyInput(match,msg,performance.now())}
  else if(msg.type==='state'){if(applySnapshot(match,msg)){onlineLast=performance.now();if(match.ended){completeMatch(match.score);overlay()}}}
 },
 onClose:msg=>{if(match?.ended){roomStatus=msg;return}leaveOnline(msg)}
 });
 renderOnline();room.open();
}
function leaveOnline(message){clearMatchInput();resetTouch=null;cancelAnimationFrame(raf);match=null;closeRoom();matchKind='career';mode='online';roomStatus=message;renderOnline()}
function sendAction(key,aim=null){if(!match||match.intro||match.highlight)return;
 if(!aim&&match.ball.owner?.side===match.user&&['pass','smart-pass','x','through','z','loft','clear','shoot','c'].includes(key))aim=match.kickDirection(match.ball.owner);
 if(matchKind==='online'&&!room?.host){if(!['shift','w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(key))room?.send({type:'action',key,aim})}else match.action(key,aim)}
function sendSpace(){if(!match||match.intro||match.highlight)return;const aim=match.ball.owner?.side===match.user?match.kickDirection(match.ball.owner):null;if(matchKind==='online'&&!room?.host)room?.send({type:'space',aim});else match.space(performance.now(),aim)}
function sendTap(index){if(!match||match.intro||match.highlight)return;if(matchKind==='online'&&!room?.host)room?.send({type:'tap-player',index});else match.tapPlayer(index)}
function sendPointer(start,end,radius){if(!match||match.intro||match.highlight)return;if(matchKind==='online'&&!room?.host)room?.send({type:'pointer',start,end,radius});else match.pointerAction(start,end,radius)}
if(state)tierView=readClub().tier;render();

