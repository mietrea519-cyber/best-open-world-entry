// Tiny synthesized sound: no audio files, everything is WebAudio oscillators.
let ctx=null, master=null, musicTimer=0, noteIndex=0;
const SCALE=[261.63,293.66,329.63,392,440,523.25,587.33,659.25];
export function initAudio(){
  if (ctx) { if (ctx.state==='suspended') ctx.resume(); return; }
  try{
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    master=ctx.createGain(); master.gain.value=0.16; master.connect(ctx.destination);
  }catch(e){ ctx=null; }
}
function tone(freq,dur=0.18,type='sine',vol=0.5,slide=0){
  if(!ctx||!master) return;
  const o=ctx.createOscillator(), g=ctx.createGain(), t=ctx.currentTime;
  o.type=type; o.frequency.setValueAtTime(freq,t);
  if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(40,freq+slide),t+dur);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.02);
}
export const sfx={
  swing:()=>tone(620,0.12,'triangle',0.25,-380),
  hit:()=>tone(160,0.14,'square',0.3,-70),
  hurt:()=>tone(220,0.22,'sawtooth',0.28,-120),
  coin:()=>{tone(988,0.1,'sine',0.35);setTimeout(()=>tone(1319,0.16,'sine',0.35),70);},
  herb:()=>tone(784,0.2,'sine',0.35,240),
  quest:()=>{[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,0.24,'triangle',0.4),i*110));},
  talk:()=>tone(440,0.08,'sine',0.2,60),
  splash:()=>tone(300,0.25,'sine',0.2,-180),
  neigh:()=>tone(520,0.3,'triangle',0.3,260),
  win:()=>{[523,659,784,1047,1319].forEach((f,i)=>setTimeout(()=>tone(f,0.4,'triangle',0.45),i*150));},
};
export function updateMusic(dt,playing){
  if(!ctx||!playing) return;
  musicTimer-=dt;
  if(musicTimer<=0){
    musicTimer=0.62;
    const pattern=[0,2,4,2,5,4,2,1,0,2,4,7,5,4,2,1];
    tone(SCALE[pattern[noteIndex%pattern.length]],0.55,'triangle',0.12);
    if(noteIndex%4===0) tone(SCALE[0]/2,1.1,'sine',0.14);
    noteIndex++;
  }
}
