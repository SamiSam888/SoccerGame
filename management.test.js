import test from 'node:test';
import assert from 'node:assert/strict';
import {clubs,club,newCareer,lineup,replaceLineup,reshapeLineup,FORMATIONS,TACTICS,upgradeTactics,canPlay} from './league.js';
import {SoccerMatch,PITCH} from './match.js';
import {opponent,newDream} from './dream.js';
import {safeTeam} from './online.js';
const make=(style='Balanced',other='Balanced')=>{
 const [h,a]=clubs();h.tactic=style;a.tactic=other;return new SoccerMatch(h,a,h.id,{random:()=>.5});
};
test('camera follows the moving ball, not a distant controlled player or switch',()=>{
 const m=make();m.setViewport(670,610);const p=m.current(),start=m.camera.x;
 p.x=PITCH.left+10;p.y=90;
 for(let i=0;i<80;i++)m.updateCamera(.03);
 assert.equal(m.camera.x,start);
 m.switch();m.updateCamera(.03);assert.equal(m.camera.x,start);
 m.ball.owner=null;m.ball.x=PITCH.right-40;m.ball.y=PITCH.bottom-100;m.ball.vx=440;
 m.updateCamera(.016);assert(m.camera.x>start&&m.camera.x-start<m.camera.w*.04);
 for(let i=0;i<160;i++)m.updateCamera(.03);
 assert(m.ball.x>=m.camera.x&&m.ball.x<=m.camera.x+m.camera.w);
 assert(m.ball.y>=m.camera.y&&m.ball.y<=m.camera.y+m.camera.h);
});
test('outfield swaps and bench replacements preserve unique XI; goalkeeper restricted',()=>{
 const c=clubs()[0],old=lineup(c),reserve=c.squad.find(p=>!old.some(q=>q.id===p.id)&&p.pos==='CM');
 assert(replaceLineup(c,9,old[1].id));
 let xi=lineup(c);assert.equal(xi[9].id,old[1].id);assert.equal(xi[1].id,old[9].id);
 assert(!replaceLineup(c,0,reserve.id));assert(replaceLineup(c,9,reserve.id));
 xi=lineup(c);assert.equal(xi[9].id,reserve.id);assert.equal(new Set(xi.map(p=>p.id)).size,11);
 c.lineup=Array(11).fill(null);c.lineup[9]=old[1].id;
 assert.equal(lineup(c)[9].id,old[1].id,'partially specified late choices are reserved before autofill');
});
test('all formation changes preserve the chosen players',()=>{
 const c=clubs()[0],ids=lineup(c).map(p=>p.id).sort();
 for(const f of Object.keys(FORMATIONS)){
  reshapeLineup(c,f);assert.deepEqual(lineup(c).map(p=>p.id).sort(),ids);
  assert(lineup(c).every(p=>canPlay(p,p.slot)));
 }
});
test('paused lineup swaps, reshapes and substitutions use the displayed position order',()=>{
 const m=make(),ids=m.sheet().map(p=>p.id).sort();
 assert(!m.swapSlots(1,9));m.paused=true;
 assert(m.swapSlots(1,9));assert(!m.swapSlots(0,1));
 assert(m.changeShape('3-5-2'));assert.deepEqual(m.sheet().map(p=>p.id).sort(),ids);
 const p=m.sheet()[4],out=p.id,bench=m.bench.findIndex(q=>q.pos!=='GK'),incoming=m.bench[bench].id;
 p.energy=20;assert(m.substitute(4,bench));assert.equal(m.sheet()[4].id,incoming);
 assert.equal(m.sheet()[4].energy,100);assert(m.subbedOut.some(q=>q.id===out));
 assert(!m.bench.some(q=>q.id===out));assert(!m.substitute(0,m.bench.findIndex(q=>q.pos!=='GK')));
 for(let i=1;i<5;i++)assert(m.substitute(4,m.bench.findIndex(q=>q.pos!=='GK')));
 assert.equal(m.subs.length,5);assert(!m.substitute(4,0));
});
test('existing career retains user tactic, AI clubs get stable diverse fictional styles',()=>{
 const s=newCareer('0-24');delete s.tacticalVersion;
 s.teams.forEach(c=>c.tactic='Balanced');club(s).tactic='Defensive';
 assert(upgradeTactics(s));assert.equal(club(s).tactic,'Defensive');
 assert.equal(new Set(s.teams.filter(c=>c.id!==s.user).map(c=>c.tactic)).size,Object.keys(TACTICS).length);
 assert(!upgradeTactics(s));
 const styles=new Set(Array.from({length:6},(_,i)=>opponent(newDream(),()=>i/6+.01).tactic));assert(styles.size>=5);
 for(const tactic of Object.keys(TACTICS))assert.equal(safeTeam({...clubs()[0],tactic},'home').tactic,tactic);
});
test('high press adds a second presser; defensive clubs keep a lower line',()=>{
 const m=make('High press');m.kickoff(1);const p=m.ball.owner;p.x=1700;p.y=PITCH.cy;m.syncBall(p);
 const mates=m.ownPlayers(0);Object.assign(mates[5],{x:1640,y:600});Object.assign(mates[7],{x:1610,y:770});Object.assign(mates[8],{x:1730,y:800});
 m.plan(0);assert.equal(mates.filter(q=>q.job==='press2').length,1);
 const high=mates.find(q=>q.slot==='CB').tx;m.paused=true;assert(m.changeTactic('Defensive'));m.plan(0);
 assert.equal(mates.filter(q=>q.job==='press2').length,0);assert(mates.find(q=>q.slot==='CB').tx<high-150);
 assert.equal(m.clubs[0].tactic,'High press','mid-match change must not mutate saved tactic');
});
test('wing play creates wider runners than central attack and possession uses shorter outlets',()=>{
 const m=make('Balanced','Wing play');m.kickoff(1);const p=m.ball.owner;p.x=1300;p.y=PITCH.cy;m.syncBall(p);m.plan(1);
 const width=()=>m.ownPlayers(1).filter(q=>['LW','RW'].includes(q.slot)).reduce((sum,q)=>sum+Math.abs(q.ty-PITCH.cy),0);
 const wide=width();m.tactics[1]='Central attack';m.ownPlayers(1).forEach(q=>q.supportTarget=null);m.plan(1);assert(wide>width()+200);
 const mates=m.ownPlayers(1).filter(q=>q!==p&&q.slot!=='GK');mates.forEach((q,i)=>Object.assign(q,{x:1800+i*30,y:100}));
 p.x=1350;const [short,wing,central]=mates;
 Object.assign(short,{x:1280,y:825});Object.assign(wing,{x:1170,y:1020});Object.assign(central,{x:1030,y:680});
 m.ownPlayers(0).filter(q=>q.slot!=='GK').forEach(q=>Object.assign(q,{x:240,y:100}));
 m.tactics[1]='Possession';assert.equal(m.choosePass(p,false),short);
 m.tactics[1]='Central attack';assert.equal(m.choosePass(p,false),central);
 m.tactics[1]='Wing play';assert.equal(m.choosePass(p,false),wing);
});
