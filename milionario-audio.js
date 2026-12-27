'use strict';

function createMilionarioAudio(index, key) {
 const packs = new Map();
 const path = index?.base;
 const clips = index?.clips;
 let session = 0;
 let source;
 let request;
 let timer;
 let finishPause;

 function stop() {
  session++;
  request?.abort();
  request = undefined;
  if(source) {
   const active = source;
   source = undefined;
   try { active.stop(); } catch {}
  }
  clearTimeout(timer);
  finishPause?.();
  finishPause = undefined;
 }

 async function load(part, context, signal, pending) {
  const entry = clips?.[key(part)];
  if(!entry) throw Error('Audio mancante');
  const [pack,offset,length] = entry;
  let bytes = packs.get(pack);
  if(!bytes) {
   const response = await fetch(path+'/'+pack+'.mp3',{
    signal,headers:{Range:'bytes='+offset+'-'+(offset+length-1)}
   });
   if(!response.ok) throw Error('Audio non disponibile');
   bytes = await response.arrayBuffer();
   if(response.status===206) {
    if(bytes.byteLength!==length) throw Error('Frammento incompleto');
    return context.decodeAudioData(bytes);
   }
   packs.set(pack,bytes);
   if(packs.size>5) packs.delete(packs.keys().next().value);
  }
  if(signal.aborted || pending!==session) return;
  return context.decodeAudioData(bytes.slice(offset,offset+length));
 }

 async function play(parts, context, volume, fallback) {
  stop();
  const pending = session;
  request = new AbortController();
  const signal = request.signal;
  try {
   if(!context || !clips) throw Error('Lettore non disponibile');
   const ready = context.state==='running' ? Promise.resolve() : context.resume();
   const incoming = parts.map(async part=>{
    return load(part,context,signal,pending).then(buffer=>({buffer}),error=>({error}));
   });
   await ready;
   for(const [i,part] of parts.entries()) {
    const {buffer,error} = await incoming[i];
    if(pending!==session) return;
    if(error) throw error;
    if(!buffer || context.state!=='running') throw Error('Riproduzione non disponibile');
    const clip = context.createBufferSource();
    source = clip;
    clip.buffer = buffer;
    clip.connect(volume);
    await new Promise(resolve=>{
     clip.onended = resolve;
     clip.start();
    });
    clip.disconnect();
    if(pending!==session) return;
    source = undefined;
    await new Promise(resolve=>{
     finishPause = resolve;
     timer = setTimeout(resolve,part.pause);
    });
    if(pending!==session) return;
    finishPause = undefined;
   }
  } catch (error) {
   if(pending===session) {
    console.warn('Riproduzione MP3 del quiz non disponibile',error);
    stop();
    fallback(parts);
   }
  }
 }

 return {stop,play,available:!!clips};
}
