// Embervale game state, input, quests, combat and the main loop.
import { VIEW, WORLD, DAY_SECONDS, PLAYER, LANDMARKS, NPCS, QUESTS, npcById } from './config.js';
import { scatterWorld, tryMove, inLake, makeRng } from './world.js';
import { drawWorld, drawDayNightAndWeather, drawHUD, drawDialogue, drawBigMap, drawTitle, drawEnd, cameraFor } from './render.js';
import { initAudio, sfx, updateMusic } from './audio.js';
import { stageShot } from './shots.js';

const canvas=document.getElementById('game');
const ctx=canvas.getContext('2d');
const statusEl=document.getElementById('status');
const params=new URLSearchParams(location.search);
const keys=new Set();
const mouse={x:VIEW.width/2,y:VIEW.height/2,down:false};

function spawnEnemies(){
  const rng=makeRng(777), list=[];
  const slimeSpots=[[900,1400],[350,1250],[1000,1750],[700,1050],[1250,1550],[480,1900],[1500,1100],[2300,1200]];
  slimeSpots.forEach(([x,y],i)=>list.push({kind:'slime',x,y,homeX:x,homeY:y,hp:30,maxHp:30,r:24,seed:i*1.7,flash:0,hitCd:0,face:1}));
  const wolfSpots=[[760,650],[950,420],[560,760],[1750,650],[2700,800],[2400,2050]];
  wolfSpots.forEach(([x,y],i)=>list.push({kind:'wolf',x,y,homeX:x,homeY:y,hp:55,maxHp:55,r:26,seed:i*2.3,flash:0,hitCd:0,face:1}));
  for(let i=0;i<10;i++){
    const x=300+rng()*3000, y=300+rng()*2000;
    if(inLake(x,y,40)||Math.hypot(x-620,y-1500)<520) continue;
    list.push({kind:i%3?'slime':'wolf',x,y,homeX:x,homeY:y,hp:i%3?30:55,maxHp:i%3?30:55,r:24,seed:i,flash:0,hitCd:0,face:1});
  }
  list.push({kind:'golem',x:3150,y:1980,homeX:3150,homeY:1980,hp:320,maxHp:320,r:52,seed:9,flash:0,hitCd:0,face:-1,slamCd:3});
  return list;
}
function spawnCoins(){
  const rng=makeRng(4242), list=[];
  for(let i=0;i<70;i++){
    const x=120+rng()*(WORLD.width-240), y=120+rng()*(WORLD.height-240);
    if(!inLake(x,y)) list.push({x,y,taken:false,seed:i*0.9});
  }
  return list;
}

export function freshState(){
  return {
    screen:'title', paused:false, showMap:false, elapsed:0, dayT:0.17, weather:'clear', weatherTimer:55,
    player:{x:620,y:1500,face:1,walk:0,health:PLAYER.maxHealth,maxHealth:PLAYER.maxHealth,stamina:100,aim:0,swing:0,swingCd:0,hurtCd:0},
    mode:'foot', horse:{x:760,y:1660}, boat:{x:1715,y:1665},
    scatter:scatterWorld(), npcs:NPCS.map(n=>({...n})), enemies:spawnEnemies(), coins:spawnCoins(),
    questIndex:0, questProgress:0, questDone:false, questsDone:0, dialogue:null,
    herbs:0, pearl:false, pearlTaken:false, crown:false, coinsCollected:0, kills:0, slimesBonked:0,
    level:1, xp:0, visited:new Set(['town']), toast:'', toastTimer:0, prompt:'', particles:[],
    objective:null, announcedLandmark:'town', won:false,
  };
}
let state=freshState();

function burst(x,y,color,n=14,speed=130){
  for(let i=0;i<n;i++){
    const a=Math.random()*6.28, v=speed*(0.35+Math.random()*0.75);
    state.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,life:0.55+Math.random()*0.4,maxLife:0.9,r:2.5+Math.random()*3.5,color});
  }
}
function toast(msg){ state.toast=msg; state.toastTimer=3.2; statusEl.textContent=msg; }
function gainXp(n){
  state.xp+=n;
  if(state.xp>=state.level*60){ state.xp-=state.level*60; state.level++; state.player.maxHealth+=12;
    state.player.health=state.player.maxHealth; toast(`Level ${state.level}! Health restored.`); sfx.quest(); }
}

