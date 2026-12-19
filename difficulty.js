// Offline difficulty separates defensive pressure from attacking speed and decision-making.
// These options never modify player ratings, career saves, or online matches.
export const DIFFICULTIES=Object.freeze({
 Easy:Object.freeze({description:'More space to dribble, generous passes and shooting, slower opponents.',
  cpuSpeed:.72,attackSpeed:.86,cpuPassSpeed:.98,cpuPassError:1.08,cpuReceiver:20,pressGap:92,pressSprint:false,coverRange:80,markWeight:0,markLimit:0,defendDrop:125,defendWidth:1.32,
  cpuTackleRadius:16,cpuTackleChance:.29,cpuTackleScale:.55,cpuTackleCooldown:1.25,userAutoTackle:.74,
  userReceiveShield:1.55,userTurnoverShield:2.40,cpuReceiveShield:.27,cpuTurnoverShield:.68,cpuSettle:1.15,
  interceptRadius:9,receiverRadius:33,userPickup:19,cpuPickup:9,shotBlockRadius:8,
  userPassSpeed:1.10,userPassError:.35,humanLanePenalty:280,shotTime:1.32,shotWidth:.125,shootShield:.77,
  userShotSpread:.65,userShotPower:1.10,cpuShotSpread:1.65,cpuMissBonus:.17,cpuShotPower:.88,keeperSaveDelta:.16,keeperReachDelta:3.5}),
 Medium:Object.freeze({description:'Balanced challenge: organized pressure, smart passing, and purposeful attacks.',
  cpuSpeed:.92,attackSpeed:1.07,cpuPassSpeed:1.14,cpuPassError:.64,cpuReceiver:26,pressGap:18,pressSprint:true,coverRange:145,markWeight:.62,markLimit:1,defendDrop:52,defendWidth:1.13,
  cpuTackleRadius:22,cpuTackleChance:.53,cpuTackleScale:.9,cpuTackleCooldown:.72,userAutoTackle:.44,
  userReceiveShield:.78,userTurnoverShield:1.45,cpuReceiveShield:.70,cpuTurnoverShield:1.35,cpuSettle:.38,
  interceptRadius:13,receiverRadius:28,userPickup:17,cpuPickup:15,shotBlockRadius:10,
  userPassSpeed:1.045,userPassError:.70,humanLanePenalty:200,shotTime:1.10,shotWidth:.087,shootShield:.42,
  userShotSpread:.83,userShotPower:1.04,cpuShotSpread:1.05,cpuMissBonus:.035,cpuShotPower:1,keeperSaveDelta:.075,keeperReachDelta:1.7}),
 Hard:Object.freeze({description:'Stronger pressing and more accurate attacks, without a sudden loss of control assists.',
  cpuSpeed:1,attackSpeed:1.07,cpuPassSpeed:1.16,cpuPassError:.62,cpuReceiver:27,pressGap:0,pressSprint:true,coverRange:160,markWeight:1,markLimit:2,defendDrop:0,defendWidth:1,
  cpuTackleRadius:23,cpuTackleChance:.56,cpuTackleScale:1,cpuTackleCooldown:.68,userAutoTackle:.56,
  userReceiveShield:.66,userTurnoverShield:1.30,cpuReceiveShield:.70,cpuTurnoverShield:1.35,cpuSettle:.35,
  interceptRadius:16,receiverRadius:26,userPickup:16,cpuPickup:14,shotBlockRadius:12,
  userPassSpeed:1,userPassError:.86,humanLanePenalty:165,shotTime:1.03,shotWidth:.069,shootShield:.27,
  userShotSpread:.90,userShotPower:1,cpuShotSpread:1,cpuMissBonus:0,cpuShotPower:1,keeperSaveDelta:.025,keeperReachDelta:.55})
});
export const DEFAULT_DIFFICULTY='Easy';
export const validDifficulty=name=>Object.hasOwn(DIFFICULTIES,name);
export const difficultyProfile=(name='Hard')=>validDifficulty(name)?DIFFICULTIES[name]:DIFFICULTIES.Hard;
export function loadDifficulty(storage){
 try{const value=storage?.getItem('touchline-difficulty-v1');if(validDifficulty(value))return value}catch{}
 return DEFAULT_DIFFICULTY;
}
export function saveDifficulty(storage,name){
 if(!validDifficulty(name))return false;
 try{storage?.setItem('touchline-difficulty-v1',name);return true}catch{return false}
}
