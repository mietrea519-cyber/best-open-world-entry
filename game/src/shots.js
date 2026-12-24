// Screenshot scenes: each poses the real game state so the frame shows genuine play.
// title = cover, explore = horseback HUD + minimap + route, quest = dialogue + quest tracker,
// win = Crown victory screen over Ashen Fort.
export function stageShot(name,state,helpers){
  const p=state.player;
  if(name==='title'){
    state.screen='title'; p.x=880; p.y=1220; state.dayT=0.19;
    state.visited=new Set(['town','windmill','forest']);
    return;
  }
  if(name==='explore'){
    state.screen='play'; state.mode='horse';
    p.x=1480; p.y=1540; p.face=1; p.walk=2.2; p.health=86; p.stamina=72;
    state.dayT=0.2; state.questIndex=2; state.questProgress=0;
    state.herbs=5; state.coinsCollected=47; state.level=3; state.questsDone=2;
    state.visited=new Set(['town','windmill','forest','lake','falls']);
    state.horse={x:p.x,y:p.y};
    helpers.toast('Mirror Lake — sail to the Sunken Shrine');
    state.toastTimer=99;
    return;
  }
  if(name==='quest'){
    state.screen='play'; p.x=640; p.y=1465; p.face=1;
    state.dayT=0.22; state.questIndex=0; state.herbs=3; state.questProgress=3;
    state.coinsCollected=18; state.level=2;
    state.scatter.herbs.forEach((h,i)=>{ if(i<3) h.taken=true; });
    const mira=state.npcs.find(n=>n.id==='mira');
    state.dialogue={npc:mira,line:1};
    return;
  }
  if(name==='win'){
    state.screen='end'; state.won=true; state.questDone=true; state.questIndex=4;
    p.x=3150; p.y=2070; state.dayT=0.18; state.crown=true; state.pearl=true; state.pearlTaken=true;
    state.herbs=5; state.coinsCollected=231; state.level=6; state.questsDone=5; state.kills=17;
    state.elapsed=754;
    state.visited=new Set(['town','windmill','forest','lake','shrine','peak','market','cave','fort','falls']);
    const golem=state.enemies.find(e=>e.kind==='golem'); if(golem) golem.hp=0;
    return;
  }
  state.screen='title';
}
