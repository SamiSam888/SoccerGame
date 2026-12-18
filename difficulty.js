// Individual offline match assists. Hard preserves the original simulation.
// These options never modify player ratings, career saves, or online matches.
export const DIFFICULTIES=Object.freeze({
 Easy:Object.freeze({description:'More space to dribble, generous passes and shooting, slower opponents.',
  cpuSpeed:.72,pressGap:92,pressSprint:false,coverRange:80,markWeight:0,markLimit:0,defendDrop:125,defendWidth:1.32,
  cpuTackleRadius:16,cpuTackleChance:.29,cpuTackleScale:.55,cpuTackleCooldown:1.25,userAutoTackle:.74,
  userReceiveShield:1.55,userTurnoverShield:2.40,cpuReceiveShield:.27,cpuTurnoverShield:.68,cpuSettle:1.15,
  interceptRadius:9,receiverRadius:33,userPickup:19,cpuPickup:9,shotBlockRadius:8,
  userPassSpeed:1.10,userPassError:.35,humanLanePenalty:280,shotTime:1.32,shotWidth:.125,shootShield:.77,
  userShotSpread:.65,userShotPower:1.10,cpuShotSpread:1.65,cpuMissBonus:.17,cpuShotPower:.88,keeperSaveDelta:.16,keeperReachDelta:3.5}),
 Medium:Object.freeze({description:'Balanced pressure, more room to pass, and fairer chances on goal.',
  cpuSpeed:.87,pressGap:47,pressSprint:true,coverRange:120,markWeight:.48,markLimit:1,defendDrop:52,defendWidth:1.13,
  cpuTackleRadius:20,cpuTackleChance:.42,cpuTackleScale:.8,cpuTackleCooldown:.85,userAutoTackle:.64,
  userReceiveShield:.92,userTurnoverShield:1.70,cpuReceiveShield:.38,cpuTurnoverShield:.88,cpuSettle:.92,
  interceptRadius:13,receiverRadius:28,userPickup:17,cpuPickup:9,shotBlockRadius:10,
  userPassSpeed:1.045,userPassError:.70,humanLanePenalty:200,shotTime:1.10,shotWidth:.087,shootShield:.42,
  userShotSpread:.83,userShotPower:1.04,cpuShotSpread:1.20,cpuMissBonus:.075,cpuShotPower:.95,keeperSaveDelta:.075,keeperReachDelta:1.7}),
 Hard:Object.freeze({description:'Original challenge: full-speed opponents, tight defense and precise shooting.',
  cpuSpeed:1,pressGap:0,pressSprint:true,coverRange:160,markWeight:1,markLimit:2,defendDrop:0,defendWidth:1,
  cpuTackleRadius:23,cpuTackleChance:.56,cpuTackleScale:1,cpuTackleCooldown:.55,userAutoTackle:.56,
  userReceiveShield:.48,userTurnoverShield:1.15,cpuReceiveShield:.48,cpuTurnoverShield:1.15,cpuSettle:.72,
  interceptRadius:16,receiverRadius:24,userPickup:15,cpuPickup:10,shotBlockRadius:12,
  userPassSpeed:1,userPassError:1,humanLanePenalty:115,shotTime:.94,shotWidth:0,shootShield:0,
  userShotSpread:1,userShotPower:1,cpuShotSpread:1,cpuMissBonus:0,cpuShotPower:1,keeperSaveDelta:0,keeperReachDelta:0})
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
