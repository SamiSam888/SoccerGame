// The touch HUD is independent of the match simulation. Coordinates stay in world units.
export const MOBILE_DEAD_ZONE=.13;
export function joystickVector(dx,dy,radius){
 const limit=Math.max(1,radius),distance=Math.hypot(dx,dy);
 if(!Number.isFinite(distance)||distance<=limit*MOBILE_DEAD_ZONE)return {x:0,y:0,knobX:0,knobY:0};
 const amount=Math.min(1,(distance/limit-MOBILE_DEAD_ZONE)/(1-MOBILE_DEAD_ZONE));
 const travel=Math.min(distance,limit),ux=dx/distance,uy=dy/distance;
 return {x:ux*amount,y:uy*amount,knobX:ux*travel,knobY:uy*travel};
}
// Choose a wider camera without stretching the turf or the players. A tall display
// sees nearly the whole pitch vertically; a rotated phone sees more of both halves.
export function mobileViewport(width,height,pitchWidth=2540,pitchHeight=1360){
 const aspect=Math.max(1,width)/Math.max(1,height);
 const h=Math.max(1,Math.min(pitchHeight,pitchWidth/aspect,Math.max(740,height/.58)));
 return {w:Math.max(1,Math.min(pitchWidth,Math.round(h*aspect))),h:Math.round(h)};
}
