// All drawing: terrain, landmarks, characters, HUD, minimap, big map and screens.
import { VIEW, WORLD, LANDMARKS, ROADS, BUILDINGS, QUESTS, npcById } from './config.js';
import { biomeAt, BIOME_COLORS, noise, inLake, LAKE } from './world.js';

export function roundRect(c,x,y,w,h,r){
  c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath();
}
function panel(c,x,y,w,h,fill='rgba(10,16,34,0.78)'){
  roundRect(c,x,y,w,h,14); c.fillStyle=fill; c.fill();
  c.strokeStyle='rgba(255,209,102,0.65)'; c.lineWidth=2; c.stroke();
}
function text(c,s,x,y,size=18,color='#fff',align='left',weight='700'){
  c.font=`${weight} ${size}px system-ui,Segoe UI,Arial,sans-serif`;
  c.textAlign=align; c.textBaseline='middle';
  c.fillStyle='rgba(0,0,0,0.45)'; c.fillText(s,x+2,y+2);
  c.fillStyle=color; c.fillText(s,x,y);
}

export function cameraFor(state){
  return {
    x: Math.max(0, Math.min(WORLD.width-VIEW.width, state.player.x-VIEW.width/2)),
    y: Math.max(0, Math.min(WORLD.height-VIEW.height, state.player.y-VIEW.height/2)),
  };
}

function drawTerrain(c,cam,time){
  const tile=45;
  const x0=Math.floor(cam.x/tile)*tile, y0=Math.floor(cam.y/tile)*tile;
  for(let y=y0;y<cam.y+VIEW.height+tile;y+=tile) for(let x=x0;x<cam.x+VIEW.width+tile;x+=tile){
    const b=biomeAt(x+tile/2,y+tile/2), cols=BIOME_COLORS[b];
    c.fillStyle=cols[Math.floor(noise(x/160,y/160)*3)%3];
    c.fillRect(x-cam.x,y-cam.y,tile+1,tile+1);
  }
  // Mirror Lake with animated sparkle
  c.save(); c.translate(LAKE.x-cam.x,LAKE.y-cam.y);
  const grad=c.createRadialGradient(0,0,60,0,0,LAKE.rx);
  grad.addColorStop(0,'#48cae4'); grad.addColorStop(0.75,'#219ebc'); grad.addColorStop(1,'#118ab2');
  c.fillStyle=grad; c.beginPath(); c.ellipse(0,0,LAKE.rx,LAKE.ry,0,0,6.29); c.fill();
  c.strokeStyle='rgba(255,255,240,0.75)'; c.lineWidth=5; c.stroke();
  c.strokeStyle='rgba(255,255,255,0.35)'; c.lineWidth=2;
  for(let i=0;i<14;i++){
    const a=i*2.4+time*0.25, r=90+((i*67)%300);
    c.beginPath(); c.arc(Math.cos(a)*r,Math.sin(a)*r*0.66,16+((i*13)%22),0.2,2.4); c.stroke();
  }
  // shrine island
  c.fillStyle='#e9d8a6'; c.beginPath(); c.ellipse(0,-70,105,72,0,0,6.29); c.fill();
  c.fillStyle='#94d2bd'; c.beginPath(); c.ellipse(0,-78,82,52,0,0,6.29); c.fill();
  c.restore();
  // roads / route across the vale
  c.lineCap='round'; c.lineJoin='round';
  for(const road of ROADS){
    c.strokeStyle='#c9a876'; c.lineWidth=34; c.beginPath();
    road.forEach(([x,y],i)=> i?c.lineTo(x-cam.x,y-cam.y):c.moveTo(x-cam.x,y-cam.y)); c.stroke();
    c.strokeStyle='#e6cc9a'; c.lineWidth=22; c.stroke();
    c.strokeStyle='rgba(120,85,40,0.5)'; c.lineWidth=3; c.setLineDash([16,20]); c.stroke(); c.setLineDash([]);
  }
  // Rainbow Falls
  const fx=1350-cam.x, fy=2150-cam.y;
  if(fx>-220&&fx<VIEW.width+220&&fy>-220&&fy<VIEW.height+220){
    ['#ef476f','#ffd166','#06d6a0','#118ab2'].forEach((col,i)=>{
      c.strokeStyle=col; c.lineWidth=9; c.beginPath(); c.arc(fx,fy+40,120-i*13,3.35,6.05); c.stroke();
    });
    c.fillStyle='#8d99ae'; c.beginPath(); c.moveTo(fx-90,fy+50); c.lineTo(fx,fy-120); c.lineTo(fx+95,fy+50); c.closePath(); c.fill();
    c.fillStyle='rgba(160,230,255,0.9)'; c.fillRect(fx-16,fy-70,32,125);
    c.fillStyle='rgba(255,255,255,0.8)';
    for(let i=0;i<8;i++){ c.beginPath(); c.arc(fx-40+i*12,fy+62+Math.sin(time*4+i)*4,10,0,6.29); c.fill(); }
  }
}

