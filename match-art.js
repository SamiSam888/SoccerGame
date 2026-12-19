// Original procedural stadium, athlete poses and ball effects.
// Static turf and stands are cached per matchup; no per-frame texture generation.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const stamp=new WeakMap(),hintCache=new WeakMap();
function round(ctx,x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function line(ctx,x1,y1,x2,y2,color,width=2){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function circle(ctx,x,y,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function ellipse(ctx,x,y,rx,ry,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function paintField(ctx,m,p){
 const {width:W,height:H,left:L,right:R,top:T,bottom:B,cx:CX,cy:CY,goal:G}=p;
 ctx.fillStyle='#14242b';ctx.fillRect(-170,-240,W+340,H+480);
 // A proper apron, running track and terraced stands beyond each touchline.
 ctx.fillStyle='#203b3b';ctx.fillRect(L-64,T-54,R-L+128,B-T+108);
 ctx.fillStyle='#305958';ctx.fillRect(L-46,T-38,R-L+92,B-T+76);
 for(const side of [0,1]){
  const y=side?B+54:T-202;
  ctx.fillStyle='#101c29';ctx.fillRect(L-55,y-12,R-L+110,158);
  for(let row=0;row<8;row++){
   const yy=y+row*17;
   ctx.fillStyle=row%2?'#2c3d49':'#344650';ctx.fillRect(L-42,yy,R-L+84,15);
   line(ctx,L-42,yy+15,R+42,yy+15,'#13232d',3);
   for(let i=0;i<Math.floor((R-L+74)/12);i++){
    if(i%28===0||i%28===1)continue;
    const v=(i*73+row*39+side*29)%23;
    const x=L-36+i*12,base=yy+3;
    if(v<18){
     const shirt=[m.clubs[0].color,m.clubs[1].color,'#e5e3ce','#647985','#a2aab0','#c99a63'][v%6];
     round(ctx,x,base+2,8,7,2,shirt);circle(ctx,x+4,base+1,2.4,['#b88a66','#e4bd92','#8f6249'][v%3]);
    }else round(ctx,x,base+2,8,7,2,'#172934');
   }
  }
  // Advertising boards and gangway markings: restrained, team-colored.
  const edge=side?B+23:T-31;
  for(let i=0;i<12;i++){
   const x=L+i*(R-L)/12,col=i%3===0?m.clubs[side].color:i%3===1?'#1b343c':'#d4e3cd';
   round(ctx,x+2,edge,(R-L)/12-4,10,2,col);
   if(i%3===1){ctx.fillStyle='#d5e5d8';ctx.font='bold 8px system-ui';ctx.textAlign='center';ctx.fillText('TOUCHLINE',x+(R-L)/24,edge+8)}
  }
 }
 // Behind-goal terraces and soft pitch-side shadows.
 for(const x of [L-122,R+52]){
  ctx.fillStyle='#182d37';ctx.fillRect(x,T+82,67,B-T-164);
  for(let y=T+90;y<B-90;y+=25){ctx.fillStyle='#324650';ctx.fillRect(x+8,y,51,17);for(let j=0;j<3;j++)circle(ctx,x+17+j*15,y+7,3,['#b4c7bb','#69858a',m.clubs[j%2].color][(j+Math.floor(y/25))%3])}
 }
 ctx.fillStyle='#143e28';ctx.fillRect(L-15,T-13,R-L+30,B-T+26);
 // Mown turf, slight light gradient, fine deterministic grass texture.
 const stride=(R-L)/20;
 for(let i=0;i<20;i++){
  const x=L+i*stride,g=ctx.createLinearGradient(x,T,x+stride,B);
  g.addColorStop(0,i%2?'#328451':'#3b9258');g.addColorStop(.58,i%2?'#2a7848':'#35874e');g.addColorStop(1,i%2?'#236a40':'#2b7846');
  ctx.fillStyle=g;ctx.fillRect(x,T,stride+1,B-T);
 }
 let n=17231;const rand=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<18500;i++){
  const x=L+rand()*(R-L),y=T+rand()*(B-T);
  ctx.fillStyle=i%4===0?'#a9e59220':i%3===0?'#102c2322':'#d2f0b10c';
  ctx.fillRect(x,y,1+rand()*4,1+rand()*2);
 }
 const shade=ctx.createLinearGradient(0,T,0,B);shade.addColorStop(0,'#122d2b35');shade.addColorStop(.12,'#00000000');shade.addColorStop(.85,'#00000000');shade.addColorStop(1,'#15382b40');ctx.fillStyle=shade;ctx.fillRect(L,T,R-L,B-T);
 // Clean, genuine pitch markings and dimensional goals.
 ctx.strokeStyle='#e0edcf';ctx.lineWidth=3;ctx.strokeRect(L,T,R-L,B-T);line(ctx,CX,T,CX,B,'#e0edcf',3);
 ctx.beginPath();ctx.arc(CX,CY,98,0,Math.PI*2);ctx.stroke();circle(ctx,CX,CY,3.2,'#e1eed9');
 for(const side of [0,1]){
  const x=side?R:L,inside=side?-1:1,back=x-inside*34;
  ctx.strokeStyle='#e0edcf';ctx.lineWidth=3;ctx.strokeRect(side?x-250:x,CY-260,250,520);ctx.strokeRect(side?x-85:x,CY-136,85,272);
  circle(ctx,x+inside*174,CY,3,'#e1eed9');
  ctx.beginPath();ctx.arc(x+inside*174,CY,100,side?Math.PI*.70:-Math.PI*.30,side?Math.PI*1.30:Math.PI*.30);ctx.stroke();
  ctx.fillStyle='#122b3080';ctx.fillRect(Math.min(x,back)-3,CY-G+6,40,G*2+9);
  ctx.fillStyle='#cfddd034';ctx.fillRect(Math.min(x,back),CY-G,34,G*2);
  for(let yy=CY-G;yy<=CY+G;yy+=11)line(ctx,x,yy,back,yy+2,'#d3ebdb75',1.15);
  for(let i=7;i<34;i+=7)line(ctx,x-inside*i,CY-G,x-inside*i,CY+G,'#d3ebdb75',1.1);
  line(ctx,back,CY-G,back,CY+G,'#c6d8d0',2.5);
  line(ctx,x,CY-G,back,CY-G,'#f7fcf1',3.3);line(ctx,x,CY+G,back,CY+G,'#f7fcf1',3.3);
  for(const yy of [CY-G,CY+G]){circle(ctx,x+1,yy+2,4.5,'#17362890');circle(ctx,x,yy,3.1,'#fffef3')}
  for(const yy of [T,B]){
   ctx.strokeStyle='#e0edcf';ctx.lineWidth=2;
   ctx.beginPath();ctx.arc(x,yy,15,side?(yy===T?Math.PI/2:Math.PI):yy===T?0:-Math.PI/2,side?(yy===T?Math.PI:Math.PI*1.5):yy===T?Math.PI/2:0);ctx.stroke();
   line(ctx,x,yy,x,yy-18,'#f1f2d5',2);
   ctx.fillStyle='#ffd45d';ctx.beginPath();ctx.moveTo(x,yy-18);ctx.lineTo(x+inside*10,yy-14);ctx.lineTo(x,yy-10);ctx.fill();
  }
 }
}
export function drawStadium(ctx,m,p){
 const {x,y,w,h}=m.camera;
 ctx.fillStyle='#0d1b26';ctx.fillRect(x,y,w,h);
 // Draw rows beyond the cached stadium when a touch camera pans beyond the field.
 const band=48,first=Math.floor(y/band)*band;
 for(let yy=first;yy<y+h;yy+=band){
  ctx.fillStyle=(Math.floor(yy/band)&1)?'#12232d':'#142833';ctx.fillRect(x,yy,w,band-5);
 }
 const canvas=ctx.canvas,doc=canvas?.ownerDocument;
 const key=m.clubs.map(c=>c.color).join('/');
 let item=canvas&&stamp.get(canvas);
 if(!item||item.key!==key){
  if(doc){
   const layer=doc.createElement('canvas');layer.width=p.width+340;layer.height=p.height+480;
   const g=layer.getContext('2d');g.translate(170,240);paintField(g,m,p);
   item={key,layer};stamp.set(canvas,item);
  }
 }
 if(item)ctx.drawImage(item.layer,-170,-240);
 else paintField(ctx,m,p);
}
const skinTones=['#eac198','#b77b58','#d59b72','#86583e','#f1d1ac','#a46e51'];
const hairTones=['#241c1e','#46332a','#66472f','#1a2024','#a37b4b'];
function limb(ctx,x1,y1,x2,y2,fill,width){ctx.lineCap='round';line(ctx,x1,y1,x2,y2,fill,width)}
export function drawAthlete(ctx,p,kit,active,ownBall,tick,ui=1){
 const x=p.x,y=p.y,v=Math.hypot(p.vx||0,p.vy||0),running=v>12,phase=p.phase||0;
 const stride=running?Math.sin(phase)*clamp(v/28,2.5,6.7):0;
 const pose=p.animKind||0,anim=p.anim||0,life=pose===2?.34:pose===3?.30:pose===4?.19:.28;
 const motion=anim>0?Math.sin(Math.PI*clamp(anim/life,0,1)):0;
 const ax=p.animX||0,ay=p.animY||0,side=(p.vx||0)>5?1:(p.vx||0)<-5?-1:p.face||1;
 const dive=p.dive>0?Math.sin(Math.PI*clamp(p.dive/.46,0,1)):0;
 const seed=Math.abs((p.number||0)*17+(p.i||0)*3+(p.side||0)*11),skin=skinTones[seed%skinTones.length],hair=hairTones[seed%hairTones.length];
 ellipse(ctx,x+5,y+9,17+(dive*9),7,'#0c2b2475');
 if(active||ownBall){
  ctx.strokeStyle=active?'#f6eb80':'#ecf8d9aa';ctx.lineWidth=active?3:2;
  ellipse(ctx,x,y+5,20,11,active?'#f8eb8028':'#d8f6ed15');
  ctx.beginPath();ctx.ellipse(x,y+5,20,11,0,0,Math.PI*2);ctx.stroke();
 }
 // Grass spray and impact: deterministic, computed from the short pose timer.
 if(motion&&pose!==4){
  const col=pose===2?'#e6edb8b0':'#b4d9939a';
  for(let i=0;i<5;i++){
   const a=i*2.4,spread=(1-anim/life)*(14+i*2);
   circle(ctx,x-ax*8+Math.cos(a)*spread,y+8-ay*8+Math.sin(a)*spread,1.1+i%2*.5,col);
  }
 }
 ctx.save();ctx.translate(x,y-Math.abs(stride)*.45-dive*5);ctx.scale(1.12,1.12);
 ctx.rotate(dive*(p.diveDir||1)*1.38+(p.vx||0)*.00105+ax*motion*(pose===2?.20:pose===3?.42:.10));
 // Two separately animated legs, boots and socks. Sideward kicks extend
 // toward the actual ball direction rather than just left/right.
 const kick=motion*(pose===2?10:pose===1?6:pose===3?9:0),kickX=ax*kick,kickY=ay*kick;
 const lfoot={x:-5-side*stride*.55,y:13+stride},rfoot={x:5+side*stride*.55+kickX,y:13-stride+kickY-kick*.12};
 limb(ctx,-5,2,lfoot.x,lfoot.y-5,'#172631',6);limb(ctx,5,2,rfoot.x,rfoot.y-5,'#172631',6);
 limb(ctx,lfoot.x,lfoot.y-6,lfoot.x,lfoot.y,'#e7ecdd',5);limb(ctx,rfoot.x,rfoot.y-6,rfoot.x,rfoot.y,'#e7ecdd',5);
 round(ctx,lfoot.x-4,lfoot.y-1,8,5,2,'#10202a');round(ctx,rfoot.x-4,rfoot.y-1,8,5,2,'#10202a');
 line(ctx,lfoot.x-2,lfoot.y+1,lfoot.x+2,lfoot.y+1,'#93a9a7',1);
 line(ctx,rfoot.x-2,rfoot.y+1,rfoot.x+2,rfoot.y+1,'#93a9a7',1);
 // Bent arms, keeper's outstretched gloves, shirt highlight and collar.
 const arm=running?stride*.7:0,reach=dive*10;
 const left={x:-11-reach,y:-3-arm-dive*5},right={x:11+reach,y:-3+arm-dive*5};
 limb(ctx,-7,-8,left.x,left.y,skin,4.3);limb(ctx,7,-8,right.x,right.y,skin,4.3);
 if(p.slot==='GK'){circle(ctx,left.x,left.y,3.2,'#f6f4dd');circle(ctx,right.x,right.y,3.2,'#f6f4dd')}
 round(ctx,-9,-13,18,19,4,kit);round(ctx,-9,-13,18,3.2,2,'#ffffff35');
 ctx.fillStyle='#00000029';ctx.fillRect(5,-9,3,13);line(ctx,-6,-8,-6,3,'#ffffff32',1.8);
 circle(ctx,0,-12,3.1,'#e4efdd92');round(ctx,-3,-15,6,4,2,skin);
 // Differently shaded face and hair, readable silhouette at phone sizes.
 ellipse(ctx,0,-21,6.2,6.5,skin);ellipse(ctx,0,-24,6,3.6,hair);
 ctx.fillStyle='#fff2d32d';ctx.fillRect(-4,-22,2,3);
 circle(ctx,side*2.8,-20.9,.78,'#372c2b');
 ctx.font='bold 9px system-ui';ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.strokeStyle='#192730';ctx.lineWidth=2.2;ctx.strokeText(String(p.number||''),0,-.5);ctx.fillStyle='#fff';ctx.fillText(String(p.number||''),0,-.5);
 ctx.restore();
 if(active){
  const bob=running?Math.sin(tick*9)*1.2:Math.sin(tick*5)*1.4;
  ctx.fillStyle='#fff4a2';ctx.beginPath();ctx.moveTo(x-7,y-37+bob);ctx.lineTo(x+7,y-37+bob);ctx.lineTo(x,y-28+bob);ctx.fill();
  const name=String(p.name||'').split(' ').at(-1),text=p.slot+' '+p.ovr+' · '+name;
  ctx.font='bold '+Math.round(10*ui)+'px system-ui';ctx.textAlign='center';const tw=ctx.measureText(text).width+12*ui;
  round(ctx,x-tw/2,y+23,tw,16*ui,4*ui,'#122a30e8');ctx.fillStyle='#f4f3d4';ctx.fillText(text,x,y+23+11.8*ui);
  round(ctx,x-19,y+23+19*ui,38,3,1.5,'#17383d');round(ctx,x-19,y+23+19*ui,38*clamp(p.energy/100,0,1),3,1.5,p.energy<35?'#ffb36d':'#d2f295');
 }
}
export function drawMatchBall(ctx,b,tick){
 const speed=Math.hypot(b.vx||0,b.vy||0);
 const arc=b.kind==='parry'&&b.over?Math.sin(Math.PI*clamp((.5-b.lock)*2,0,1))*48:
  ['pass','clearance'].includes(b.kind)&&['Throw-in','Corner','Cross','Clearance'].includes(b.delivery)?Math.sin(Math.PI*clamp(1-speed**2/Math.max(1,2*b.decel*b.roll),0,1))*(b.delivery==='Clearance'?62:['Corner','Cross'].includes(b.delivery)?42:20):0;
 if(!b.owner&&speed>210&&(b.kind==='shot'||b.kind==='pass'||b.kind==='clearance'||b.kind==='rebound')){
  const ux=b.vx/speed,uy=b.vy/speed,len=clamp(speed*.055,10,58);
  for(let i=3;i>=1;i--){const f=i/3;circle(ctx,b.x-ux*len*f,b.y-arc-uy*len*f,5.5*(1-f*.65),b.kind==='shot'?['','#fce5a87a','#fce5a840','#fce5a81b'][i]:['','#e2f6df62','#e2f6df36','#e2f6df16'][i])}
 }
 ellipse(ctx,b.x+3,b.y+5,7.1,3.5,arc>10?'#122e2860':'#112b268a');
 ctx.save();ctx.translate(b.x,b.y-arc);ctx.rotate(tick*(b.owner?7:Math.max(5,speed*.028)));
 circle(ctx,0,0,6.2,'#fff8ec');circle(ctx,-1.8,-2.2,2.6,'#ffffff');
 ctx.fillStyle='#253b43';ctx.beginPath();for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*.4,x=Math.cos(a)*2.6,y=Math.sin(a)*2.6;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.fill();
 line(ctx,-4.6,-1,-2,0,'#7d9395',.85);line(ctx,1.5,2,3.8,4,'#7d9395',.85);ctx.restore();
}
export function drawAttackHints(ctx,m,pitch,active){
 const b=m.ball,c=m.camera;
 if(b.target&&b.target.side===m.user&&!b.owner){
  const q=b.target;ctx.strokeStyle='#bdf6d2';ctx.lineWidth=2.5;ctx.setLineDash([5,4]);ctx.beginPath();ctx.ellipse(q.x,q.y+7,20,13,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
 }
 if(!b.owner||b.owner.side!==m.user||m.piece||m.meter||m.paused||m.intro)return;
 const p=b.owner,gx=m.goalX(m.user);
 ctx.strokeStyle='#eaffc7';ctx.lineWidth=3.6;ctx.strokeRect(gx-4,pitch.cy-pitch.goal+4,8,pitch.goal*2-8);
 let info=hintCache.get(m);
 const now=Number.isFinite(m.tick)?m.tick:0,dir=m.movement(),direction= Math.round(dir.x*3)+':'+Math.round(dir.y*3);
 if(!info||info.owner!==p||now-info.at>.19||info.direction!==direction){
  info={owner:p,at:now,direction,pass:m.choosePass(p,true),lead:m.leadOption(p)};hintCache.set(m,info);
 }
 const q=info.pass;
 if(q&&distance(p,q)<540&&m.laneClearance(p,q,p.side)>24){
  ctx.strokeStyle='#d4f8d58c';ctx.lineWidth=2.1;ctx.beginPath();ctx.ellipse(q.x,q.y+7,17,10,0,0,Math.PI*2);ctx.stroke();
 }
 const run=info.lead,ui=clamp(1/(m.screenScale||1),1,2.25);
 const goalEdge=m.dir(m.user)>0?c.x+c.w:c.x,edgeY=clamp(pitch.cy-c.y,45,c.h-70)+c.y;
 const shotEdge=run&&(gx<c.x||gx>c.x+c.w)&&Math.abs(run.x-goalEdge)<92&&Math.abs(run.y-edgeY)<28;
 const visible=run&&!shotEdge&&run.x>c.x+36*ui&&run.x<c.x+c.w-36*ui&&run.y>c.y+45&&run.y<c.y+c.h-85;
 if(visible&&!m.aim){
  const q=run.player,dx=run.x-q.x,dy=run.y-q.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
  ctx.setLineDash([7,6]);line(ctx,q.x,q.y+5,run.x-ux*12,run.y-uy*12,'#bdeeb49f',2.1);ctx.setLineDash([]);
  ctx.strokeStyle='#c8f69b';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(run.x,run.y,12+Math.sin(tickSafe(m)*6)*1.3,0,Math.PI*2);ctx.stroke();circle(ctx,run.x,run.y,4,'#e8ffc8');
  ctx.font='bold '+Math.round(10*ui)+'px system-ui';ctx.textAlign='center';round(ctx,run.x-30*ui,run.y+15,60*ui,14*ui,4,'#14352de8');ctx.fillStyle='#e6ffc7';ctx.fillText('THROUGH',run.x,run.y+15+10.5*ui);
 }
 if(m.aim){
  const e=m.aim.end,q=m.targetAt(e,36);
  if(q){ctx.strokeStyle='#e3ff9c';ctx.lineWidth=3;ctx.beginPath();ctx.arc(q.x,q.y,25,0,Math.PI*2);ctx.stroke()}
  ctx.setLineDash([9,6]);line(ctx,p.x,p.y,e.x,e.y,'#e7ffb7',2.5);ctx.setLineDash([]);
  ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,10,0,Math.PI*2);ctx.stroke();
 }
}
function tickSafe(m){return Number.isFinite(m.tick)?m.tick:0}