function currentObjective(){
  const q=QUESTS[state.questIndex];
  if(!q||state.questDone) return null;
  if(state.questProgress>=q.need){ const n=npcById(q.giver); return {x:n.x,y:n.y,label:`Return to ${n.name}`}; }
  switch(q.id){
    case 'herbs': { const h=state.scatter.herbs.find(h=>!h.taken); return h?{x:h.x,y:h.y,label:'Glowing ember herb'}:null; }
    case 'slimes': { const s=state.enemies.filter(e=>e.kind==='slime'&&e.hp>0)
      .sort((a,b)=>Math.hypot(a.x-state.player.x,a.y-state.player.y)-Math.hypot(b.x-state.player.x,b.y-state.player.y))[0];
      return s?{x:s.x,y:s.y,label:'Slime'}:null; }
    case 'pearl': return state.pearl?{x:npcById('sella').x,y:npcById('sella').y,label:'Sella'}
      : {x:2050,y:1565,label:'Sunken Shrine pearl'};
    case 'landmarks': { const lm=LANDMARKS.find(l=>!state.visited.has(l.id)); return lm?{x:lm.x,y:lm.y,label:lm.name}:null; }
    case 'crown': return {x:3150,y:1980,label:'Ash Golem at Ashen Fort'};
    default: return null;
  }
}

function completeQuest(){
  const q=QUESTS[state.questIndex];
  state.questsDone++; state.coinsCollected+=25+state.questIndex*10; gainXp(50);
  sfx.quest(); burst(state.player.x,state.player.y-20,'#ffd60a',30,190);
  if(q.id==='crown'){
    state.crown=true; state.won=true; state.questDone=true; state.screen='end'; sfx.win();
    return;
  }
  toast(`Quest complete: ${q.title}! +${25+state.questIndex*10} coins`);
  state.questIndex++; state.questProgress=0;
  if(state.questIndex===3) state.questProgress=Math.min(QUESTS[3].need,state.visited.size);
}
function checkQuestProgress(){
  const q=QUESTS[state.questIndex]; if(!q) return;
  if(q.id==='herbs') state.questProgress=Math.min(q.need,state.herbs);
  if(q.id==='slimes') state.questProgress=Math.min(q.need,state.slimesBonked);
  if(q.id==='pearl') state.questProgress=state.pearl?1:0;
  if(q.id==='landmarks') state.questProgress=Math.min(q.need,state.visited.size);
}