function drawBuilding(c,b,cam,time){
  const x=b.x-cam.x, y=b.y-cam.y;
  if(x+b.w<-40||y+b.h<-60||x>VIEW.width+40||y>VIEW.height+40) return;
  c.fillStyle='rgba(0,0,0,0.25)'; roundRect(c,x+8,y+b.h-8,b.w,18,9); c.fill();
  c.fillStyle=b.c; roundRect(c,x,y+26,b.w,b.h-26,6); c.fill();
  c.strokeStyle='rgba(60,35,15,0.6)'; c.lineWidth=3; c.stroke();
  c.fillStyle=b.roof; c.beginPath();
  c.moveTo(x-12,y+34); c.lineTo(x+b.w/2,y-30); c.lineTo(x+b.w+12,y+34); c.closePath(); c.fill();
  c.strokeStyle='rgba(0,0,0,0.35)'; c.stroke();
  c.fillStyle='#5b3a1e'; roundRect(c,x+b.w/2-17,y+b.h-52,34,52,5); c.fill();
  c.fillStyle='#ffe66d';
  [[x+18,y+52],[x+b.w-42,y+52]].forEach(([wx,wy])=>{ roundRect(c,wx,wy,24,24,4); c.fill(); });
  if(b.label==='Windmill'){
    c.save(); c.translate(x+b.w/2,y-18); c.rotate(time*0.7);
    c.fillStyle='#fff3d6';
    for(let i=0;i<4;i++){ c.rotate(Math.PI/2); c.beginPath(); c.moveTo(0,0); c.lineTo(14,-86); c.lineTo(-14,-86); c.closePath(); c.fill(); }
    c.restore();
    c.fillStyle='#7f5539'; c.beginPath(); c.arc(x+b.w/2,y-18,10,0,6.29); c.fill();
  }
  if(b.label==='Clock Tower'){
    c.fillStyle='#fff8e7'; c.beginPath(); c.arc(x+b.w/2,y+58,25,0,6.29); c.fill();
    c.strokeStyle='#333'; c.lineWidth=3; c.stroke();
    c.beginPath(); c.moveTo(x+b.w/2,y+58); c.lineTo(x+b.w/2+12,y+46);
    c.moveTo(x+b.w/2,y+58); c.lineTo(x+b.w/2-4,y+40); c.stroke();
  }
  text(c,b.label,x+b.w/2,y+b.h+16,14,'#fff8e7','center');
}

function drawScatter(c,state,cam,time){
  const vis=(x,y,m=70)=>x>cam.x-m&&x<cam.x+VIEW.width+m&&y>cam.y-m&&y<cam.y+VIEW.height+m;
  for(const f of state.scatter.flowers) if(vis(f.x,f.y,20)){
    c.fillStyle=f.c; c.beginPath(); c.arc(f.x-cam.x,f.y-cam.y,3.4,0,6.29); c.fill();
    c.fillStyle='#fff'; c.beginPath(); c.arc(f.x-cam.x,f.y-cam.y,1.4,0,6.29); c.fill();
  }
  for(const r of state.scatter.rocks) if(vis(r.x,r.y)){
    c.save(); c.translate(r.x-cam.x,r.y-cam.y); c.rotate(r.a); c.scale(r.s,r.s);
    c.fillStyle='rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(0,10,20,6,0,0,6.29); c.fill();
    c.fillStyle='#7d8590'; c.beginPath(); c.moveTo(-19,9); c.lineTo(-13,-6); c.lineTo(2,-12); c.lineTo(17,-4); c.lineTo(20,9); c.closePath(); c.fill();
    c.fillStyle='#9aa3ad'; c.beginPath(); c.moveTo(-13,-6); c.lineTo(2,-12); c.lineTo(8,0); c.lineTo(-6,2); c.closePath(); c.fill();
    c.restore();
  }
  for(const cr of state.scatter.crystals) if(vis(cr.x,cr.y)){
    c.save(); c.translate(cr.x-cam.x,cr.y-cam.y); c.scale(cr.s,cr.s);
    c.fillStyle=cr.c; c.globalAlpha=0.9;
    c.beginPath(); c.moveTo(0,-34); c.lineTo(12,8); c.lineTo(-12,8); c.closePath(); c.fill();
    c.fillStyle='rgba(255,255,255,0.65)'; c.beginPath(); c.moveTo(0,-34); c.lineTo(5,8); c.lineTo(-3,8); c.closePath(); c.fill();
    c.restore(); c.globalAlpha=1;
  }
  const trees=[...state.scatter.trees].sort((a,b)=>a.y-b.y);
  for(const t of trees) if(vis(t.x,t.y,90)){
    const x=t.x-cam.x, y=t.y-cam.y, sway=Math.sin(time*1.4+t.x*0.01)*2;
    c.fillStyle='rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(x,y+8,24*t.s,8*t.s,0,0,6.29); c.fill();
    c.fillStyle='#6f4518'; c.fillRect(x-4*t.s,y-24*t.s,8*t.s,30*t.s);
    const greens=['#1b4332','#2d6a4f','#40916c'];
    for(let i=0;i<3;i++){
      c.fillStyle=greens[i];
      c.beginPath(); c.arc(x+sway*(i+1)*0.4,y-(30+i*17)*t.s,(25-i*5)*t.s,0,6.29); c.fill();
    }
    if(t.hue>0.82){ c.fillStyle='#ff8fab'; c.beginPath(); c.arc(x+12*t.s,y-58*t.s,5,0,6.29); c.fill(); }
  }
  for(const h of state.scatter.herbs) if(!h.taken&&vis(h.x,h.y)){
    const x=h.x-cam.x, y=h.y-cam.y+Math.sin(time*3+h.bob)*3;
    const glow=c.createRadialGradient(x,y,2,x,y,30);
    glow.addColorStop(0,'rgba(255,190,60,0.85)'); glow.addColorStop(1,'rgba(255,190,60,0)');
    c.fillStyle=glow; c.beginPath(); c.arc(x,y,30,0,6.29); c.fill();
    c.strokeStyle='#ffb703'; c.lineWidth=3;
    for(let i=-1;i<=1;i++){ c.beginPath(); c.moveTo(x,y+10); c.quadraticCurveTo(x+i*9,y-4,x+i*13,y-16); c.stroke(); }
    c.fillStyle='#ffea00'; c.beginPath(); c.arc(x,y-18,5,0,6.29); c.fill();
  }
}

