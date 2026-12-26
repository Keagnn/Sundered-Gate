// Shared combat and preview sound assets. Sources are decoded once per context.
export function makeSpellBuffers(ctx){
 let spellBuffers;


 spellBuffers={};
 for(const [kind,duration] of [['arcane',.18],['arcane_blast',.25],['fire',.38],['fire_impact',.62],['impact',.46],['echo_cast',.29],['echo_impact',.34],['sunshot_release',.24],['sunshot_impact',.29],['aegis_cast',.65],['aegis_hit',.22],['aegis_break',.38],['grasp_gather',.36],['grasp_rise',.55],['grasp_release',.38],['orb_contact',.16],['orb_nova',.32],['orb_singularity',.5],['knockback_wave',.58],['arrow_rain_launch',.36],['arrow_rain_fall',.33],['void_launch',.34],['void_open',.64],['void_collapse',.38],['trap_throw',.26],['trap_arm',.18],['trap_blast',.48],['titan_charge',.42],['titan_sweep',.31],['titan_impact',.27],['fury_start',.56],['fury_hit',.23],['fury_end',.30]]){
  spellBuffers[kind]=Array.from({length:3},(_,variant)=>{
   const rate=ctx.sampleRate,b=ctx.createBuffer(1,Math.ceil(rate*duration),rate),data=b.getChannelData(0);
   let phase=0,phase2=0,phase3=0,low=0,mid=0,air=0,airSoft=0,body=0;
   const airFilter=1-Math.exp(-2*Math.PI*560/rate),bodyFilter=1-Math.exp(-2*Math.PI*180/rate);
   for(let i=0;i<data.length;i++){
    const t=i/rate,u=t/duration,n=Math.random()*2-1;
    low+=.035*(n-low);mid+=.22*(n-mid);
    const attack=Math.min(1,t/.008),tail=Math.min(1,(duration-t)/.025);
    let v=0;
    if(kind==='arcane'){
     const hz=(920+variant*65)*Math.exp(-t*9)+210;phase+=2*Math.PI*hz/rate;phase2+=2*Math.PI*hz*1.51/rate;
     v=(Math.sin(phase)*.55+Math.sin(phase2)*.19+(n-mid)*.10)*Math.exp(-t*20);
    }else if(kind==='arcane_blast'||kind==='echo_cast'){
     // A clear staff release: a rounded arcane snap and a resonant
     // descending energy sweep. Mid-register partials convey the launch
     // without the old piercing whistle or a drum-like sub-bass hit.
     const echo=kind==='echo_cast',hz=335+(echo?345:290)*Math.exp(-t*11)+variant*8;
     phase+=2*Math.PI*hz/rate;
     phase2+=2*Math.PI*(hz*1.48+18)/rate;
     phase3+=2*Math.PI*(570+240*Math.exp(-t*20)+variant*13)/rate;
     air+=airFilter*(n-air);airSoft+=airFilter*(air-airSoft);body+=bodyFilter*(airSoft-body);
     const snap=Math.exp(-t*36),sweep=Math.exp(-t*11),shimmer=Math.exp(-t*15);
     // A brief phase-modulated onset becomes a smooth, hollow magic tone.
     const tone=Math.sin(phase+(.72*snap+.13)*Math.sin(phase2));
     const release=Math.min(1,t/.012);
     v=release*(tone*.53*sweep+Math.sin(phase2)*.19*shimmer+Math.sin(phase3)*.15*snap
       +(airSoft-body)*.23*Math.exp(-t*9));
    }else if(kind==='echo_impact'){
     // A slightly weightier magical pop, not a second bright bell.
     phase+=2*Math.PI*(140*Math.exp(-t*10)+54)/rate;
     phase2+=2*Math.PI*(300*Math.exp(-t*4)+60+variant*7)/rate;
     air+=airFilter*(n-air);airSoft+=airFilter*(air-airSoft);body+=bodyFilter*(airSoft-body);
     const swell=Math.min(1,t/.018);
     v=swell*(Math.sin(phase)*.43*Math.exp(-t*12)+Math.sin(phase2)*.13*Math.exp(-t*11)+body*.39*Math.exp(-t*8)+(airSoft-body)*.22*Math.exp(-t*10));
    }else if(kind==='sunshot_release'){
     // The string snaps first; a bright, ascending enchanted shaft rush follows.
     // Shape the air with the shared filters rather than layering extra voices.
     const hz=182+variant*8+58*Math.exp(-t*34);
     phase+=2*Math.PI*hz/rate;phase2+=2*Math.PI*(hz*2.07+11)/rate;
     phase3+=2*Math.PI*(420+360*(1-Math.exp(-t*19))+variant*14)/rate;
     air+=airFilter*(n-air);airSoft+=airFilter*(air-airSoft);
     const twang=(Math.sin(phase)*.48+Math.sin(phase2)*.20)*Math.exp(-t*35);
     const snap=(n-mid)*.26*Math.exp(-t*85);
     const flight=(1-Math.exp(-t*47))*Math.exp(-t*12);
     const shimmer=Math.sin(phase3+.20*Math.sin(phase2))*.37;
     v=twang+snap+flight*(shimmer+(air-airSoft)*1.15+mid*.22);
    }else if(kind==='sunshot_impact'){
     // A compact physical hit followed by two glassy, rapidly fading partials.
     // No bass explosion or repeated ringing on subsequent pierces.
     phase+=2*Math.PI*(125+85*Math.exp(-t*28)+variant*5)/rate;
     phase2+=2*Math.PI*(625+variant*18)/rate;
     phase3+=2*Math.PI*(997+variant*23)/rate;
     air+=airFilter*(n-air);airSoft+=airFilter*(air-airSoft);
     const strike=(Math.sin(phase)*.43+(n-mid)*.32)*Math.exp(-t*43);
     const crystal=(1-Math.exp(-t*105))*Math.exp(-t*15);
     v=strike+crystal*(Math.sin(phase2)*.47+Math.sin(phase3)*.20+(air-airSoft)*.23);
    }else if(kind==='aegis_cast'){
     // Rising magical pressure gathers into a crystalline seal. A rounded
     // sustained resonance (rather than a descending projectile chirp).
     const rise=Math.min(1,t/.19),after=Math.max(0,t-.19),fund=176+102*(1-Math.exp(-t*13))+variant*5;
     phase+=2*Math.PI*fund/rate;phase2+=2*Math.PI*(fund*1.52+7)/rate;phase3+=2*Math.PI*(fund*2.08+18)/rate;
     air+=airFilter*(n-air);airSoft+=airFilter*(air-airSoft);body+=bodyFilter*(airSoft-body);
     const gather=Math.sin(rise*Math.PI/2)**1.5*Math.exp(-after*5.5);
     const seal=t>.19?(1-Math.exp(-after*78))*Math.exp(-after*11):0;
     const shimmer=Math.sin(phase3+.22*Math.sin(phase2));
     v=gather*(Math.sin(phase)*.31+Math.sin(phase2)*.22+shimmer*.11+(airSoft-body)*.45)
       +seal*(Math.sin(phase2)*.18+shimmer*.21+(n-mid)*.07);
    }else if(kind==='aegis_hit'){
     // Compact, soft resonant tick: no repeated weapon sound when blocked.
     phase+=2*Math.PI*(360+variant*13+85*Math.exp(-t*28))/rate;
     phase2+=2*Math.PI*(590+variant*19)/rate;
     const swell=Math.min(1,t/.012);
     v=swell*(Math.sin(phase)*.42*Math.exp(-t*20)+Math.sin(phase2)*.18*Math.exp(-t*25)+(n-mid)*.14*Math.exp(-t*65));
    }else if(kind==='aegis_break'){
     // A brittle magical fracture with a short dispersing crystalline tail.
     phase+=2*Math.PI*(270+130*Math.exp(-t*9)+variant*6)/rate;
     phase2+=2*Math.PI*(540+variant*17)/rate;phase3+=2*Math.PI*(780+variant*23)/rate;
     air+=airFilter*(n-air);airSoft+=airFilter*(air-airSoft);
     const crack=(n-mid)*.30*Math.exp(-t*45),scatter=Math.exp(-t*11)*(.52+.48*Math.sin(t*82)**2);
     v=crack+scatter*(airSoft*.58+Math.sin(phase)*.22+Math.sin(phase2)*.16+Math.sin(phase3)*.075);
    }else if(kind==='grasp_gather'){
     // Low spectral pressure builds while the roots spread underground.
     phase+=2*Math.PI*(70+48*u+variant*3)/rate;
     phase2+=2*Math.PI*(155+80*u+variant*5)/rate;
     air+=airFilter*(n-air);airSoft+=airFilter*(air-airSoft);body+=bodyFilter*(airSoft-body);
     const swell=Math.sin(Math.PI*u)**.8;
     v=swell*(Math.sin(phase)*.30+Math.sin(phase2)*.12+body*.8+(airSoft-body)*.9);
    }else if(kind==='grasp_rise'){
     // A ghostly whip that curls into a resonant tightening sound.
     const hz=125+160*(1-Math.exp(-t*15))+variant*4;
     phase+=2*Math.PI*hz/rate;phase2+=2*Math.PI*(hz*1.51+6)/rate;
     air+=airFilter*(n-air);airSoft+=airFilter*(air-airSoft);body+=bodyFilter*(airSoft-body);
     const surge=Math.sin(Math.PI*u)**.7*Math.exp(-t*2.8),grip=(1-Math.exp(-t*32))*Math.exp(-t*13);
     v=surge*(Math.sin(phase+.48*Math.sin(phase2))*.41+Math.sin(phase2)*.18+(airSoft-body)*.9)+grip*(mid*.44+Math.sin(phase)*.24);
    }else if(kind==='grasp_release'){
     // A soft descending spectral hiss rather than a bone rattle.
     phase+=2*Math.PI*(230-135*u+variant*4)/rate;phase2+=2*Math.PI*(350-170*u+variant*6)/rate;
     air+=airFilter*(n-air);airSoft+=airFilter*(air-airSoft);
     const fade=Math.sin(Math.PI*u)**.7*(1-u);
     v=fade*(Math.sin(phase)*.28+Math.sin(phase2)*.16+airSoft*.72+mid*.38);
    }else if(kind.startsWith('orb_')){
     // Resonant arcane energy: soft contact, violet nova, deep singularity.
     const large=kind==='orb_singularity',nova=kind==='orb_nova',power=large?2:nova?1:0;
     const hz=(large?120:nova?205:310)+(large?230:140)*Math.exp(-t*(large?8:18))+variant*6;
     phase+=2*Math.PI*hz/rate;phase2+=2*Math.PI*(hz*1.5+24)/rate;phase3+=2*Math.PI*(hz*2.02+17)/rate;
     air+=airFilter*(n-air);airSoft+=airFilter*(air-airSoft);body+=bodyFilter*(airSoft-body);
     const swell=Math.min(1,t/.013),fade=Math.exp(-t*(large?6:nova?11:23));
     v=swell*fade*(Math.sin(phase+.55*Math.exp(-t*13)*Math.sin(phase2))*.48+Math.sin(phase2)*.20+Math.sin(phase3)*.09+(airSoft-body)*(.3+power*.22)+body*power*.25);
    }else if(kind==='knockback_wave'){
     // Physical pressure impulse: hard initial crack, short chesty thump,
     // widening air rush and rolling dust. No pitched spell or metallic clang.
     const hz=47+(115+variant*6)*Math.exp(-t*25);phase+=2*Math.PI*hz/rate;
     phase2+=2*Math.PI*(63+35*Math.exp(-t*13)+variant*3)/rate;
     air+=airFilter*(n-air);airSoft+=airFilter*(air-airSoft);body+=bodyFilter*(airSoft-body);
     const crack=(n-mid)*.50*Math.exp(-t*64);
     const thump=(Math.sin(phase)*.56+Math.sin(phase2)*.24)*Math.exp(-t*13);
     const pressure=(1-Math.exp(-t*35))*Math.exp(-t*7.8);
     const rush=(air-airSoft)*1.6+mid*.35+(airSoft-body)*1.55;
     const rubble=(body*.92+low*.32)*Math.exp(-t*5.4);
     v=crack+thump+pressure*rush+rubble;
    }else if(kind==='arrow_rain_launch'){
     // A short multi-arrow bowstring release, followed by shafts rushing away.
     // Damped string vibration and air, rather than the normal single-shot asset.
     phase+=2*Math.PI*(165+variant*9+55*Math.exp(-t*29))/rate;
     phase2+=2*Math.PI*(340+variant*17)/rate;
     air+=airFilter*(n-air);airSoft+=airFilter*(air-airSoft);
     const twang=Math.exp(-t*26)*(Math.sin(phase)*.37+Math.sin(phase2)*.14);
     const snap=(n-mid)*.25*Math.exp(-t*70);
     const wind=(1-Math.exp(-t*32))*Math.exp(-t*9.5)*((air-airSoft)*1.75+mid*.35);
     v=twang+snap+wind;
    }else if(kind==='arrow_rain_fall'){
     // Descending shafts rush past, then strike in a tight cluster of distinct
     // wooden/earthy ticks. Audio starts .19s before the damage pulse.
     air+=airFilter*(n-air);airSoft+=airFilter*(air-airSoft);body+=bodyFilter*(airSoft-body);
     const flight=Math.min(1,t/.19),rush=t<.19?Math.sin(flight*Math.PI/2)**1.2:Math.exp(-(t-.19)*50);
     const hiss=(air-airSoft)*1.45+mid*.24;
     let impacts=0;
     for(let j=0;j<5;j++){const age=t-(.174+j*.013+(j%2)*.004+variant*.001);if(age<0)continue;
      impacts+=Math.exp(-age*66)*((n-mid)*.19+Math.sin(2*Math.PI*(110+j*23)*age)*.16+body*.26);
     }
     v=rush*hiss+impacts;
    }else if(kind==='fury_start'||kind==='fury_hit'||kind==='fury_end'){
     // Armor plates lock into place: dry steel clacks, a low body thud, and short grit.
     const start=kind==='fury_start',end=kind==='fury_end';
     const hz=end?95-38*u:65+90*Math.exp(-t*18);
     phase+=2*Math.PI*hz/rate;phase2+=2*Math.PI*(510+variant*21)/rate;phase3+=2*Math.PI*(890+variant*33)/rate;
     const metal=(at)=>{const a=t-at;return a<0?0:Math.exp(-a*27)*((n-mid)*.35+Math.sin(phase2)*.24+Math.sin(phase3)*.13);};
     v=metal(0)+(start?metal(.12)+metal(.27):0)+(Math.sin(phase)*.58+low*.4)*Math.exp(-t*13);
     if(start&&t>.27)v+=Math.sin(phase)*.37*Math.exp(-(t-.27)*12);
    }else if(kind==='titan_charge'||kind==='titan_sweep'||kind==='titan_impact'){
     // Rising spectral steel, a huge blade displacing air, and one heavy metallic hit.
     const charge=kind==='titan_charge',impact=kind==='titan_impact';
     const hz=charge?76+95*u:impact?56+108*Math.exp(-t*22):115+190*Math.exp(-t*13);
     phase+=2*Math.PI*hz/rate;phase2+=2*Math.PI*(hz*2.07+21+variant*7)/rate;phase3+=2*Math.PI*(420+variant*28+180*Math.exp(-t*13))/rate;
     air+=airFilter*(n-air);airSoft+=airFilter*(air-airSoft);body+=bodyFilter*(airSoft-body);
     if(charge){const env=Math.sin(Math.PI*u)**.7;v=env*(Math.sin(phase)*.38+Math.sin(phase2)*.17+Math.sin(phase3)*.10+body*.8+(airSoft-body)*.65);}
     else if(impact){const snap=(n-mid)*.40*Math.exp(-t*68),thump=(Math.sin(phase)*.63+body*.65)*Math.exp(-t*17);
      v=snap+thump+(Math.sin(phase2)*.23+Math.sin(phase3)*.17)*Math.exp(-t*15);}
     else{const env=(1-Math.exp(-t*38))*Math.exp(-t*8),airRush=(air-airSoft)*1.7+mid*.4+(airSoft-body)*1.3;
      v=env*(airRush+Math.sin(phase)*.49+Math.sin(phase2)*.17)+(n-mid)*.26*Math.exp(-t*75);}
    }else if(kind==='void_launch'||kind==='void_open'||kind==='void_collapse'){
     // A lower, layered vortex sound: descending release, rising suction,
     // and a short inward snap. No piercing whistle or repeated pulse noise.
     const opening=kind==='void_open',closing=kind==='void_collapse';
     const hz=opening?78+145*u:closing?210*(1-u)+42:170+240*Math.exp(-t*13);
     phase+=2*Math.PI*hz/rate;phase2+=2*Math.PI*(hz*1.49+variant*4)/rate;
     air+=airFilter*(n-air);airSoft+=airFilter*(air-airSoft);
     const env=opening?Math.sin(Math.PI*u)**.7:closing?Math.sin(Math.PI*u)**.8:Math.exp(-t*9);
     const snap=(n-mid)*Math.exp(-t*70)*.32;
     v=env*(Math.sin(phase)*.34+Math.sin(phase2)*.17+(air-airSoft)*1.6+low*.46)+snap;
    }else if(kind==='trap_throw'||kind==='trap_arm'||kind==='trap_blast'){
     // Dry mechanism: leather/metal release, ratchet clicks, then the
     // charge and scattering steel. No magical resonant tone.
     const blast=kind==='trap_blast',arm=kind==='trap_arm';
     phase+=2*Math.PI*(blast?82+65*Math.exp(-t*19):arm?290:154)/rate;
     phase2+=2*Math.PI*(arm?845+variant*35:blast?480:320)/rate;
     air+=airFilter*(n-air);airSoft+=airFilter*(air-airSoft);
     if(blast){
      const crack=(n-mid)*.62*Math.exp(-t*57),thump=(Math.sin(phase)*.51+low*.65)*Math.exp(-t*13);
      let debris=0;for(let j=0;j<4;j++){const d=t-.035-j*.043;if(d>=0)debris+=Math.exp(-d*55)*((n-mid)*.18+Math.sin((670+j*160)*d*2*Math.PI)*.13);}
      v=crack+thump+mid*.56*Math.exp(-t*12)+debris;
     }else if(arm){const tick=Math.exp(-t*73)+(t>.065?Math.exp(-(t-.065)*86)*.75:0);v=tick*((n-mid)*.55+Math.sin(phase2)*.19+Math.sin(phase)*.14);}
     else v=Math.exp(-t*22)*((n-mid)*.37+Math.sin(phase)*.35)+Math.sin(Math.PI*u)*(air-airSoft)*1.2;
    }else if(kind==='fire'){
     // Combustion ignition, rushing air, and a low flame roar in one bounded cue.
     const hz=140+360*Math.exp(-t*12);phase+=2*Math.PI*hz/rate;phase2+=2*Math.PI*(185+variant*17)*Math.exp(-t*3)/rate;
     const rush=Math.sin(Math.PI*Math.min(.999,u))**.68,crackle=(n-mid)*Math.exp(-t*34);
     v=mid*.9*rush+low*.7*rush+Math.sin(phase)*.23*Math.exp(-t*8)+Math.sin(phase2)*.19*rush+crackle*.28;
    }else if(kind==='fire_impact'){
     // Sharp initial crack, deep pressure wave, then a falling crackling ember tail.
     const hz=125*Math.exp(-t*15)+42;phase+=2*Math.PI*hz/rate;phase2+=2*Math.PI*(83+variant*5)*Math.exp(-t*3)/rate;
     const sparks=(n-mid)*(.28+.32*Math.max(0,Math.sin(t*83+variant)))*Math.exp(-t*9);
     v=Math.sin(phase)*.66*Math.exp(-t*9)+Math.sin(phase2)*.22*Math.exp(-t*7)+mid*.94*Math.exp(-t*13)+low*.7*Math.exp(-t*6)+sparks+(n-mid)*.28*Math.exp(-t*75);
    }else{
     const hz=105*Math.exp(-t*12)+36;phase+=2*Math.PI*hz/rate;
     v=Math.sin(phase)*.43*Math.exp(-t*13)+mid*.85*Math.exp(-t*9)+(n-mid)*.24*Math.exp(-t*65)+low*.5*Math.exp(-t*6);
    }
    data[i]=Math.tanh(v*1.4)*attack*tail;
   }
   return b;
  });
 }

 return spellBuffers;
}
export function makeMaulBuffers(ctx){
 let maulBuffers;


 maulBuffers=Array.from({length:3},(_,variant)=>{
  const rate=ctx.sampleRate,buffer=ctx.createBuffer(1,Math.ceil(rate*.32),rate),data=buffer.getChannelData(0);
  let low=0,previous=0;
  for(let i=0;i<data.length;i++){
   const t=i/rate,n=Math.random()*2-1;low+=.12*(n-low);
   const crack=(n-previous)*Math.exp(-t*95)*.17;previous=n;
   const rubble=low*Math.exp(-t*17)*.65;
   const thud=Math.sin(2*Math.PI*((85+variant*7)*t-65*t*t))*Math.exp(-t*23)*.55;
   const stone=Math.sin(2*Math.PI*197*t)*Math.exp(-t*38)*.12;
   data[i]=Math.tanh((crack+rubble+thud+stone)*1.4)*Math.min(1,t/.0015);
  }
  return buffer;
 });

 return maulBuffers;
}
export function rewardTone(ctx,output,frequency,start,duration,volume){
  const oscillator=ctx.createOscillator(),gain=ctx.createGain();
  oscillator.type='sine';
  oscillator.frequency.value=frequency;
  gain.gain.setValueAtTime(.00001,start);
  gain.gain.exponentialRampToValueAtTime(volume,start+.008);
  gain.gain.exponentialRampToValueAtTime(.00001,start+duration);
  oscillator.connect(gain);gain.connect(output);
  oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
  oscillator.start(start);oscillator.stop(start+duration+.01);return oscillator;
}

