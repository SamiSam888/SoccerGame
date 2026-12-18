import test from 'node:test';
import assert from 'node:assert/strict';
import {joystickVector,mobileViewport} from './mobile.js';
import {clubs} from './league.js';
import {SoccerMatch} from './match.js';
import {applyInput} from './online.js';
test('joystick dead zone, analog magnitude and diagonal clamp',()=>{
 assert.deepEqual(joystickVector(2,2,36),{x:0,y:0,knobX:0,knobY:0});
 const partial=joystickVector(20,0,36),diagonal=joystickVector(90,-90,36);
 assert(partial.x>0&&partial.x<1);assert.equal(partial.y,0);
 assert(Math.abs(Math.hypot(diagonal.x,diagonal.y)-1)<1e-10);
 assert(Math.abs(Math.hypot(diagonal.knobX,diagonal.knobY)-36)<1e-10);
 assert(diagonal.x>0&&diagonal.y<0);
});
test('mobile camera fills phone screen, bounds and aspect remain valid',()=>{
 for(const [w,h] of [[390,844],[844,390],[320,568],[568,320],[1024,768]]){
  const c=mobileViewport(w,h);assert(c.w<=2540&&c.h<=1360);
  assert(Math.abs(c.w/c.h-w/h)<.005);
  const oldHeight=Math.min(1360,2540/(w/h),Math.max(740,h/.58));
  assert(Math.abs(c.h-oldHeight*.88)<1,'12% closer than previous mobile view');
 }
});
test('stick controls player at proportional speed; keyboard still takes precedence',()=>{
 const teams=clubs(),h=teams[0],a=teams[1],m=new SoccerMatch(h,a,h.id,{random:()=>.4});
 const p=m.ball.owner,x=p.x,y=p.y;
 m.setStick(.5,0);m.moveControlled(p,.03);const partial=p.x-x;assert(partial>0);assert.equal(p.y,y);
 p.x=x;m.setStick(1,0);m.moveControlled(p,.03);const full=p.x-x;
 assert(full>partial*1.9&&full<partial*2.1);
 m.input.add('arrowup');assert.deepEqual(m.movement(),{x:0,y:-1});
 m.clearInput();assert.deepEqual(m.movement(),{x:0,y:0});
});
test('online player analog stick stays independent and is cleared on neutral frames',()=>{
 const teams=clubs(),h=teams[0],a=teams[1],m=new SoccerMatch(h,a,h.id,{multiplayer:true});
 m.setStick(0,1);applyInput(m,{type:'input',keys:[],stick:{x:3,y:4}},0);
 assert.deepEqual(m.movement(),{x:0,y:1});
 m.withControl(1,()=>assert.deepEqual(m.movement(),{x:.6,y:.8}));
 applyInput(m,{type:'input',keys:['arrowleft']},10);
 m.withControl(1,()=>{assert.deepEqual(m.stick,{x:0,y:0});assert.deepEqual(m.movement(),{x:-1,y:0})});
});