function nearestNpc(){
  return state.npcs.map(n=>({n,d:Math.hypot(n.x-state.player.x,n.y-state.player.y)}))
    .filter(o=>o.d<92).sort((a,b)=>a.d-b.d)[0]?.n || null;
}
function interact(){
  if(state.dialogue){
    state.dialogue.line++;
    sfx.talk();
    if(state.dialogue.line>=state.dialogue.npc.lines.length){
      const npc=state.dialogue.npc; state.dialogue=null;
      const q=QUESTS[state.questIndex];
      if(q&&q.giver===npc.id&&state.questProgress>=q.need) completeQuest();
    }
    return;
  }
  const npc=nearestNpc();
  if(npc){ state.dialogue={npc,line:0}; sfx.talk(); return; }
  const herb=state.scatter.herbs.find(h=>!h.taken&&Math.hypot(h.x-state.player.x,h.y-state.player.y)<58);
  if(herb){ herb.taken=true; state.herbs++; sfx.herb(); burst(herb.x,herb.y,'#ffb703',16,110);
    toast(`Ember herb gathered (${state.herbs}/5)`); checkQuestProgress(); return; }
  if(!state.pearlTaken&&Math.hypot(2050-state.player.x,1565-state.player.y)<80){
    state.pearlTaken=true; state.pearl=true; sfx.quest(); burst(2050,1565,'#caf0f8',34,180);
    toast('You hold the Shrine Pearl! Sail back to Sella.'); checkQuestProgress();
  }
}
function toggleMount(){
  const p=state.player;
  if(state.mode==='horse'){ state.horse={x:p.x+40,y:p.y+16}; state.mode='foot'; toast('You dismount.'); return; }
  if(state.mode==='boat'){
    // step ashore: nudge toward nearest land direction
    for(const [dx,dy] of [[-90,0],[90,0],[0,-90],[0,90],[-70,-70],[70,70]]){
      if(!inLake(p.x+dx,p.y+dy)){ state.boat={x:p.x,y:p.y}; p.x+=dx; p.y+=dy; state.mode='foot';
        sfx.splash(); toast('You step ashore.'); return; }
    }
    toast('Sail closer to shore to step off.'); return;
  }
  if(Math.hypot(state.horse.x-p.x,state.horse.y-p.y)<95){ state.mode='horse'; sfx.neigh(); toast('Riding! SHIFT to gallop, R to dismount.'); return; }
  if(Math.hypot(state.boat.x-p.x,state.boat.y-p.y)<110){ state.mode='boat'; p.x=state.boat.x; p.y=state.boat.y;
    sfx.splash(); toast('Sailing! Steer with WASD, R to step ashore.'); return; }
}
function attack(){
  const p=state.player;
  if(p.swingCd>0||state.mode!=='foot') return;
  p.swing=0.22; p.swingCd=0.34; sfx.swing();
  for(const e of state.enemies){
    if(e.hp<=0) continue;
    const d=Math.hypot(e.x-p.x,e.y-p.y);
    const ang=Math.atan2(e.y-p.y,e.x-p.x);
    let diff=Math.abs(ang-p.aim); if(diff>Math.PI) diff=6.283-diff;
    if(d<96+e.r&&diff<1.25){
      const dmg=16+state.level*4+(QUESTS[state.questIndex]?.id==='slimes'?0:6);
      e.hp-=dmg; e.flash=0.16; sfx.hit(); burst(e.x,e.y,'#ffffff',10,120);
      e.x+=Math.cos(ang)*22; e.y+=Math.sin(ang)*22;
      if(e.hp<=0){
        state.kills++; gainXp(e.kind==='golem'?200:e.kind==='wolf'?26:16);
        state.coinsCollected+=e.kind==='golem'?150:6;
        burst(e.x,e.y,e.kind==='slime'?'#06d6a0':'#ffb703',30,190); sfx.coin();
        if(e.kind==='slime'){ state.slimesBonked++; checkQuestProgress(); }
        if(e.kind==='golem'){ state.questProgress=1; completeQuest(); }
        else toast(`${e.kind==='slime'?'Slime':'Wolf'} defeated! +coins`);
      }
    }
  }
}

