export type MissionAudio = { url: string; assetPath: string; name: string; enabled: boolean; volume: number; loop: boolean; fadeIn: number; fadeOut: number };
export type Mission = {
  id: string; name: string; title: string; description: string; objective: string; enabled: boolean; type: string;
  location: { x: number; z: number }; requiredItems: string[]; reward: number; difficulty: number;
  completion: { kills?: number; zone?: string; item?: string }; previousId: string | null; nextId: string | null;
  music: string; audio: { intro: MissionAudio; during: MissionAudio; complete: MissionAudio }; dialogueIds: string[];
};
export type GameConfig = {
  schemaVersion: number; missions: Mission[]; missionSequence: { default: string[]; paths: { id: string; name: string; sequence: string[] }[] };
  audio: { global: Record<string, MissionAudio>; events: Record<string, MissionAudio> };
  dialogues: { id: string; missionId: string; speaker: string; text: string; enabled: boolean; duration: number; order: number; voice: MissionAudio }[];
  world: Record<string, any>; buildings: { id: string; name: string; type: string; enabled: boolean; preset: string; position: {x:number;y:number;z:number}; rotation: number; scale: number; lights: boolean; furniture: boolean; doors: boolean }[];
  loot: { multiplier: number; respawnSeconds: number; items: {id:string;name:string;emoji:string;enabled:boolean;value:number;quantity:number;description:string;model:string}[] };
  zombies: Record<string, any>; player: Record<string, any>; ui: Record<string, any>;
};
const audio = (): MissionAudio => ({ url: '', assetPath: '', name: '', enabled: true, volume: .6, loop: true, fadeIn: 1, fadeOut: 1 });
const titles = ['মা ফার্মেসী থেকে ওষুধ আনো','থানা থেকে রফিককে উদ্ধার করো','১৫টা জম্বি মেরে কাঁচাবাজারে যাও','করিম গ্যারেজ থেকে কালামকে নাও','হাসপাতালে সর্দার জম্বিকে মেরে ভ্যাকসিন নাও','ভ্যাকসিন নিয়ে নিজের বাড়ি ফেরো'];
export const defaultConfig = (): GameConfig => {
 const missions: Mission[] = titles.map((title,i)=>({id:`m${i+1}`,name:title,title,description:'',objective:title,enabled:true,type:'campaign',location:{x:0,z:0},requiredItems:[],reward:0,difficulty:1,completion:{},previousId:i?`m${i}`:null,nextId:i<5?`m${i+2}`:null,music:'',audio:{intro:audio(),during:audio(),complete:audio()},dialogueIds:[]}));
 const eventNames=['mainMenu','victory','gameOver','boss','zombieEncounter','indoor','outdoor','night','rain'];
 return { schemaVersion:1, missions, missionSequence:{default:missions.map(m=>m.id),paths:[]}, audio:{global:Object.fromEntries(eventNames.map(k=>[k,audio()])),events:{}}, dialogues:[], world:{dayNight:true,timeSpeed:1,weather:'পরিষ্কার',rainIntensity:.5,snowIntensity:.4,fogDensity:.1,windSpeed:.5,ambientLight:.8,sunlight:.7,nightDarkness:.7,skyColor:'#f6c58a'}, buildings:[], loot:{multiplier:1,respawnSeconds:0,items:[['food','খাবার','🍛',40,1],['water','পানি','💧',50,1],['medicine','ওষুধ','💊',38,1],['ammo','গুলি','🟡',0,30],['molotov','মোলোটভ','🍾',0,1],['fuel','জ্বালানি','⛽',0,1],['parts','গাড়ির পার্টস','🔧',0,1]].map(([id,name,emoji,value,quantity])=>({id:String(id),name:String(name),emoji:String(emoji),value:Number(value),quantity:Number(quantity),enabled:true,description:'',model:String(id)}))}, zombies:{multiplier:1,health:1,speed:1,damage:1,detectionRange:1,spawnRate:1,spawnLocations:'',enemyDifficulty:'normal',boss:{health:1.8,speed:.8}}, player:{health:100,stamina:100,hunger:100,thirst:100,movementSpeed:1,sprintSpeed:1,jumpHeight:1,weaponDamage:1,reloadSpeed:1,medicineHealing:38,medicineCooldown:12,inventoryCapacity:30,startingMoney:500,difficulty:'normal'}, ui:{hintMode:'context',subtitles:true,crosshair:true,minimap:true,healthBarColor:'#ff3b4e',staminaBarColor:'#b5e655',showMoney:true,showInventory:true,controlInstructions:true} };
};
export function mergeConfig(value: unknown): GameConfig {
 const defaults=defaultConfig(); if(!value||typeof value!=='object'||Array.isArray(value))return defaults;
 const v=value as Partial<GameConfig>; const merged={...defaults,...v,schemaVersion:1};
 merged.missions=Array.isArray(v.missions)?v.missions.map((m,i)=>({...defaults.missions[i]??{...defaults.missions[0],id:`m${i+1}`,name:`Mission ${i+1}`,title:`Mission ${i+1}`,audio:{intro:audio(),during:audio(),complete:audio()}},...m,audio:{intro:audio(),during:audio(),complete:audio(),...(m as any)?.audio},location:{x:0,z:0,...(m as any)?.location},completion:{...(m as any)?.completion}})):defaults.missions;
 merged.missionSequence={...defaults.missionSequence,...v.missionSequence,default:Array.isArray(v.missionSequence?.default)?v.missionSequence!.default:merged.missions.map(m=>m.id),paths:Array.isArray(v.missionSequence?.paths)?v.missionSequence!.paths:[]};
 merged.audio={...defaults.audio,...v.audio,global:{...defaults.audio.global,...v.audio?.global},events:{...v.audio?.events}};
 merged.dialogues=Array.isArray(v.dialogues)?v.dialogues:[]; merged.buildings=Array.isArray(v.buildings)?v.buildings:[];
 merged.loot={...defaults.loot,...v.loot,items:Array.isArray(v.loot?.items)?v.loot!.items:defaults.loot.items};
 merged.world={...defaults.world,...v.world};merged.zombies={...defaults.zombies,...v.zombies,boss:{...defaults.zombies.boss,...v.zombies?.boss}};merged.player={...defaults.player,...v.player};merged.ui={...defaults.ui,...v.ui};return merged as GameConfig;
}