function drawPerson(c,x,y,color,hat,face=1,walk=0,scale=1){
  c.save(); c.translate(x,y); c.scale(face*scale,scale);
  c.fillStyle='rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(0,20,17,6,0,0,6.29); c.fill();
  const step=Math.sin(walk)*5;
  c.strokeStyle='#33415c'; c.lineWidth=7; c.lineCap='round';
  c.beginPath(); c.moveTo(0,8); c.lineTo(-6+step,20); c.moveTo(0,8); c.lineTo(6-step,20); c.stroke();
  c.fillStyle=color; roundRect(c,-13,-16,26,28,9); c.fill();
  c.strokeStyle='rgba(0,0,0,0.35)'; c.lineWidth=2; c.stroke();
  c.strokeStyle=color; c.lineWidth=7;
  c.beginPath(); c.moveTo(-12,-8); c.lineTo(-19,6-step*0.6); c.moveTo(12,-8); c.lineTo(19,6+step*0.6); c.stroke();
  c.fillStyle='#f2c29b'; c.beginPath(); c.arc(0,-27,12,0,6.29); c.fill();
  c.fillStyle='#2b2d42'; c.beginPath(); c.arc(4,-28,2,0,6.29); c.fill();
  c.fillStyle=hat; c.beginPath(); c.ellipse(0,-36,17,6,0,0,6.29); c.fill();
  roundRect(c,-10,-49,20,15,6); c.fill();
  c.restore();
}

function drawHorse(c,x,y,face,walk){
  c.save(); c.translate(x,y); c.scale(face,1);
  c.fillStyle='rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(0,24,42,9,0,0,6.29); c.fill();
  c.strokeStyle='#7f5539'; c.lineWidth=8; c.lineCap='round';
  const s=Math.sin(walk)*9;
  c.beginPath();
  c.moveTo(-26,10); c.lineTo(-32+s,28); c.moveTo(-14,12); c.lineTo(-10-s,28);
  c.moveTo(22,12); c.lineTo(28-s,28); c.moveTo(34,10); c.lineTo(38+s,28); c.stroke();
  c.fillStyle='#9c6644'; roundRect(c,-42,-18,84,34,17); c.fill();
  c.fillStyle='#7f5539'; c.beginPath(); c.moveTo(30,-14); c.lineTo(58,-38); c.lineTo(70,-28); c.lineTo(48,-2); c.closePath(); c.fill();
  c.fillStyle='#5e4126'; c.beginPath(); c.moveTo(34,-16); c.lineTo(54,-42); c.lineTo(44,-8); c.closePath(); c.fill();
  c.fillStyle='#222'; c.beginPath(); c.arc(58,-30,3,0,6.29); c.fill();
  c.strokeStyle='#5e4126'; c.lineWidth=7; c.beginPath(); c.moveTo(-42,-10); c.quadraticCurveTo(-58,4,-52,24); c.stroke();
  c.fillStyle='#c1121f'; roundRect(c,-16,-24,34,14,5); c.fill();
  c.restore();
}
function drawBoat(c,x,y,face,bob){
  c.save(); c.translate(x,y+bob); c.scale(face,1);
  c.fillStyle='rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(0,22,58,10,0,0,6.29); c.fill();
  c.fillStyle='#8a5a2b'; c.beginPath(); c.moveTo(-58,-4); c.lineTo(58,-4); c.lineTo(38,24); c.lineTo(-38,24); c.closePath(); c.fill();
  c.fillStyle='#bc8a4a'; c.fillRect(-58,-10,116,9);
  c.strokeStyle='#5e4126'; c.lineWidth=5; c.beginPath(); c.moveTo(0,-8); c.lineTo(0,-64); c.stroke();
  c.fillStyle='#fff3d6'; c.beginPath(); c.moveTo(2,-62); c.lineTo(2,-14); c.lineTo(40,-14); c.closePath(); c.fill();
  c.fillStyle='#ef476f'; c.beginPath(); c.moveTo(0,-64); c.lineTo(22,-57); c.lineTo(0,-50); c.closePath(); c.fill();
  c.restore();
}
function drawEnemy(c,e,cam,time){
  const x=e.x-cam.x, y=e.y-cam.y;
  if(x<-90||y<-90||x>VIEW.width+90||y>VIEW.height+90) return;
  c.fillStyle='rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x,y+e.r*0.8,e.r,e.r*0.32,0,0,6.29); c.fill();
  if(e.kind==='slime'){
    const sq=1+Math.sin(time*7+e.seed)*0.12;
    c.fillStyle=e.flash>0?'#ffffff':'#06d6a0';
    c.beginPath(); c.ellipse(x,y,e.r*sq,e.r*0.82/sq,0,0,6.29); c.fill();
    c.fillStyle='rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(x-8,y-9,9,6,-0.5,0,6.29); c.fill();
    c.fillStyle='#073b2d'; c.beginPath(); c.arc(x-7,y-2,3,0,6.29); c.arc(x+7,y-2,3,0,6.29); c.fill();
  } else if(e.kind==='wolf'){
    c.save(); c.translate(x,y); c.scale(e.face||1,1);
    c.fillStyle=e.flash>0?'#fff':'#6c757d'; roundRect(c,-26,-14,52,26,12); c.fill();
    c.beginPath(); c.arc(30,-12,14,0,6.29); c.fill();
    c.beginPath(); c.moveTo(20,-24); c.lineTo(26,-38); c.lineTo(33,-24); c.fill();
    c.fillStyle='#e63946'; c.beginPath(); c.arc(34,-14,3,0,6.29); c.fill();
    c.strokeStyle='#495057'; c.lineWidth=6; c.beginPath();
    c.moveTo(-18,10); c.lineTo(-22,24); c.moveTo(16,10); c.lineTo(20,24); c.stroke();
    c.restore();
  } else { // Ash Golem boss
    const pulse=1+Math.sin(time*3)*0.03;
    c.save(); c.translate(x,y); c.scale(pulse,pulse);
    c.fillStyle=e.flash>0?'#fff':'#495057';
    roundRect(c,-42,-58,84,92,18); c.fill();
    c.fillStyle='#343a40'; roundRect(c,-28,-92,56,44,12); c.fill();
    c.fillStyle='#ff6b35'; c.beginPath(); c.arc(-13,-70,6,0,6.29); c.arc(13,-70,6,0,6.29); c.fill();
    c.fillStyle='#ff8500'; c.beginPath(); c.arc(0,-18,17+Math.sin(time*6)*3,0,6.29); c.fill();
    c.fillStyle='#ffe66d'; c.beginPath(); c.arc(0,-18,8,0,6.29); c.fill();
    c.fillStyle='#6c757d'; roundRect(c,-72,-48,30,72,14); c.fill(); roundRect(c,42,-48,30,72,14); c.fill();
    c.restore();
    text(c,'ASH GOLEM',x,y-112,17,'#ffb703','center');
  }
  if(e.hp<e.maxHp){
    c.fillStyle='rgba(0,0,0,0.55)'; roundRect(c,x-28,y-e.r-24,56,8,4); c.fill();
    c.fillStyle='#ef476f'; roundRect(c,x-27,y-e.r-23,54*Math.max(0,e.hp/e.maxHp),6,3); c.fill();
  }
}