function update(dt){
  const p=state.player;
  state.elapsed+=dt; state.dayT=(state.dayT+dt/DAY_SECONDS)%1;
  state.weatherTimer-=dt;
  if(state.weatherTimer<=0){ state.weather=state.weather==='rain'?'clear':'rain';
    state.weatherTimer=state.weather==='rain'?34:70;
    if(state.weather==='rain') toast('Rain sweeps over Embervale…'); }
  if(state.toastTimer>0) state.toastTimer-=dt;
  p.swingCd=Math.max(0,p.swingCd-dt); p.swing=Math.max(0,p.swing-dt);
  p.hurtCd=Math.max(0,p.hurtCd-dt);
  state.objective=currentObjective();

  if(!state.dialogue){
    let dx=0,dy=0;
    if(keys.has('a')||keys.has('arrowleft'))dx-=1;
    if(keys.has('d')||keys.has('arrowright'))dx+=1;
    if(keys.has('w')||keys.has('arrowup'))dy-=1;
    if(keys.has('s')||keys.has('arrowdown'))dy+=1;
    const len=Math.hypot(dx,dy);
    const sprint=(keys.has('shift'))&&p.stamina>1;
    let speed=state.mode==='horse'?PLAYER.horse:state.mode==='boat'?PLAYER.boat:PLAYER.walk;
    if(sprint&&state.mode==='foot') speed=PLAYER.sprint;
    if(sprint&&state.mode==='horse') speed=PLAYER.horse*1.35;
    if(len>0){
      dx/=len; dy/=len;
      tryMove(p,dx*speed*dt,dy*speed*dt,state.mode);
      if(dx) p.face=dx>0?1:-1;
      p.walk+=dt*(sprint?13:9);
      if(sprint&&state.mode==='foot') p.stamina=Math.max(0,p.stamina-26*dt);
      if(state.mode==='boat'&&Math.random()<0.35)
        state.particles.push({x:p.x-dx*40,y:p.y+18,vx:-dx*40,vy:10,life:0.6,maxLife:0.6,r:4,color:'rgba(255,255,255,0.8)'});
    } else p.stamina=Math.min(100,p.stamina+18*dt);
    if(!sprint) p.stamina=Math.min(100,p.stamina+10*dt);
  }
  const cam=cameraFor(state);
  p.aim=Math.atan2(mouse.y+cam.y-p.y,mouse.x+cam.x-p.x);
  if(mouse.down) attack();

  // pickups
  for(const coin of state.coins) if(!coin.taken&&Math.hypot(coin.x-p.x,coin.y-p.y)<40){
    coin.taken=true; state.coinsCollected++; sfx.coin(); burst(coin.x,coin.y,'#ffd60a',7,80);
  }
  // landmarks
  for(const lm of LANDMARKS){
    if(Math.hypot(lm.x-p.x,lm.y-p.y)<210){
      if(!state.visited.has(lm.id)){ state.visited.add(lm.id); gainXp(18);
        toast(`Discovered: ${lm.name}  (${state.visited.size}/10)`); sfx.herb(); checkQuestProgress(); }
      else if(state.announcedLandmark!==lm.id&&state.toastTimer<=0){ /* quiet revisit */ }
      state.announcedLandmark=lm.id;
    }
  }
  // enemies AI
  for(const e of state.enemies){
    if(e.hp<=0) continue;
    e.flash=Math.max(0,e.flash-dt); e.hitCd=Math.max(0,e.hitCd-dt);
    const d=Math.hypot(p.x-e.x,p.y-e.y);
    const aggro=e.kind==='golem'?560:e.kind==='wolf'?330:250;
    let mx=0,my=0;
    if(d<aggro&&d>e.r+18){ mx=(p.x-e.x)/d; my=(p.y-e.y)/d; }
    else { const hd=Math.hypot(e.homeX-e.x,e.homeY-e.y);
      if(hd>30){ mx=(e.homeX-e.x)/hd*0.4; my=(e.homeY-e.y)/hd*0.4; }
      else { mx=Math.sin(state.elapsed*0.7+e.seed)*0.35; my=Math.cos(state.elapsed*0.6+e.seed)*0.35; } }
    const spd=e.kind==='golem'?72:e.kind==='wolf'?138:82;
    if(!inLake(e.x+mx*spd*dt,e.y+my*spd*dt)){ e.x+=mx*spd*dt; e.y+=my*spd*dt; }
    if(mx) e.face=mx>0?1:-1;
    if(e.kind==='golem'){
      e.slamCd-=dt;
      if(d<190&&e.slamCd<=0){ e.slamCd=3.4; burst(e.x,e.y+40,'#ff8500',36,240); sfx.hit();
        if(d<150&&state.mode==='foot') hurtPlayer(20); toast('The golem slams the ground — keep moving!'); }
    }
    if(d<e.r+24&&e.hitCd<=0&&state.mode!=='boat'){ e.hitCd=0.9; hurtPlayer(e.kind==='golem'?18:e.kind==='wolf'?11:7); }
  }
  // prompt
  state.prompt='';
  if(!state.dialogue){
    const npc=nearestNpc();
    if(npc) state.prompt=`E — talk to ${npc.name}`;
    else if(state.scatter.herbs.some(h=>!h.taken&&Math.hypot(h.x-p.x,h.y-p.y)<58)) state.prompt='E — gather ember herb';
    else if(!state.pearlTaken&&Math.hypot(2050-p.x,1565-p.y)<80) state.prompt='E — take the Shrine Pearl';
    else if(state.mode==='foot'&&Math.hypot(state.horse.x-p.x,state.horse.y-p.y)<95) state.prompt='R — ride the horse 🐎';
    else if(state.mode==='foot'&&Math.hypot(state.boat.x-p.x,state.boat.y-p.y)<110) state.prompt='R — board the sailboat ⛵';
    else if(state.mode!=='foot') state.prompt='R — '+(state.mode==='horse'?'dismount':'step ashore');
  }
  state.particles=state.particles.filter(pt=>{ pt.life-=dt; pt.x+=pt.vx*dt; pt.y+=pt.vy*dt; pt.vy+=160*dt; return pt.life>0; });
  checkQuestProgress();
  updateMusic(dt,true);
}
function hurtPlayer(dmg){
  const p=state.player;
  if(p.hurtCd>0) return;
  p.hurtCd=0.55; p.health-=dmg; sfx.hurt(); burst(p.x,p.y-16,'#ef476f',14,130);
  if(p.health<=0){ p.health=0; state.won=false; state.screen='end'; }
}

