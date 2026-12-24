// Embervale world constants: one large hand-placed map crossed on foot, horseback and by boat.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 3600, height: 2600 };
export const DAY_SECONDS = 300;
export const PLAYER = { radius: 16, walk: 215, sprint: 330, horse: 470, boat: 300, maxHealth: 100, maxStamina: 100 };

export const LANDMARKS = [
  { id: 'town', name: 'Emberfall Town', x: 620, y: 1500, icon: '⌂', color: '#ffd166' },
  { id: 'windmill', name: 'Old Windmill', x: 1050, y: 1050, icon: '✦', color: '#f4a261' },
  { id: 'forest', name: 'Pinewatch Forest', x: 760, y: 520, icon: '♣', color: '#2a9d8f' },
  { id: 'lake', name: 'Mirror Lake', x: 2050, y: 1650, icon: '≈', color: '#4cc9f0' },
  { id: 'shrine', name: 'Sunken Shrine', x: 2050, y: 1580, icon: '♛', color: '#ffe66d' },
  { id: 'peak', name: 'Ember Peak', x: 2850, y: 480, icon: '▲', color: '#ef476f' },
  { id: 'market', name: 'Dune Market', x: 3050, y: 1450, icon: '◆', color: '#ffb703' },
  { id: 'cave', name: 'Crystal Cave', x: 1650, y: 420, icon: '✧', color: '#b388ff' },
  { id: 'fort', name: 'Ashen Fort', x: 3150, y: 2200, icon: '♜', color: '#e63946' },
  { id: 'falls', name: 'Rainbow Falls', x: 1350, y: 2150, icon: '☂', color: '#90e0ef' },
];

export const ROADS = [
  [[620,1500],[1050,1050],[760,520]],
  [[620,1500],[1250,1500],[1750,1600],[2050,1650]],
  [[1050,1050],[1650,420],[2850,480]],
  [[2050,1650],[2550,1500],[3050,1450],[3150,2200]],
  [[620,1500],[900,1900],[1350,2150],[2050,1650]],
  [[2850,480],[3050,1450]],
];

export const NPCS = [
  { id:'mira', name:'Elder Mira', role:'Town Elder', x:660, y:1420, color:'#9b5de5', hat:'#f15bb5',
    lines:['The Sunken Crown sleeps beneath Mirror Lake.','First, gather 5 ember herbs glowing in the meadows.','They will light your way when the vale turns dark.'] },
  { id:'bram', name:'Bram the Smith', role:'Blacksmith', x:520, y:1580, color:'#bc6c25', hat:'#606c38',
    lines:['Slimes are chewing my fence posts again!','Bonk 4 of them and I will sharpen your blade.','Aim with the mouse, swing with SPACE or click.'] },
  { id:'sella', name:'Sella', role:'Fisher & Ferryman', x:1760, y:1720, color:'#0077b6', hat:'#90e0ef',
    lines:['Take my rowboat from the dock, friend.','Sail to the Sunken Shrine and bring back its pearl.','Press R beside the boat to board or step ashore.'] },
  { id:'juno', name:'Juno', role:'Cartographer', x:1120, y:980, color:'#2a9d8f', hat:'#e9c46a',
    lines:['A real explorer knows the whole vale.','Visit any 4 landmarks — watch them light up on your map.','Press M for the big map. The dashed line is your route.'] },
  { id:'kael', name:'Captain Kael', role:'Fort Warden', x:3000, y:2080, color:'#6a040f', hat:'#adb5bd',
    lines:['The Ash Golem guards the Crown at Ashen Fort.','Ride fast, strike true, and dodge its slam rings.','Bring the Crown home, hero of Embervale.'] },
];

export const QUESTS = [
  { id:'herbs', title:'Herbs for Mira', giver:'mira', need:5, unit:'ember herbs',
    text:'Gather 5 glowing ember herbs in the meadows, then return to Elder Mira.' },
  { id:'slimes', title:'Slime Trouble', giver:'bram', need:4, unit:'slimes bonked',
    text:'Defeat 4 slimes around Emberfall Town for Bram the Smith.' },
  { id:'pearl', title:'The Shrine Pearl', giver:'sella', need:1, unit:'shrine pearl',
    text:'Board Sella\u2019s boat (R at the dock), sail to the Sunken Shrine, take the pearl.' },
  { id:'landmarks', title:'Know the Vale', giver:'juno', need:4, unit:'landmarks visited',
    text:'Visit any 4 landmarks. They are marked on your minimap and big map (M).' },
  { id:'crown', title:'The Sunken Crown', giver:'kael', need:1, unit:'Ash Golem defeated',
    text:'Ride to Ashen Fort, defeat the Ash Golem and claim the Sunken Crown!' },
];

export const BUILDINGS = [
  {x:470,y:1360,w:150,h:110,c:'#e07a5f',roof:'#9d0208',label:'Inn'},
  {x:700,y:1340,w:140,h:105,c:'#f2cc8f',roof:'#bc6c25',label:'Bakery'},
  {x:440,y:1620,w:160,h:115,c:'#81b29a',roof:'#386641',label:'Smithy'},
  {x:720,y:1600,w:150,h:110,c:'#f4f1de',roof:'#3d405b',label:'Library'},
  {x:580,y:1180,w:130,h:150,c:'#e9c46a',roof:'#6a040f',label:'Clock Tower'},
  {x:1020,y:930,w:90,h:150,c:'#d6ccc2',roof:'#7f5539',label:'Windmill'},
  {x:2950,y:1360,w:170,h:110,c:'#ffb703',roof:'#9d4edd',label:'Dune Market'},
  {x:3050,y:2080,w:210,h:160,c:'#6c757d',roof:'#212529',label:'Ashen Fort'},
  {x:1680,y:1630,w:120,h:80,c:'#90e0ef',roof:'#0077b6',label:'Dock Hut'},
];

export function landmarkById(id){ return LANDMARKS.find(l=>l.id===id); }
export function npcById(id){ return NPCS.find(n=>n.id===id); }