function drawShrineAndPickups(c,state,cam,time){
  const x=2050-cam.x, y=1500-cam.y;
  if(x>-200&&x<VIEW.width+200&&y>-200&&y<VIEW.height+200){
    c.fillStyle='#e9d8a6';
    [-70,70].forEach(dx=>{ roundRect(c,x+dx-13,y-70,26,110,6); c.fill(); });
    c.fillStyle='#bc6c25'; c.beginPath(); c.moveTo(x-105,y-66); c.lineTo(x,y-128); c.lineTo(x+105,y-66); c.closePath(); c.fill();
    text(c,'SUNKEN SHRINE',x,y-142,16,'#fff3d6','center');
  }
  if(!state.pearlTaken){
    const px=2050-cam.x, py=1565-cam.y+Math.sin(time*3)*4;
    const g=c.createRadialGradient(px,py,2,px,py,42);
    g.addColorStop(0,'rgba(255,255,255,0.95)'); g.addColorStop(1,'rgba(76,201,240,0)');
    c.fillStyle=g; c.beginPath(); c.arc(px,py,42,0,6.29); c.fill();
    c.fillStyle='#fff'; c.beginPath(); c.arc(px,py,13,0,6.29); c.fill();
    c.fillStyle='#caf0f8'; c.beginPath(); c.arc(px-4,py-4,5,0,6.29); c.fill();
  }
  for(const coin of state.coins) if(!coin.taken){
    const x2=coin.x-cam.x, y2=coin.y-cam.y+Math.sin(time*4+coin.seed)*3;
    if(x2<-30||y2<-30||x2>VIEW.width+30||y2>VIEW.height+30) continue;
    c.fillStyle='#ffd60a'; c.beginPath(); c.ellipse(x2,y2,9*Math.abs(Math.cos(time*3+coin.seed))+2,11,0,0,6.29); c.fill();
    c.strokeStyle='#b08900'; c.lineWidth=2; c.stroke();
  }
}

