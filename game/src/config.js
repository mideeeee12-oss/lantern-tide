// Lantern Tide data: twelve species, four spots, four times of day and
// the tackle shop. Every fish has a home spot, a favourite hour and a
// depth it keeps to, so where and when you cast changes what bites.

// pattern: plain | stripes | spots | bands | glow
export const SPECIES = [
  { id:'minnow',  name:'Silver Minnow',   rarity:1, len:[9,16],   kg:[0.04,0.12], value:4,   strength:0.25,
    depth:0.18, spot:'pier',  phase:'dawn',  body:'#cfe6ef', belly:'#f4fbff', fin:'#8fb8c9', pattern:'plain' },
  { id:'perch',   name:'Harbor Perch',    rarity:1, len:[18,30],  kg:[0.3,0.8],   value:9,   strength:0.4,
    depth:0.35, spot:'pier',  phase:'morning', body:'#7fae6d', belly:'#e8f0c8', fin:'#e0a458', pattern:'bands' },
  { id:'bream',   name:'Sunset Bream',    rarity:2, len:[24,40],  kg:[0.6,1.6],   value:18,  strength:0.55,
    depth:0.45, spot:'pier',  phase:'dusk',  body:'#e08a5a', belly:'#ffd9a8', fin:'#b85c3e', pattern:'spots' },
  { id:'carp',    name:'Reed Carp',       rarity:2, len:[35,58],  kg:[1.2,3.4],   value:26,  strength:0.7,
    depth:0.6,  spot:'cove',  phase:'morning', body:'#b08a4f', belly:'#eed9ae', fin:'#7d5f33', pattern:'plain' },
  { id:'mackerel',name:'Striped Mackerel',rarity:2, len:[28,45],  kg:[0.5,1.4],   value:22,  strength:0.8,
    depth:0.3,  spot:'channel', phase:'dawn', body:'#4f7fa8', belly:'#e6f2f8', fin:'#33597a', pattern:'stripes' },
  { id:'trout',   name:'Coral Trout',     rarity:3, len:[38,62],  kg:[1.4,3.8],   value:48,  strength:0.95,
    depth:0.55, spot:'cove',  phase:'dusk',  body:'#d96a7a', belly:'#ffd6c2', fin:'#a83e55', pattern:'spots' },
  { id:'eel',     name:'Lantern Eel',     rarity:3, len:[55,90],  kg:[1.0,2.6],   value:64,  strength:1.0, eel:true,
    depth:0.8,  spot:'rocks', phase:'night', body:'#5a6fb8', belly:'#c9d4ff', fin:'#3c4c8a', pattern:'glow' },
  { id:'koi',     name:'Golden Koi',      rarity:4, len:[40,66],  kg:[1.8,4.5],   value:130, strength:1.05,
    depth:0.4,  spot:'cove',  phase:'dawn',  body:'#f2b63c', belly:'#ffe9b0', fin:'#e07f2e', pattern:'spots' },
  { id:'lantern', name:'Deep Lanternfish',rarity:4, len:[30,52],  kg:[0.9,2.4],   value:150, strength:1.15,
    depth:0.92, spot:'channel', phase:'night', body:'#3a4a7a', belly:'#8fa8d8', fin:'#26335c', pattern:'glow' },
  { id:'tuna',    name:'Storm Tuna',      rarity:4, len:[80,130], kg:[8,22],      value:210, strength:1.6,
    depth:0.5,  spot:'channel', phase:'morning', body:'#3f6d96', belly:'#dfeef6', fin:'#e8c84a', pattern:'stripes' },
  { id:'sturgeon',name:'Ancient Sturgeon',rarity:5, len:[110,170],kg:[14,34],     value:420, strength:1.9,
    depth:0.85, spot:'channel', phase:'dusk',  body:'#6d7a72', belly:'#cfd8cc', fin:'#47524b', pattern:'bands' },
  { id:'marlin',  name:'Prism Marlin',    rarity:5, len:[150,230],kg:[24,58],     value:650, strength:2.2, bill:true,
    depth:0.42, spot:'rocks', phase:'dusk',  body:'#5a4fb8', belly:'#e6e2ff', fin:'#e85a9a', pattern:'stripes' },
];
export const speciesById = (id) => SPECIES.find((s) => s.id === id);

export const SPOTS = [
  { id:'pier',    name:'Harbor Pier',   key:'1', note:'Steady bites',    depthBias:0,    tint:'#2e6d8e' },
  { id:'cove',    name:'Reed Cove',     key:'2', note:'Shy rarities',    depthBias:0.08, tint:'#2e7d6b' },
  { id:'channel', name:'Deep Channel',  key:'3', note:'Big, hard fights', depthBias:0.22, tint:'#274a7d' },
  { id:'rocks',   name:'Lantern Rocks', key:'4', note:'Glow after dark', depthBias:0.12, tint:'#3a4a8e' },
];

export const PHASES = [
  { id:'dawn',    name:'Dawn',    icon:'☀', sky:['#2c3e6e','#e88a6a','#ffd9a0'], sun:[0.72,0.30], sunColor:'#ffb37a',
    water:['#3d7d9e','#1d4a66'], dark:0.25 },
  { id:'morning', name:'Morning', icon:'☀', sky:['#5aa8d8','#a8dcf0','#eaf7ff'], sun:[0.78,0.16], sunColor:'#fff3b0',
    water:['#4a9ec2','#22607f'], dark:0 },
  { id:'dusk',    name:'Dusk',    icon:'◐', sky:['#2a2a5e','#c85a7a','#ffb37a'], sun:[0.66,0.34], sunColor:'#ff9a5a',
    water:['#3a6d9e','#1c3f63'], dark:0.35 },
  { id:'night',   name:'Night',   icon:'☾', sky:['#0a1230','#1c2a52','#33507a'], sun:[0.80,0.18], sunColor:'#f4f0d8',
    water:['#274a72','#122c4a'], dark:0.65 },
];

// Tackle: levels bought with coins from the day's catch.
export const GEAR = [
  { id:'rod',  name:'Rod',  note:'reel power', prices:[0, 60, 150, 320] },
  { id:'line', name:'Line', note:'stronger', prices:[0, 50, 130, 280] },
  { id:'reel', name:'Reel', note:'tires fish', prices:[0, 55, 140, 300] },
];
export const BAITS = [
  { id:'worm',   name:'Worm',      note:'honest, everyday',      rare:0,    deep:0 },
  { id:'shrimp', name:'Shrimp',    note:'rarer fish notice',     rare:0.5,  deep:0.1 },
  { id:'glow',   name:'Glow Lure', note:'deep + night rarities', rare:0.9,  deep:0.45 },
];

export const DAY_SECONDS = 240;      // one harbor day, dawn to night
export const PHASE_SECONDS = 60;
