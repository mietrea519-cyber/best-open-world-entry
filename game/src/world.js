// Deterministic terrain, scatter and collision for the Embervale map.
import { WORLD, BUILDINGS, ROADS } from './config.js';

export function makeRng(seed){
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const hash = (x,y) => { const v = Math.sin(x*127.1 + y*311.7) * 43758.5453; return v - Math.floor(v); };
export function noise(x,y){
  const xi=Math.floor(x), yi=Math.floor(y), xf=x-xi, yf=y-yi;
  const u=xf*xf*(3-2*xf), v=yf*yf*(3-2*yf);
  return hash(xi,yi)*(1-u)*(1-v)+hash(xi+1,yi)*u*(1-v)+hash(xi,yi+1)*(1-u)*v+hash(xi+1,yi+1)*u*v;
}

export const LAKE = { x:2050, y:1650, rx:430, ry:300 };
export function inLake(x,y,pad=0){
  const dx=(x-LAKE.x)/(LAKE.rx+pad), dy=(y-LAKE.y)/(LAKE.ry+pad);
  const island = Math.hypot(x-2050,y-1580) < 95;
  return dx*dx+dy*dy < 1 && !island;
}
export function biomeAt(x,y){
  if (inLake(x,y,26)) return 'water';
  if (x>2550 && y<950) return 'peak';
  if (x>2500 && y>1050 && y<1900) return 'dune';
  if (x<1250 && y<900) return 'forest';
  if (y>1950 && x<1750) return 'meadow';
  if (Math.hypot(x-620,y-1500)<430) return 'town';
  return noise(x/420,y/420) > 0.62 ? 'woods' : 'grass';
}
export const BIOME_COLORS = {
  grass:['#5daa76','#57a773','#63b17e'], meadow:['#86b96e','#7fb069','#8fc178'],
  forest:['#35775a','#2d6a4f','#3c8262'], woods:['#468f6e','#40916c','#4c9a75'],
  town:['#a9c96a','#a7c957','#b2d173'], dune:['#ecc97a','#e9c46a','#f0d08a'],
  peak:['#93a1b5','#8d99ae','#9dabbd'], water:['#219ebc','#1d97b5','#28a8c6'],
};

function distToSegment(px,py,x1,y1,x2,y2){
  const dx=x2-x1, dy=y2-y1, len=dx*dx+dy*dy || 1;
  const t=Math.max(0,Math.min(1,((px-x1)*dx+(py-y1)*dy)/len));
  return Math.hypot(px-(x1+dx*t), py-(y1+dy*t));
}
export function onRoad(x,y){
  for (const road of ROADS) for (let i=0;i<road.length-1;i++)
    if (distToSegment(x,y,road[i][0],road[i][1],road[i+1][0],road[i+1][1]) < 42) return true;
  return false;
}

export function scatterWorld(){
  const rng = makeRng(20261224);
  const trees=[], rocks=[], flowers=[], herbs=[], crystals=[];
  let guard=0;
  while (trees.length<520 && guard++<9000){
    const x=60+rng()*(WORLD.width-120), y=60+rng()*(WORLD.height-120), b=biomeAt(x,y);
    if (!['forest','woods','grass','meadow'].includes(b) || onRoad(x,y)) continue;
    if (Math.hypot(x-620,y-1500)<300) continue;
    trees.push({x,y,s:0.75+rng()*0.8,hue:rng()});
  }
  guard=0;
  while (rocks.length<170 && guard++<4000){
    const x=60+rng()*(WORLD.width-120), y=60+rng()*(WORLD.height-120);
    if (inLake(x,y,10)||onRoad(x,y)) continue;
    rocks.push({x,y,s:0.6+rng()*1.1,a:rng()*6.28});
  }
  for (let i=0;i<420;i++){
    const x=40+rng()*(WORLD.width-80), y=40+rng()*(WORLD.height-80);
    if (!inLake(x,y)) flowers.push({x,y,c:['#ff8fab','#ffd166','#c77dff','#ffffff','#ff9770'][i%5]});
  }
  const herbSpots=[[420,1150],[900,1250],[820,1780],[1250,1850],[350,1850],[1150,720],[1500,1250],[650,2050]];
  herbSpots.forEach(([x,y],i)=>herbs.push({id:i,x,y,taken:false,bob:i*1.3}));
  for (let i=0;i<26;i++) crystals.push({x:1500+rng()*340,y:300+rng()*260,s:0.7+rng(),c:i%2?'#c77dff':'#4cc9f0'});
  return {trees,rocks,flowers,herbs,crystals};
}

export function blocked(x,y,mode){
  if (x<36||y<36||x>WORLD.width-36||y>WORLD.height-36) return true;
  const water = inLake(x,y,-6);
  if (mode==='boat') return !inLake(x,y,90) && Math.hypot(x-2050,y-1580)>150;
  if (water) return true;
  for (const b of BUILDINGS)
    if (x>b.x-14 && x<b.x+b.w+14 && y>b.y-6 && y<b.y+b.h+16) return true;
  return false;
}
export function tryMove(ent,dx,dy,mode){
  if (!blocked(ent.x+dx,ent.y,mode)) ent.x+=dx;
  if (!blocked(ent.x,ent.y+dy,mode)) ent.y+=dy;
}