export function drawWorld(c,state,time){
  const cam=cameraFor(state), p=state.player;
  drawTerrain(c,cam,time);
  drawScatter(c,state,cam,time);
  BUILDINGS.forEach(b=>drawBuilding(c,b,cam,time));
  drawShrineAndPickups(c,state,cam,time);
  // objective beacon + route dots
  const obj=state.objective;
  if(obj){
    c.strokeStyle='rgba(255,214,10,0.85)'; c.lineWidth=4; c.setLineDash([4,14]); c.lineCap='round';
    c.beginPath(); c.moveTo(p.x-cam.x,p.y-cam.y); c.lineTo(obj.x-cam.x,obj.y-cam.y); c.stroke(); c.setLineDash([]);
    const ox=obj.x-cam.x, oy=obj.y-cam.y;
    if(ox>-60&&ox<VIEW.width+60&&oy>-120&&oy<VIEW.height+60){
      const bobY=oy-74+Math.sin(time*4)*7;
      c.fillStyle='#ffd60a'; c.beginPath();
      c.moveTo(ox,bobY+24); c.lineTo(ox-15,bobY); c.lineTo(ox+15,bobY); c.closePath(); c.fill();
      c.fillStyle='#7f4f00'; c.beginPath(); c.arc(ox,bobY-8,11,0,6.29); c.fill();
      text(c,'!',ox,bobY-8,16,'#fff','center');
      const beam=c.createLinearGradient(0,oy-160,0,oy);
      beam.addColorStop(0,'rgba(255,214,10,0)'); beam.addColorStop(1,'rgba(255,214,10,0.35)');
      c.fillStyle=beam; c.fillRect(ox-9,oy-160,18,160);
    }
  }
  // horse & boat waiting in the world
  if(state.mode!=='horse') drawHorse(c,state.horse.x-cam.x,state.horse.y-cam.y,1,0);
  if(state.mode!=='boat') drawBoat(c,state.boat.x-cam.x,state.boat.y-cam.y,1,Math.sin(time*2)*2);
  for(const npc of state.npcs){
    const x=npc.x-cam.x, y=npc.y-cam.y;
    if(x<-60||y<-80||x>VIEW.width+60||y>VIEW.height+60) continue;
    drawPerson(c,x,y,npc.color,npc.hat,1,0);
    text(c,npc.name,x,y-62,14,'#ffffff','center');
    const q=QUESTS[state.questIndex];
    if(q&&q.giver===npc.id&&!state.questDone){
      const bobY=y-92+Math.sin(time*4)*5;
      c.fillStyle='#ffd60a'; c.beginPath(); c.arc(x,bobY,14,0,6.29); c.fill();
      text(c,'!',x,bobY+1,19,'#5c3d00','center');
    }
  }
  state.enemies.filter(e=>e.hp>0).forEach(e=>drawEnemy(c,e,cam,time));
  // player (mounted / sailing / on foot)
  const px=p.x-cam.x, py=p.y-cam.y;
  if(state.mode==='horse'){ drawHorse(c,px,py,p.face,p.walk); drawPerson(c,px,py-34,'#118ab2','#ffd166',p.face,0); }
  else if(state.mode==='boat'){ drawBoat(c,px,py,p.face,Math.sin(time*2.4)*2); drawPerson(c,px-8*p.face,py-22,'#118ab2','#ffd166',p.face,0,0.92); }
  else drawPerson(c,px,py,'#118ab2','#ffd166',p.face,p.walk);
  if(p.swing>0){
    c.save(); c.translate(px,py-14); c.rotate(p.aim);
    c.strokeStyle='rgba(255,255,255,0.9)'; c.lineWidth=6; c.lineCap='round';
    c.beginPath(); c.arc(0,0,58,-0.9+(0.22-p.swing)*5,-0.1+(0.22-p.swing)*5); c.stroke();
    c.strokeStyle='#e9ecef'; c.lineWidth=5;
    const a=0.55-(0.22-p.swing)*4;
    c.beginPath(); c.moveTo(Math.cos(a)*22,Math.sin(a)*22); c.lineTo(Math.cos(a)*66,Math.sin(a)*66); c.stroke();
    c.restore();
  }
  for(const part of state.particles){
    c.globalAlpha=Math.max(0,part.life/part.maxLife);
    c.fillStyle=part.color; c.beginPath(); c.arc(part.x-cam.x,part.y-cam.y,part.r,0,6.29); c.fill();
  }
  c.globalAlpha=1;
  // landmark name toast
  if(state.toastTimer>0) {
    panel(c,VIEW.width/2-230,86,460,54);
    text(c,state.toast,VIEW.width/2,113,25,'#ffd166','center');
  }
  return cam;
}

export function drawDayNightAndWeather(c,state,time){
  const t=state.dayT; // 0 = 06:00 dawn, 0.25 = noon, 0.5 = dusk, 0.75 = midnight
  const sun=Math.sin(t*Math.PI*2); // 0 at dawn/dusk, 1 at noon, -1 at midnight
  const darkness=Math.max(0,Math.min(0.62,(0.25-sun)*0.85));
  if(darkness>0.02){
    c.fillStyle=`rgba(8,12,48,${darkness})`; c.fillRect(0,0,VIEW.width,VIEW.height);
    c.fillStyle='rgba(255,255,255,0.85)';
    for(let i=0;i<70;i++){
      const x=(i*173)%VIEW.width, y=(i*97)%300;
      c.globalAlpha=darkness*(0.4+0.6*Math.abs(Math.sin(time*2+i)));
      c.fillRect(x,y,2,2);
    }
    c.globalAlpha=1;
    const cam=cameraFor(state), px=state.player.x-cam.x, py=state.player.y-cam.y;
    const g=c.createRadialGradient(px,py,20,px,py,240);
    g.addColorStop(0,'rgba(255,190,80,0.34)'); g.addColorStop(1,'rgba(255,190,80,0)');
    c.fillStyle=g; c.beginPath(); c.arc(px,py,240,0,6.29); c.fill();
  }
  const sunset=Math.max(0,1-Math.abs(sun)*3.2);
  if(sunset>0){ c.fillStyle=`rgba(255,120,60,${sunset*0.16})`; c.fillRect(0,0,VIEW.width,VIEW.height); }
  if(state.weather==='rain'){
    c.strokeStyle='rgba(170,220,255,0.55)'; c.lineWidth=2; c.beginPath();
    for(let i=0;i<110;i++){
      const x=((i*137+time*420)%(VIEW.width+80))-40, y=(i*211+time*760)%VIEW.height;
      c.moveTo(x,y); c.lineTo(x-7,y+22);
    }
    c.stroke();
  }
}