function startGame(){ initAudio(); if(state.screen==='title') state.screen='play'; }
function restart(keepWorld){
  const won=state.won;
  if(keepWorld&&won){ state.screen='play'; state.player.health=state.player.maxHealth; return; }
  state=freshState(); state.screen='play';
}

addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
  keys.add(k===' '?'space':k);
  initAudio();
  if(state.screen==='title'&&(k==='enter'||k===' ')) startGame();
  else if(state.screen==='end'&&k==='enter') restart(true);
  else if(state.screen==='play'){
    if(k==='e') interact();
    if(k==='r') toggleMount();
    if(k===' ') attack();
    if(k==='m') state.showMap=!state.showMap;
    if(k==='escape') state.showMap=false;
    if(k==='p') state.paused=!state.paused;
  }
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()===' '?'space':e.key.toLowerCase()));
function canvasPos(e){
  const r=canvas.getBoundingClientRect();
  return {x:(e.clientX-r.left)*VIEW.width/r.width,y:(e.clientY-r.top)*VIEW.height/r.height};
}
canvas.addEventListener('pointermove',e=>{ const p=canvasPos(e); mouse.x=p.x; mouse.y=p.y; });
canvas.addEventListener('pointerdown',e=>{
  const p=canvasPos(e); mouse.x=p.x; mouse.y=p.y; mouse.down=true; initAudio();
  if(state.screen==='title') startGame();
  else if(state.screen==='end') restart(true);
  else if(state.dialogue) interact();
  else attack();
});
addEventListener('pointerup',()=>mouse.down=false);
// touch: drag to move toward finger, tap right side to attack
let touchMove=null;
canvas.addEventListener('touchstart',e=>{ initAudio(); if(state.screen!=='play')return;
  const t=e.touches[0], p=canvasPos(t); touchMove=p; mouse.x=p.x; mouse.y=p.y; },{passive:true});
canvas.addEventListener('touchmove',e=>{ const t=e.touches[0], p=canvasPos(t); mouse.x=p.x; mouse.y=p.y;
  if(touchMove){ keys.clear();
    if(p.x>touchMove.x+24)keys.add('d'); if(p.x<touchMove.x-24)keys.add('a');
    if(p.y>touchMove.y+24)keys.add('s'); if(p.y<touchMove.y-24)keys.add('w'); } },{passive:true});
canvas.addEventListener('touchend',()=>{ keys.clear(); touchMove=null; });

// screenshot staging (?shot=title|explore|quest|win) — real game state, posed for the camera
const shot=params.get('shot');
if(shot) stageShot(shot,state,{toast,checkQuestProgress,currentObjective});

let last=performance.now();
function frame(now){
  const dt=Math.min(0.05,(now-last)/1000); last=now;
  const time=now/1000;
  if(state.screen==='play'&&!state.paused&&!state.showMap) update(dt);
  else state.objective=currentObjective();
  drawWorld(ctx,state,time);
  drawDayNightAndWeather(ctx,state,time);
  if(state.screen==='title') drawTitle(ctx,state,time);
  else {
    drawHUD(ctx,state);
    drawDialogue(ctx,state);
    if(state.showMap) drawBigMap(ctx,state);
    if(state.paused){
      ctx.fillStyle='rgba(5,10,26,0.6)'; ctx.fillRect(0,0,VIEW.width,VIEW.height);
      ctx.font='900 54px system-ui'; ctx.textAlign='center'; ctx.fillStyle='#ffd166';
      ctx.fillText('PAUSED',VIEW.width/2,VIEW.height/2-10);
      ctx.font='600 20px system-ui'; ctx.fillStyle='#fff';
      ctx.fillText('P — resume',VIEW.width/2,VIEW.height/2+34);
    }
    if(state.screen==='end') drawEnd(ctx,state,state.won,time);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
