import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newCareer,advance,club} from './league.js';
import {newDream,reward} from './dream.js';
import {makeBackup,readBackup,writeBackup} from './backup.js';
import {visibleViewport,viewportNeedsReset} from './mobile.js';
import {SoccerMatch,PITCH} from './match.js';

test('manifest installs a standalone app within the GitHub Pages subdirectory with real-sized icons',()=>{
 const manifest=JSON.parse(readFileSync('manifest.webmanifest','utf8'));
 assert.equal(manifest.display,'standalone');assert.equal(manifest.scope,'./');assert.equal(manifest.start_url,'./');
 assert.equal(new URL(manifest.start_url,'https://example.github.io/SoccerGame/manifest.webmanifest').pathname,'/SoccerGame/');
 for(const i of manifest.icons){
  const file=readFileSync(i.src),[w,h]=i.sizes.split('x').map(Number);
  assert.equal(file.readUInt32BE(16),w);assert.equal(file.readUInt32BE(20),h);
 }
 const apple=readFileSync('icons/apple-touch-icon.png');assert.equal(apple.readUInt32BE(16),180);
 const html=readFileSync('index.html','utf8');assert(html.includes('apple-mobile-web-app-capable'));assert(html.includes('viewport-fit=cover'));assert(html.includes('rel="manifest"'));
});
test('offline shell includes all current first-party modules and referenced styles',()=>{
 const html=readFileSync('index.html','utf8'),worker=readFileSync('sw.js','utf8');
 const assets=[...worker.matchAll(/['"](\.\/[^'"]+)['"]/g)].map(m=>m[1]).filter(path=>path.includes('.')&&path!=='./');
 const module=html.match(/src="(app\.js\?v=\d+)"/)[1],style=html.match(/href="(style\.css\?v=\d+)"/)[1];
 const queue=['./'+module,'./'+style],visited=new Set();
 while(queue.length){
  const asset=queue.pop();if(visited.has(asset))continue;visited.add(asset);
  assert(assets.includes(asset),'missing offline file '+asset);
  const source=readFileSync(asset.split('?')[0],'utf8');
  for(const m of source.matchAll(/from ['"](\.\/[^'"]+)['"]/g))queue.push(m[1]);
 }
});
test('visual viewport uses the actual visible phone area; chrome resizing does not interrupt joystick input',()=>{
 const full=visibleViewport(390,844,{width:390,height:728.7,scale:1,offsetLeft:0,offsetTop:8});
 assert.deepEqual(full,{width:390,height:728,x:0,y:8});
 const toolbar=visibleViewport(390,844,{width:390,height:676,scale:1});
 assert(!viewportNeedsReset(full,toolbar));
 assert(viewportNeedsReset(full,visibleViewport(844,390,{width:844,height:340,scale:1})));
 assert.deepEqual(visibleViewport(320,568,null),{width:320,height:568,x:0,y:0});
});
test('slight mobile viewport resizes preserve camera center rather than snapping to the ball',()=>{
 const [h,a]=newCareer('0-24').teams,m=new SoccerMatch(h,a,h.id);
 m.setViewport(600,1100);const {x,y,w,h:height}=m.camera;
 m.ball.x=PITCH.right;
 m.setViewport(600,1000,true);
 assert.equal(m.camera.x,x);
 assert.equal(m.camera.y+500,y+height/2);
});
test('export/import round trips completed career, Dream Squad and difficulty without changing their content',()=>{
 const s=newCareer('0-24'),d=newDream();advance(s,[2,0],()=>.5);reward(d,[3,1],d.club.squad.slice(0,11).map(p=>p.id));
 const b=readBackup(makeBackup(s,d,'Medium'));
 assert.deepEqual(b.career,JSON.parse(JSON.stringify(s)));
 assert.deepEqual(b.dream,JSON.parse(JSON.stringify(d)));assert.equal(b.difficulty,'Medium');
 const storage=new Map(),adapter={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 writeBackup(adapter,b);assert.equal(JSON.parse(storage.get('touchline-career-v1')).week,1);assert.equal(JSON.parse(storage.get('touchline-dream-v1')).matches,1);assert.equal(storage.get('touchline-difficulty-v1'),'Medium');
});
test('invalid save files and unsafe IDs are rejected; a failed restore rolls back storage',()=>{
 assert.throws(()=>readBackup('{}'));
 const s=newCareer('0-24'),d=newDream();s.teams[0].squad[0].id='"><img src=x onerror=alert(1)>';
 assert.throws(()=>readBackup(makeBackup(s,d,'Hard')));
 const old=new Map([['touchline-career-v1','original']]);
 const adapter={getItem:k=>old.get(k)??null,setItem:(k,v)=>{if(k==='touchline-dream-v1')throw Error('quota');old.set(k,v)},removeItem:k=>old.delete(k)};
 assert.throws(()=>writeBackup(adapter,readBackup(makeBackup(newCareer('0-24'),d,'Easy'))));
 assert.equal(old.get('touchline-career-v1'),'original');
});