function bar(c,x,y,w,h,frac,color,label){
  c.fillStyle='rgba(0,0,0,0.55)'; roundRect(c,x,y,w,h,h/2); c.fill();
  c.fillStyle=color; if(frac>0){ roundRect(c,x+2,y+2,(w-4)*Math.max(0,Math.min(1,frac)),h-4,(h-4)/2); c.fill(); }
  text(c,label,x+w/2,y+h/2+1,13,'#fff','center');
}
export function drawMinimap(c,state,x=1018,y=18,size=244){
  panel(c,x-8,y-8,size+16,size*(WORLD.height/WORLD.width)+42,'rgba(8,14,30,0.82)');
  const sx=size/WORLD.width, sy=size*(WORLD.height/WORLD.width)/WORLD.height;
  c.save(); roundRect(c,x,y,size,size*(WORLD.height/WORLD.width),10); c.clip();
  c.fillStyle='#3f7d4e'; c.fillRect(x,y,size,size*(WORLD.height/WORLD.width));
  c.fillStyle='#2d6a4f'; c.fillRect(x,y,1250*sx,900*sy);
  c.fillStyle='#e9c46a'; c.fillRect(x+2500*sx,y+1050*sy,1100*sx,850*sy);
  c.fillStyle='#8d99ae'; c.fillRect(x+2550*sx,y,1050*sx,950*sy);
  c.fillStyle='#219ebc'; c.beginPath(); c.ellipse(x+LAKE.x*sx,y+LAKE.y*sy,LAKE.rx*sx,LAKE.ry*sy,0,0,6.29); c.fill();
  c.strokeStyle='#e6cc9a'; c.lineWidth=3; c.lineCap='round';
  for(const road of ROADS){ c.beginPath(); road.forEach(([rx,ry],i)=> i?c.lineTo(x+rx*sx,y+ry*sy):c.moveTo(x+rx*sx,y+ry*sy)); c.stroke(); }
  if(state.objective){
    c.strokeStyle='#ffd60a'; c.lineWidth=2.5; c.setLineDash([5,5]);
    c.beginPath(); c.moveTo(x+state.player.x*sx,y+state.player.y*sy);
    c.lineTo(x+state.objective.x*sx,y+state.objective.y*sy); c.stroke(); c.setLineDash([]);
    c.fillStyle='#ffd60a'; c.beginPath(); c.arc(x+state.objective.x*sx,y+state.objective.y*sy,6,0,6.29); c.fill();
    text(c,'!',x+state.objective.x*sx,y+state.objective.y*sy+1,10,'#5c3d00','center');
  }
  for(const lm of LANDMARKS){
    const seen=state.visited.has(lm.id);
    c.fillStyle=seen?lm.color:'rgba(255,255,255,0.45)';
    c.beginPath(); c.arc(x+lm.x*sx,y+lm.y*sy,seen?4.5:3,0,6.29); c.fill();
  }
  c.fillStyle='#fff'; c.strokeStyle='#118ab2'; c.lineWidth=3;
  c.beginPath(); c.arc(x+state.player.x*sx,y+state.player.y*sy,6,0,6.29); c.fill(); c.stroke();
  c.restore();
  const hour=Math.floor((6+state.dayT*24)%24), min=Math.floor(((state.dayT*24)%1)*60);
  text(c,`EMBERVALE  ${String(hour).padStart(2,'0')}:${String(min).padStart(2,'0')}  ${state.weather==='rain'?'☂ rain':'☀ clear'}`,
    x+size/2,y+size*(WORLD.height/WORLD.width)+18,14,'#ffd166','center');
}

