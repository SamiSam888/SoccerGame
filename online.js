import {TACTICS} from './league.js?v=13';
// Private, casual peer-to-peer rooms. Only the host advances the match simulation.
const PREFIX='touchline-room-v1-';
const ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const PROTOCOL=2;
const keys=new Set(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','shift','press']);
const actions=new Set(['q','pass','shoot','x','z','c','smart-pass','through','loft','clear','shoot-switch','press-select']);
let library;
function peerLibrary(){
 if(globalThis.Peer)return Promise.resolve(globalThis.Peer);
 if(!library)library=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  const timer=setTimeout(()=>{script.remove();reject(Error('Could not load the online service. Try again.'))},12000);
  script.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
  script.onload=()=>{clearTimeout(timer);globalThis.Peer?resolve(globalThis.Peer):reject(Error('Online service unavailable.'))};
  script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('Online service could not load. Check your connection.'))};
  document.head.append(script);
 }).catch(e=>{library=null;throw e});
 return library;
}
export function roomCode(){const bytes=new Uint8Array(8);crypto.getRandomValues(bytes);return Array.from(bytes,n=>ALPHABET[n%ALPHABET.length]).join('')}
export function cleanCode(code){return String(code).toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,8)}
export function safeTeam(c,id){
 const validPos=new Set(['GK','LB','CB','RB','CM','DM','AM','LM','RM','LW','RW','ST']);
 const shapes=new Set(['4-3-3','4-4-2','3-5-2','4-2-3-1']);
 if(!c||!Array.isArray(c.squad)||c.squad.length<11||c.squad.length>60||!shapes.has(c.formation))throw Error('Invalid team');
 const text=(v,len)=>String(v||'').replace(/[<>\x00-\x1f]/g,'').slice(0,len);
 const num=(v,min,max,def)=>Number.isFinite(v)?Math.max(min,Math.min(max,Math.round(v))):def;
 const used=new Set();
 const squad=c.squad.map((p,i)=>{
  if(!p||!validPos.has(p.pos)||typeof p.id!=='string'||used.has(p.id))throw Error('Invalid player');
  used.add(p.id);
  return {id:text(p.id,100),name:text(p.name,60)||'Player '+(i+1),pos:p.pos,number:num(p.number,1,99,i+1),ovr:num(p.ovr,35,99,55),pace:num(p.pace,35,99,55),shot:num(p.shot,35,99,55),pass:num(p.pass,35,99,55),def:num(p.def,35,99,55),stamina:num(p.stamina,35,99,55),age:num(p.age,16,45,24)};
 });
 if(!squad.some(p=>p.pos==='GK')||squad.filter(p=>p.pos!=='GK').length<10)throw Error('A goalkeeper and ten outfield players are required');
 return {id,name:text(c.name,42)||'Away team',short:text(c.short,5)||'FC',color:/^#[0-9a-f]{6}$/i.test(c.color)?c.color:'#d76d86',formation:c.formation,tactic:Object.hasOwn(TACTICS,c.tactic)?c.tactic:'Balanced',lineup:Array.isArray(c.lineup)?c.lineup.slice(0,11).map(x=>text(x,100)):[],squad};
}
export class Room{
 constructor({host,code,team,onStatus,onReady,onStart,onData,onClose}){
  Object.assign(this,{host,code,team,onStatus,onReady,onStart,onData,onClose,peer:null,conn:null,closed:false,ready:false,started:false});
 }
 async open(){
  try{
   const Peer=await peerLibrary();if(this.closed)return;
   this.peer=this.host?new Peer(PREFIX+this.code):new Peer();
   const fail=e=>this.fail(e?.type==='peer-unavailable'?'Room not found. Check the code and ask the host to stay on the lobby.':e?.type==='unavailable-id'?'Room code already exists. Create a new room.':'Online connection failed. Try again or use a different network.');
   this.peer.on('error',fail);
   this.peer.on('open',()=>{
    if(this.closed)return;
    if(this.host)this.onStatus('Room open. Share your code with a friend.');
    else{this.onStatus('Connecting to host…');this.attach(this.peer.connect(PREFIX+this.code,{reliable:true,serialization:'json'}))}
   });
   this.peer.on('connection',conn=>{if(!this.host||this.conn){conn.on('open',()=>conn.close());return}this.attach(conn)});
   this.timer=setTimeout(()=>{if(!this.closed&&!this.ready&&!this.host)this.fail('Connection timed out. Check the room code or try another network.');else if(!this.closed&&!this.peer?.open&&!this.ready)this.fail('Could not reach the signaling service.')},20000);
  }catch(e){this.fail(e.message)}
 }
 attach(conn){
  this.conn=conn;
  conn.on('open',()=>{if(this.closed)return;this.onStatus('Connected. Exchanging squads…');if(!this.host)this.send({type:'hello',version:PROTOCOL,team:this.team})});
  conn.on('data',msg=>{
   if(this.closed||!msg||typeof msg!=='object')return;
   try{
    if(this.host&&msg.type==='hello'&&!this.ready){
     if(msg.version!==PROTOCOL)throw Error('Version mismatch. Both players must refresh.');
     this.remoteTeam=safeTeam(msg.team,'online-away');this.ready=true;this.send({type:'welcome',version:PROTOCOL,team:this.team});this.onReady(this.remoteTeam);
    }else if(!this.host&&msg.type==='welcome'&&!this.ready){
     if(msg.version!==PROTOCOL)throw Error('Version mismatch. Both players must refresh.');
     this.remoteTeam=safeTeam(msg.team,'online-home');this.ready=true;this.onReady(this.remoteTeam);
    }else if(!this.host&&msg.type==='start'&&this.ready&&!this.started){
     this.started=true;this.onStart();
    }else if(this.started)this.onData(msg);
   }catch(e){this.fail(e.message||'Invalid room data.')}
  });
  conn.on('close',()=>this.fail('Your opponent disconnected.'));
  conn.on('error',()=>this.fail('The peer connection failed. Try another network.'));
  setTimeout(()=>{if(!this.closed&&!this.ready&&this.conn===conn)this.fail('The other player could not be reached.')},18000);
 }
 start(){if(!this.host||!this.ready||this.started)return;this.started=true;this.send({type:'start'});this.onStart()}
 send(msg){if(this.conn?.open&&!this.closed){try{this.conn.send(msg)}catch{this.fail('Connection interrupted.')}}}
 fail(message){if(this.closed)return;this.close();this.onClose(message)}
 close(){if(this.closed)return;this.closed=true;clearTimeout(this.timer);try{this.conn?.close();this.peer?.destroy()}catch{}}
}
const pfields=['x','y','vx','vy','energy','face','shield','anim','phase','dive','diveDir','animKind','animX','animY','dribbleX','dribbleY'];
const bfields=['x','y','vx','vy','lock','last','kind','delivery','over','decel','roll','header'];
export function snapshot(m){
 const idx=p=>p?m.players.indexOf(p):-1;
 const remote=m.multiplayer?m.withControl(1,()=>m.current()):m.controls[1]?.active;
 const highlight=m.highlight&&m.replayRemaining>0?{id:m.highlight.id,side:m.highlight.side,scorer:m.highlight.scorer,minute:m.highlight.minute,score:m.highlight.score}:null;
 return {type:'state',intro:!!m.intro,highlight,replayRemaining:m.replayRemaining,players:m.players.map(p=>pfields.map(k=>p[k]??0)),ball:bfields.map(k=>m.ball[k]??null),owner:idx(m.ball.owner),target:idx(m.ball.target),score:[...m.score],elapsed:m.elapsed,half:m.half,tick:m.tick,flash:m.flash,event:m.event,stats:m.stats.map(s=>({...s})),active:idx(remote),ended:m.ended,paused:m.paused,piece:m.piece?.type??null,meter:m.meter?.player.side===1?{center:m.meter.center,width:m.meter.width,progress:m.meter.progress,distance:m.meter.distance,maxRange:m.meter.maxRange,player:idx(m.meter.player)}:null};
}
export function applySnapshot(m,s){
 if(!Array.isArray(s.players)||s.players.length!==22||!Array.isArray(s.ball)||!Array.isArray(s.score)||!s.stats?.length)return false;
 const at=i=>m.players[i]||null;
 s.players.forEach((values,i)=>pfields.forEach((k,j)=>{if(Number.isFinite(values[j]))m.players[i][k]=values[j]}));
 bfields.forEach((k,j)=>{m.ball[k]=s.ball[j]});
 m.ball.owner=at(s.owner);m.ball.target=at(s.target);
 m.active=at(s.active)||m.nearest(1,m.ball);m.seenPossession=m.possessionSerial;
 Object.assign(m,{score:s.score,elapsed:s.elapsed,half:s.half,tick:s.tick,flash:s.flash,event:String(s.event).slice(0,100),stats:s.stats,ended:!!s.ended,paused:!!s.paused,piece:s.piece?{type:s.piece}:null,meter:s.meter?{...s.meter,player:at(s.meter.player)}:null});
 if(s.intro===false)m.intro=false;
 if(s.highlight&&Number.isFinite(s.replayRemaining)&&s.replayRemaining>0&&[0,1].includes(s.highlight.side)&&Number.isInteger(s.highlight.id)){
  const g=s.highlight;
  m.receiveHighlight({id:g.id,side:g.side,scorer:String(g.scorer).slice(0,100),minute:Math.max(1,Math.min(90,Number(g.minute)||1)),score:[...m.score]},Math.min(5,s.replayRemaining));
 }else{m.receiveHighlight(null,0);if(!m.intro&&!m.paused&&!m.ended)m.replayBuffer.record(m)}
 return true;
}
export function applyInput(m,msg,now){
 if(!m||m.ended||!msg)return;
 m.withControl(1,()=>{
  if(msg.type==='input'&&Array.isArray(msg.keys)){m.clearInput();for(const k of msg.keys.slice(0,12))if(keys.has(k))m.input.add(k);if(Number.isFinite(msg.stick?.x)&&Number.isFinite(msg.stick?.y))m.setStick(msg.stick.x,msg.stick.y)}
  if(msg.type==='action'&&actions.has(msg.key)){const a=msg.aim,mag=Math.hypot(a?.x,a?.y);m.action(msg.key,Number.isFinite(mag)&&mag>.15?{x:a.x/mag,y:a.y/mag}:null)}
  if(msg.type==='space')m.space(now,msg.aim);
  if(msg.type==='tap-player'&&Number.isInteger(msg.index)&&msg.index>=0&&msg.index<22)m.tapPlayer(msg.index);
  if(msg.type==='pointer'&&[msg.start?.x,msg.start?.y,msg.end?.x,msg.end?.y,msg.radius].every(Number.isFinite)){
   const point=p=>({x:Math.max(0,Math.min(2540,p.x)),y:Math.max(0,Math.min(1360,p.y))});
   m.pointerAction(point(msg.start),point(msg.end),Math.max(20,Math.min(80,msg.radius)));
  }
 });
}
export const movementKeys=input=>[...input].filter(k=>keys.has(k));