export const spellGain=kind=>kind==='fury_start'?.28:kind==='fury_hit'?.17:kind==='fury_end'?.13:kind==='titan_charge'?.20:kind==='titan_sweep'?.29:kind==='titan_impact'?.30:kind==='void_launch'?.22:kind==='void_open'?.29:kind==='void_collapse'?.20:kind==='trap_throw'?.18:kind==='trap_arm'?.15:kind==='trap_blast'?.29:kind==='arcane'?.15:kind==='arcane_blast'?.19:kind==='echo_cast'?.22:kind==='echo_impact'?.19:kind==='sunshot_release'?.18:kind==='sunshot_impact'?.15:kind==='aegis_cast'?.22:kind==='aegis_hit'?.11:kind==='aegis_break'?.16:kind==='grasp_gather'?.18:kind==='grasp_rise'?.25:kind==='grasp_release'?.14:kind==='orb_contact'?.10:kind==='orb_nova'?.18:kind==='orb_singularity'?.25:kind==='knockback_wave'?.29:kind==='arrow_rain_launch'?.18:kind==='arrow_rain_fall'?.22:kind==='fire'?.25:kind==='fire_impact'?.30:.36;
export function createStormAudio(ctx,output){
 const buffers={},loading={},active={wind:new Set(),lightning:new Set()},last={wind:-Infinity,lightning:-Infinity};
 const assets={wind:'/audio/storm-wind.mp3',lightning:'/audio/storm-lightning.mp3'};
 function preload(){
  return Promise.all(Object.entries(assets).map(([kind,url])=>{
   if(buffers[kind])return Promise.resolve();
   if(!loading[kind])loading[kind]=fetch(url).then(r=>{if(!r.ok)throw Error('Storm audio unavailable');return r.arrayBuffer();}).then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>{buffers[kind]=buffer;}).catch(()=>{}).finally(()=>{delete loading[kind];});
   return loading[kind];
  }));
 }
 function play(kind,attenuation=1){
  if(!buffers[kind]||ctx.state!=='running'||attenuation<=0)return;
  const now=ctx.currentTime,voices=active[kind];
  // One wind layer and one thunder layer globally, never stacked copies.
  if(voices.size>=1||now-last[kind]<(kind==='wind'?1.4:1.8))return;
  try{
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=buffers[kind];gain.gain.value=(kind==='wind'?.28:.32)*Math.min(1,attenuation);
   source.playbackRate.value=kind==='lightning'?.95+Math.random()*.10:1;
   source.connect(gain);gain.connect(typeof output==='function'?output():output);
   source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect();};
   source.start();voices.add(source);last[kind]=now;
  }catch{}
 }
 function stop(){for(const voices of Object.values(active)){for(const source of voices){try{source.stop();}catch{}}voices.clear();}last.wind=last.lightning=-Infinity;}
 return {preload,play,stop};
}
// Times match the three-second visual demonstrations; only trigger crossed cues.
export const previewCues={
 grasp_of_the_dead:[[.5,'grasp_gather'],[.86,'grasp_rise'],[2.36,'grasp_release']],
 stormcaller:[[.35,'wind'],[.35,'lightning'],[2.25,'wind']],
 firebolt:[[.4,'fire'],[1.05,'fire_impact']],arcane_orbs:[[.45,'orb_contact'],[1.26,'orb_nova'],[1.85,'orb_singularity']],
 rift:[[.45,'fury_start'],[.56,'fury_hit'],[1.24,'fury_hit'],[1.92,'fury_hit'],[2.7,'fury_end']],void_arrow:[[.34,'void_launch'],[.78,'void_open'],[2.61,'void_collapse']],
 arrowrain:[[.5,'arrow_rain_launch'],[.86,'arrow_rain_fall'],[1.21,'arrow_rain_fall'],[1.56,'arrow_rain_fall'],[1.91,'arrow_rain_fall']],knockback:[[.8,'knockback_wave']],shrapnel_trap:[[.5,'trap_throw'],[.88,'trap_arm'],[1.12,'trap_blast']],aegis:[[.4,'aegis_cast'],[1.18,'aegis_hit'],[1.90,'aegis_break']]
};