export function drawHUD(c,state){
  const p=state.player;
  panel(c,16,16,330,104);
  text(c,'♥',38,40,24,'#ef476f','center');
  bar(c,58,29,200,20,p.health/p.maxHealth,'#ef476f',`${Math.ceil(p.health)} / ${p.maxHealth}`);
  text(c,'⚡',38,68,20,'#ffd60a','center');
  bar(c,58,58,200,16,p.stamina/100,'#ffd60a','');
  text(c,`Lv ${state.level}`,292,40,19,'#ffd166','center');
  text(c,`◉ ${state.coinsCollected}`,292,68,18,'#ffd60a','center');
  text(c,state.mode==='horse'?'🐎 Riding':state.mode==='boat'?'⛵ Sailing':'🚶 On foot',38,98,15,'#caf0f8');
  text(c,`🌿 ${state.herbs}   ○ ${state.pearl?'pearl':'—'}   ♛ ${state.crown?'CROWN':'—'}`,150,98,15,'#e9f5db');
  drawMinimap(c,state);
  // quest tracker (hidden while a dialogue box covers that corner)
  const q=QUESTS[state.questIndex];
  if(!state.dialogue) panel(c,16,VIEW.height-118,430,102);
  if(state.dialogue){ /* tracker hidden under dialogue */ }
  else if(q&&!state.questDone){
    text(c,`✦ QUEST ${state.questIndex+1}/5 — ${q.title}`,34,VIEW.height-94,19,'#ffd166');
    wrapText(c,q.text,34,VIEW.height-66,398,16,'#ffffff',21,2);
    text(c,`Progress: ${Math.min(state.questProgress,q.need)} / ${q.need} ${q.unit}`,34,VIEW.height-28,15,'#90e0ef');
  } else {
    text(c,'✦ The vale is saved!',34,VIEW.height-88,20,'#ffd166');
    text(c,'Free-roam Embervale, or press ENTER to play again.',34,VIEW.height-52,16,'#fff');
  }
  panel(c,VIEW.width-392,VIEW.height-64,376,48,'rgba(8,14,30,0.66)');
  text(c,'WASD move · SHIFT sprint · E talk · SPACE/click attack',VIEW.width-204,VIEW.height-46,13.5,'#e9ecef','center');
  text(c,'R ride/sail · M map · P pause · mouse aims',VIEW.width-204,VIEW.height-26,13.5,'#e9ecef','center');
  if(state.prompt&&!state.dialogue){
    panel(c,VIEW.width/2-200,VIEW.height-140,400,44,'rgba(60,40,0,0.88)');
    text(c,state.prompt,VIEW.width/2,VIEW.height-118,19,'#ffe66d','center');
  }
}
export function wrapText(c,s,x,y,maxW,size,color,lineH,maxLines=4){
  c.font=`600 ${size}px system-ui,Segoe UI,Arial,sans-serif`; c.textAlign='left'; c.textBaseline='middle';
  const words=s.split(' '); let line='', lines=0;
  for(const w of words){
    if(c.measureText(line+' '+w).width>maxW&&line){
      c.fillStyle='rgba(0,0,0,0.45)'; c.fillText(line,x+2,y+2);
      c.fillStyle=color; c.fillText(line,x,y); y+=lineH; line=w; lines++;
      if(lines>=maxLines) return y;
    } else line=line?line+' '+w:w;
  }
  if(line){ c.fillStyle='rgba(0,0,0,0.45)'; c.fillText(line,x+2,y+2); c.fillStyle=color; c.fillText(line,x,y); }
  return y+lineH;
}

export function drawDialogue(c,state){
  const d=state.dialogue; if(!d) return;
  panel(c,190,VIEW.height-196,900,150,'rgba(12,18,40,0.94)');
  drawPerson(c,268,VIEW.height-112,d.npc.color,d.npc.hat,1,0,1.35);
  text(c,d.npc.name,330,VIEW.height-166,24,'#ffd166');
  text(c,d.npc.role,330,VIEW.height-138,15,'#90e0ef');
  wrapText(c,d.npc.lines[d.line],330,VIEW.height-104,720,20,'#ffffff',27,2);
  text(c,d.line<d.npc.lines.length-1?'E / click — next ▸':'E / click — close ✕',1060,VIEW.height-66,15,'#ffd166','right');
}

export function drawBigMap(c,state){
  c.fillStyle='rgba(5,10,26,0.72)'; c.fillRect(0,0,VIEW.width,VIEW.height);
  panel(c,150,44,980,632,'rgba(10,20,42,0.96)');
  text(c,'MAP OF EMBERVALE',VIEW.width/2,84,34,'#ffd166','center');
  const x=210,y=118,w=860,h=470,sx=w/WORLD.width,sy=h/WORLD.height;
  c.save(); roundRect(c,x,y,w,h,14); c.clip();
  c.fillStyle='#3f7d4e'; c.fillRect(x,y,w,h);
  c.fillStyle='#2d6a4f'; c.fillRect(x,y,1250*sx,900*sy);
  c.fillStyle='#e9c46a'; c.fillRect(x+2500*sx,y+1050*sy,1100*sx,850*sy);
  c.fillStyle='#8d99ae'; c.fillRect(x+2550*sx,y,1050*sx,950*sy);
  c.fillStyle='#219ebc'; c.beginPath(); c.ellipse(x+LAKE.x*sx,y+LAKE.y*sy,LAKE.rx*sx,LAKE.ry*sy,0,0,6.29); c.fill();
  c.strokeStyle='#e6cc9a'; c.lineWidth=7; c.lineCap='round';
  for(const road of ROADS){ c.beginPath(); road.forEach(([rx,ry],i)=> i?c.lineTo(x+rx*sx,y+ry*sy):c.moveTo(x+rx*sx,y+ry*sy)); c.stroke(); }
  if(state.objective){
    c.strokeStyle='#ffd60a'; c.lineWidth=4; c.setLineDash([9,9]);
    c.beginPath(); c.moveTo(x+state.player.x*sx,y+state.player.y*sy);
    c.lineTo(x+state.objective.x*sx,y+state.objective.y*sy); c.stroke(); c.setLineDash([]);
  }
  c.restore();
  for(const lm of LANDMARKS){
    const lx=x+lm.x*sx, ly=y+lm.y*sy, seen=state.visited.has(lm.id);
    c.fillStyle=seen?lm.color:'rgba(255,255,255,0.5)';
    c.beginPath(); c.arc(lx,ly,11,0,6.29); c.fill();
    text(c,lm.icon,lx,ly+1,14,'#14213d','center');
    text(c,lm.name,lx,ly+26,14,seen?'#ffffff':'rgba(255,255,255,0.65)','center');
  }
  c.fillStyle='#fff'; c.strokeStyle='#118ab2'; c.lineWidth=4;
  c.beginPath(); c.arc(x+state.player.x*sx,y+state.player.y*sy,10,0,6.29); c.fill(); c.stroke();
  text(c,'YOU',x+state.player.x*sx,y+state.player.y*sy-22,14,'#fff','center');
  const q=QUESTS[state.questIndex];
  text(c,q?`Route to: ${q.title} — follow the dashed gold line`:'The vale is saved!',
    VIEW.width/2,622,19,'#ffd166','center');
  text(c,'M / ESC — close map',VIEW.width/2,652,15,'#caf0f8','center');
}

