(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const api = 'https://nchtaewykddmnjolcebs.supabase.co/functions/v1/controcorrente-sala';
  const form=by('richiesta'), fields=form.elements, send=form.querySelector('[type=submit]'), time=by('ora');
  const special=new Set(['2026-12-24','2026-12-25','2026-12-31']);
  const date = d => new Date(d+'T12:00:00Z');
  const iso = d => d.toISOString().slice(0,10);
  const title = d => date(d).toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const now=()=>{
    const p=Object.fromEntries(new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
    return {day:p.year+'-'+p.month+'-'+p.day,minute:+p.hour*60 + +p.minute};
  };
  const minute=()=>time.value && time.validity.valid ? time.valueAsNumber/60000 : NaN;
  const valid=m=>Number.isInteger(m)&&m>=1140&&m<=1350;
  const chiusure=window.CCChiusure;
  const closed=d=>chiusure?.isClosed(d,'cena')===true;
  const reason=(d,m,n=now())=>d<n.day?'Data passata':closed(d)?'Chiusura straordinaria':special.has(d)?'Cena ordinaria non disponibile':date(d).getUTCDay()===1?'Lunedì chiuso':d===n.day&&m<n.minute?'Orario passato':!chiusure?.ready?'Verifica chiusure in corso o non disponibile':'';
  const initial=now();
  if(initial.minute>=1200 && initial.minute<1350){
    const t=Math.min(1350,Math.ceil((initial.minute+10)/15)*15);
    time.value=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
  }
  let month=initial.day.slice(0,7),day='',today=initial.day,revision=0,controller,timer,checking=false,selected;
  const cells=new Map(), slots=new Map();
  async function lookup(d,m,signal){
    if(!valid(m)||reason(d,m)||date(d)-date(now().day)>=45*86400000)return null;
    const c=new AbortController(),abort=()=>c.abort(),limit=setTimeout(abort,5500);
    signal?.addEventListener('abort',abort,{once:true});
    try{
      const response=await fetch(api+'?date='+d+'&minute='+m,{cache:'no-store',signal:c.signal,credentials:'omit'});
      if(!response.ok)return null;
      const {available:a,largest:l,manual_reserved:manual}=await response.json();
      return Number.isInteger(a)&&Number.isInteger(l)&&a>=0&&a<=26&&l>=0&&l<=11&&l<=a?{a,l,manual:Number.isInteger(manual)&&manual>0?manual:0}:null;
    }catch{return null}finally{clearTimeout(limit);signal?.removeEventListener('abort',abort)}
  }
  function show(){
    if(!day)return;
    const m=minute(),p=Number(fields.persone.value),s=selected;
    const problem=reason(day,m)||(!valid(m)?'Scegli un orario dalle 19:00 alle 22:30.':'');
    const full=s&&(s.a===0||p>s.l);
    by('esito').textContent=problem||(checking||s===undefined?'Controllo disponibilità…':
      !s?'Disponibilità da verificare. Puoi chiedere al ristorante su WhatsApp.':
      !s.a?'Nessun posto a quest’ora. Prova un altro orario o giorno.':
      (s.manual?'Posti liberi indicativi: '+s.a+' · Disposizione del gruppo da verificare con il ristorante.':'Posti liberi: '+s.a+' · Gruppo singolo fino a '+s.l+(s.l===1?' persona.':' persone.'))+
        (full?' Il gruppo non trova posto insieme. Cambia orario o giorno.':''));
    send.disabled=!!(problem||full||checking||s===undefined);
    send.textContent=checking?'Controllo…':s===null?'Chiedi disponibilità su WhatsApp':'Apri WhatsApp e invia la richiesta';
  }
  function paint(d,s){
    const b=cells.get(d);if(!b)return;
    const why=reason(d,minute());
    b.disabled=!!why;
    const label=closed(d)?'CHIUSO':why?(why.startsWith('Verifica')?'…':'–'):s===undefined?'…':!s?'?':String(s.a);
    b.lastChild.textContent=label;
    b.dataset.stato=closed(d)?'chiuso':!s?'attesa':s.a?'ok':'zero';
    b.setAttribute('aria-label',title(d)+' · '+(why||(s?s.a+(s.manual?' posti indicativi alle ':' posti alle ')+time.value:s===undefined?'verifica in corso':'da verificare')));
    b.setAttribute('aria-pressed',String(day===d));
    b.title=b.getAttribute('aria-label');
  }
  function choose(d){
    if(reason(d,minute()))return;
    day=fields.giorno.value=d;
    fields.orario.value=time.value;
    by('titolo').textContent='Solo tavolo · '+title(d);
    by('domenica').hidden=date(d).getUTCDay()!==0;
    form.hidden=false;
    for(const [k,b] of cells)b.setAttribute('aria-pressed',String(k===d));
    selected=undefined;show();refreshDay();
    by('titolo').focus({preventScroll:true});form.scrollIntoView({block:'start'});
  }
  let seq=0;
  async function refreshDay(){
    if(!day||checking)return;
    const id=++seq,d=day,m=minute();
    const s=await lookup(d,m);
    if(id!==seq||d!==day||!Object.is(m,minute())||checking)return;
    selected=s;slots.set(d,s);paint(d,s);show();
  }
  function refresh(delay=0){
    controller?.abort();clearTimeout(timer);
    const id=++revision,m=minute(),n=now();
    controller=new AbortController();
    const signal=controller.signal;
    by('avviso').textContent=valid(m)?'Dalle 19:00 alle 22:30 · Lunedì chiuso':'Scegli un orario dalle 19:00 alle 22:30.';
    slots.clear();selected=undefined;++seq;
    const todo=[];
    for(const [d] of cells){
      paint(d,valid(m)?undefined:null);
      if(!reason(d,m,n)&&valid(m)&&d!==day)todo.push(d);
    }
    show();
    async function worker(){
      while(id===revision&&todo.length){
        const d=todo.shift(),s=await lookup(d,m,signal);
        if(id===revision&&day!==d){slots.set(d,s);paint(d,s)}
      }
    }
    timer=setTimeout(()=>{if(day)refreshDay();for(let i=0;i<3;i++)worker()},delay);
  }
  function draw(){
    const first=date(month+'-01'),grid=by('giorni');
    by('mese').textContent=first.toLocaleDateString('it-IT',{year:'numeric',month:'long',timeZone:'UTC'});
    by('prima').disabled=month<=now().day.slice(0,7);
    grid.replaceChildren();cells.clear();
    for(let d=new Date(first);d.getUTCMonth()===first.getUTCMonth();d.setUTCDate(d.getUTCDate()+1)){
      const key=iso(d),b=document.createElement('button');
      if(d.getUTCDate()===1)b.style.gridColumnStart=String((d.getUTCDay()+6)%7+1);
      b.type='button';b.append(String(d.getUTCDate()),document.createElement('small'));
      if(key===today)b.setAttribute('aria-current','date');
      b.onclick=()=>choose(key);cells.set(key,b);grid.append(b);
    }
    refresh();
  }
  function close(){
    ++seq;day=fields.giorno.value='';form.hidden=true;
    for(const b of cells.values())b.setAttribute('aria-pressed','false');
  }
  by('cambia').onclick=()=>{const b=cells.get(day);close();refresh();(b?.disabled?time:b).focus();by('mese').scrollIntoView({block:'center'})};
  for(const [id,delta] of [['prima',-1],['dopo',1]])by(id).onclick=()=>{
    const d=date(month+'-01');d.setUTCMonth(d.getUTCMonth()+delta);month=iso(d).slice(0,7);close();draw();
  };
  for(const input of [time,fields.orario])input.oninput=()=>{
    time.value=fields.orario.value=input.value;refresh(400);
  };
  fields.persone.oninput=show;fields.nome.oninput=()=>fields.nome.setCustomValidity('');
  form.onsubmit=async e=>{
    e.preventDefault();
    const d=day,m=minute(),name=fields.nome.value.trim().replace(/\s+/g,' '),p=Number(fields.persone.value);
    if(checking||!d||d!==fields.giorno.value||!cells.has(d)||reason(d,m)||!valid(m)||fields.orario.value!==time.value||!form.reportValidity())return show();
    if(!/^\S+ .+/.test(name)){fields.nome.setCustomValidity('Indica nome e cognome.');fields.nome.reportValidity();return}
    checking=true;show();
    await chiusure?.refresh();
    if(reason(d,m)){checking=false;paint(d,null);show();return;}
    const id=++seq;
    const s=await lookup(d,m);checking=false;
    if(id!==seq||day!==d||minute()!==m||reason(d,m)||!form.reportValidity()){
      show();refreshDay();return;
    }
    selected=s;slots.set(d,s);paint(d,s);show();
    if(send.disabled||Number(fields.persone.value)!==p||name!==fields.nome.value.trim().replace(/\s+/g,' '))return;
    if(!s&&!confirm('Disponibilità da verificare. Vuoi chiedere al ristorante senza prenotazione immediata?'))return;
    if(!by('domenica').hidden)alert('La domenica a cena apriamo solo su prenotazione anticipata. La richiesta resta in sospeso. Senza conferma il ristorante resterà chiuso per questo servizio.');
    if(now().minute>1080&&d===now().day)alert('Sono passate le 18. Attendi la conferma del ristorante prima di partire.');
    if(reason(d,m))return show();
    const note=fields.note.value.trim();
    const body='Vorrei prenotare, nuova prenotazione: solo un tavolo, senza preordine, per '+p+' persone il '+d+' alle '+time.value+', a nome di '+name+'.'+(note?'\nNote: '+note:'')+'\n\nAttendo un messaggio di conferma via WhatsApp dal ristorante (automatico o manuale). La prenotazione è valida solo dopo tale conferma.';
    const encoded=encodeURIComponent(body),web='https://wa.me/393272292006?text='+encoded;
    const url=/Android/i.test(navigator.userAgent)?'intent://send?phone=393272292006&text='+encoded+'#Intent;scheme=whatsapp;S.browser_fallback_url='+encodeURIComponent(web)+';end':web;
    if(window.__DEMO_OPEN_WHATSAPP)window.__DEMO_OPEN_WHATSAPP(url);else location.href=url;
  };
  function tick(all){
    if(document.hidden||checking)return;
    const n=now();
    if(today!==n.day){
      today=n.day;if(month<today.slice(0,7))month=today.slice(0,7);
      if(day<today)close();draw();return;
    }
    if(all)refresh();else if(day)refreshDay();
    if(cells.has(today))paint(today,slots.get(today));
  }
  document.addEventListener('visibilitychange',()=>tick(true));
  window.addEventListener('pageshow',e=>{if(e.persisted)tick(true)});
  setInterval(()=>tick(false),15000);
  setInterval(()=>{if(!day)tick(true);else if(!checking&&!document.hidden)refresh()},90000);
  document.addEventListener('cc:chiusure',()=>{if(day&&closed(day))close();refresh()});
  draw();
})();