export function drawTitle(c,state,time){
  const g=c.createLinearGradient(0,0,0,VIEW.height);
  g.addColorStop(0,'rgba(10,16,48,0.25)'); g.addColorStop(0.55,'rgba(10,16,48,0.08)'); g.addColorStop(1,'rgba(5,8,24,0.72)');
  c.fillStyle=g; c.fillRect(0,0,VIEW.width,VIEW.height);
  text(c,'✦  AN OPEN-WORLD ADVENTURE  ✦',VIEW.width/2,86,19,'#ffe66d','center');
  c.font='900 96px Georgia,serif'; c.textAlign='center'; c.textBaseline='middle';
  c.fillStyle='rgba(0,0,0,0.55)'; c.fillText('EMBERVALE',VIEW.width/2+4,158+4);
  const gold=c.createLinearGradient(0,105,0,205);
  gold.addColorStop(0,'#fff3b0'); gold.addColorStop(0.55,'#ffd60a'); gold.addColorStop(1,'#f77f00');
  c.fillStyle=gold; c.fillText('EMBERVALE',VIEW.width/2,158);
  text(c,'— The Sunken Crown —',VIEW.width/2,222,32,'#ffffff','center','600');
  panel(c,VIEW.width/2-390,258,780,104,'rgba(8,14,34,0.78)');
  wrapText(c,'Cross a living vale on foot, horseback and by sailboat. Help five villagers, '+
    'explore ten landmarks through day, night and rain, and wrest the Sunken Crown from the Ash Golem.',
    VIEW.width/2-356,292,712,19,'#f1faee',27,3);
  const pulse=1+Math.sin(time*4)*0.03;
  c.save(); c.translate(VIEW.width/2,442); c.scale(pulse,pulse);
  roundRect(c,-190,-34,380,68,34); c.fillStyle='#f77f00'; c.fill();
  c.strokeStyle='#ffe66d'; c.lineWidth=3; c.stroke();
  text(c,'▶  START ADVENTURE',0,2,26,'#ffffff','center');
  c.restore();
  panel(c,VIEW.width/2-430,500,860,118,'rgba(8,14,34,0.72)');
  text(c,'WASD / arrows — move        SHIFT — sprint        E — talk & gather',VIEW.width/2,532,18,'#e9ecef','center');
  text(c,'SPACE / mouse click — sword        R — ride horse / sail boat        M — map',VIEW.width/2,564,18,'#e9ecef','center');
  text(c,'Follow the gold ! marker and dashed route.  Enter or click to begin.',VIEW.width/2,596,16,'#90e0ef','center');
}

export function drawEnd(c,state,won,time){
  c.fillStyle=won?'rgba(20,24,8,0.55)':'rgba(30,5,10,0.66)'; c.fillRect(0,0,VIEW.width,VIEW.height);
  if(won) for(let i=0;i<90;i++){
    c.fillStyle=['#ffd60a','#ef476f','#06d6a0','#4cc9f0','#ff8fab'][i%5];
    const x=(i*149+time*60)%VIEW.width, y=(i*97+time*(90+i%5*22))%VIEW.height;
    c.save(); c.translate(x,y); c.rotate(time*3+i); c.fillRect(-5,-3,10,6); c.restore();
  }
  panel(c,VIEW.width/2-380,150,760,420,'rgba(10,16,38,0.94)');
  text(c,won?'♛':'☠',VIEW.width/2,226,72,won?'#ffd60a':'#ef476f','center');
  text(c,won?'THE CROWN IS YOURS!':'THE VALE CLAIMS YOU',VIEW.width/2,300,44,won?'#ffd166':'#ff8fab','center');
  wrapText(c,won
    ?'The Ash Golem crumbles, dawn breaks over Mirror Lake, and Emberfall Town rings its clock-tower bell for its hero.'
    :'You wake at the town inn, bruised but alive. The Crown still waits — and so does the golem.',
    VIEW.width/2-320,356,640,20,'#ffffff',29,3);
  const mins=Math.floor(state.elapsed/60), secs=Math.floor(state.elapsed%60);
  text(c,`Time ${mins}:${String(secs).padStart(2,'0')}    ·    Level ${state.level}    ·    Coins ${state.coinsCollected}    ·    Landmarks ${state.visited.size}/10`,
    VIEW.width/2,452,20,'#90e0ef','center');
  text(c,`Quests completed ${state.questsDone}/5    ·    Foes defeated ${state.kills}`,
    VIEW.width/2,488,18,'#e9f5db','center');
  roundRect(c,VIEW.width/2-190,516,380,56,28); c.fillStyle=won?'#2a9d8f':'#c1121f'; c.fill();
  text(c,won?'ENTER — free-roam the vale':'ENTER — try again',VIEW.width/2,545,22,'#fff','center');
}
export { text, panel };
