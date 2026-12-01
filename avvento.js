(() => {
  const api=window.CCAvvento;
  const calendar=document.getElementById('avvento-days');
  const status=document.getElementById('avvento-status');
  const verifyBox=document.getElementById('avvento-whatsapp');
  const verifyStatus=document.getElementById('avvento-whatsapp-status');
  const whatsapp=verifyBox.querySelector('a');
  const pendingKey='cc-avvento-2026-pending';
  const dialog=document.getElementById('avvento-prize');
  const copy=dialog.querySelector('button[data-copy]');
  const date=new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Rome'});
  const deadline=new Intl.DateTimeFormat('it-IT',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Rome'});
  let state={};
  let records=[];
  let pending=readPending();
  let starting=false;
  let polling=false;
  let pollTimer;
  let loadedToken='';
  let loadingRecords;
  let jollyBusy=false;
  let jollyTimer;
  const jokes=[
    'Il cameriere filosofo dice: «Il dubbio passa. Il dolce, se arriva, resta poco.»',
    'La cuoca dice: «Due caffè. Uno per svegliarti, l’altro per ricordarti il primo.»',
    'Il cameriere filosofo dice: «Sul senso della vita ci ragiono. Sul calice, meno.»',
    'La cuoca dice: «Tre euro in meno. Le porzioni restano quelle.»',
    'Il cameriere filosofo dice: «Ho fatto i conti. Per una volta conviene a qualcuno.»',
    'La cuoca dice: «Cinque euro di sconto. La scarpetta resta a discrezione del cliente.»'
  ];

  function showPrize(row) {
    dialog.querySelector('h2').textContent=api.prizeName(row.prize);
    dialog.querySelector('[data-joke]').textContent=row.prize===0
      ? 'La cuoca dice: «Lo sconto è finto. Il collaudo lo facciamo sul serio.»'
      : jokes[row.prize-1];
    dialog.querySelector('code').textContent=row.code;
    dialog.querySelector('[data-deadline]').textContent='Prenota entro il '+deadline.format(new Date(row.deadline))+
      '. Ultima data utile per la cena: '+date.format(new Date(row.last_dinner+'T12:00:00Z'))+'.';
    const booking=dialog.querySelector('[data-book]');
    booking.hidden=copy.hidden=row.state!=='available';
    booking.href='cena.html';
    booking.onclick=()=>{
      try { sessionStorage.setItem('cc-avvento-2026-code',row.code); } catch {}
    };
    copy.onclick=async()=>{
      try { await navigator.clipboard.writeText(row.code); copy.textContent='Codice copiato'; }
      catch { copy.textContent='Seleziona il codice e copialo'; }
    };
    copy.textContent='Copia codice';
    const confetti=dialog.querySelector('.av-confetti');
    confetti.replaceChildren();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for(let i=0;i<18;i++) {
        const spark=document.createElement('i');
        const angle=i*Math.PI*2/18;
        spark.style.setProperty('--x',Math.round(Math.cos(angle)*(75+i%4*12))+'px');
        spark.style.setProperty('--y',Math.round(Math.sin(angle)*(65+i%5*11))+'px');
        spark.style.setProperty('--color',['#ffdc81','#78dbe5','#fa8c88'][i%3]);
        confetti.append(spark);
      }
    }
    if (!dialog.open) dialog.showModal();
  }

  function openDoor(button) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
    button.classList.remove('is-opening');
    void button.offsetWidth;
    button.classList.add('is-opening');
    return new Promise(resolve=>setTimeout(()=>{button.classList.remove('is-opening');resolve();},580));
  }

  async function playJolly(button) {
    if(jollyBusy) return;
    jollyBusy=true;
    button.disabled=true;
    try {
      const [result]=await Promise.all([api.request('jolly'),openDoor(button)]);
      if(!result.ok) {
        status.textContent=api.message(result.reason);
        if(result.reason==='jolly_closed') void refreshStatus();
        return;
      }
      api.jollyToken(result.record.code,result.token);
      showPrize(result.record);
      status.textContent='Codice Jolly emesso. È una prova senza sconto.';
    } finally {jollyBusy=false;button.disabled=false;}
  }

  function draw() {
    calendar.replaceChildren();
    for (let day=1;day<=25;day++) {
      const iso='2026-12-'+String(day).padStart(2,'0');
      const row=records.find(entry=>entry.issue_day===iso);
      const button=document.createElement('button');
      button.type='button';
      button.textContent=String(day);
      button.disabled=!row && !(state.active && state.day===iso);
      button.setAttribute('aria-label',day+' dicembre'+(row?', premio disponibile da consultare':button.disabled?', chiuso':', apri il cassettino'));
      button.classList.toggle('opened',Boolean(row));
      if (row) button.addEventListener('click',()=>showPrize(row));
      else if (!button.disabled) button.addEventListener('click',()=>{void openDoor(button);void start();});
      calendar.append(button);
    }
    if(state.jolly) {
      const button=document.createElement('button');
      button.type='button';
      button.className='av-jolly';
      button.textContent='★ Apri il cassetto Jolly di prova';
      button.addEventListener('click',()=>void playJolly(button));
      calendar.append(button);
    }
  }

  function readPending() {
    try {
      const row=JSON.parse(sessionStorage.getItem(pendingKey));
      return row && /^[a-f0-9]{48}$/.test(row.token) && Number.isFinite(row.expires) &&
        row.expires>Date.now() ? row : null;
    } catch { return null; }
  }

  function savePending(row) {
    pending=row;
    try {
      if (row) sessionStorage.setItem(pendingKey,JSON.stringify(row));
      else sessionStorage.removeItem(pendingKey);
    } catch {}
  }

  function showWhatsApp(scroll=false) {
    whatsapp.href='https://wa.me/393272292006?text='+encodeURIComponent('AVVENTO 2026 '+pending.token);
    verifyStatus.textContent='Apri WhatsApp, premi Invia sul messaggio già scritto e torna a questa scheda. Premio e codice appariranno automaticamente.';
    verifyBox.hidden=false;
    if (scroll) verifyBox.scrollIntoView({block:'nearest'});
  }

  function stopWaiting() {
    clearTimeout(pollTimer);
    savePending(null);
    verifyBox.hidden=true;
  }

  async function start() {
    if (starting) return;
    if (pending && pending.expires>Date.now()) {
      showWhatsApp(true);
      if (pending.sent) void pollPrize();
      return;
    }
    if (pending) stopWaiting();
    starting=true;
    status.textContent='Apertura del cassettino…';
    try {
      await loadRecords();
      const previous=records.find(entry=>entry.issue_day===state.day);
      if (previous) {showStatus();showPrize(previous);return;}
      const result=await api.request('start');
      if (!result.ok) {status.textContent=api.message(result.reason)+' Tocca di nuovo la casella per riprovare.';return;}
      savePending({token:result.token,expires:Date.now()+15*60*1000,sent:false});
      showWhatsApp(true);
      status.textContent='Verifica il tuo numero per ottenere il premio.';
    } finally { starting=false; }
  }

  async function pollPrize() {
    clearTimeout(pollTimer);
    if (!pending?.sent || document.hidden || polling) return;
    if (pending.expires<=Date.now()) {
      stopWaiting();
      status.textContent='La verifica è scaduta. Tocca di nuovo la casella di oggi.';
      return;
    }
    polling=true;
    const token=pending.token;
    try {
      const result=await api.request('mine',{token});
      if (pending?.token!==token) return;
      if (result.ok) {
        api.token(token);
        loadedToken=token;
        records=result.records;
        stopWaiting();
        showStatus();
        draw();
        const row=records.find(entry=>entry.issue_day===state.day) || records[0];
        if (row) showPrize(row);
        return;
      }
      verifyStatus.textContent=result.reason==='awaiting_whatsapp'
        ? 'Se hai inviato il messaggio, attendi qualche secondo qui. Premio e codice appariranno automaticamente.'
        : 'Il controllo non è riuscito. Riproviamo automaticamente.';
    } finally {
      polling=false;
      if (pending?.token===token && !document.hidden) {
        pollTimer=setTimeout(()=>void pollPrize(),2500);
      }
    }
  }

  function showStatus() {
    status.textContent=state.jolly?''
      : state.day<'2026-12-01'?'I cassettini si aprono dal 1° dicembre.'
      : state.day>'2026-12-25'?'Il calendario si è concluso il 25 dicembre.'
      : state.active?'Apri il cassettino di oggi.':'Il calendario è in pausa. Riprova più tardi.';
  }

  async function refreshStatus() {
    const result=await api.request('status');
    if (!result.ok) {status.textContent=api.message(result.reason);return;}
    state=result;
    showStatus();
    draw();
    clearTimeout(jollyTimer);
    if (state.jolly) {
      const until=Date.parse('2026-12-01T00:00:00+01:00')-Date.now();
      jollyTimer=setTimeout(()=>void refreshStatus(),Math.max(1000,Math.min(until+300,3600000)));
    }
    if (pending) {
      showWhatsApp();
      if (pending.sent) void pollPrize();
    }
    await loadRecords();
  }

  function loadRecords() {
    const token=api.token();
    if (!token || token===loadedToken) return;
    if (loadingRecords?.token===token) return loadingRecords.promise;
    const promise=api.request('mine',{token}).then(result=>{
      if (result.ok && api.token()===token) {
        loadedToken=token;
        records=result.records;
        draw();
      }
    }).finally(()=>{if (loadingRecords?.token===token) loadingRecords=undefined;});
    loadingRecords={token,promise};
    return promise;
  }

  whatsapp.addEventListener('click',event=>{
    if (!pending || pending.expires<=Date.now()) {
      event.preventDefault();
      stopWaiting();
      void start();
      return;
    }
    savePending({...pending,sent:true});
    verifyStatus.textContent='Premi Invia su WhatsApp e torna qui. Il premio apparirà automaticamente.';
    pollTimer=setTimeout(()=>void pollPrize(),2500);
  });
  dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
  function resume() {
    if (document.hidden) return;
    if (!state.day || state.day!==romeDay()) void refreshStatus();
    else if (pending?.sent) void pollPrize();
  }
  const romeCalendar=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'});
  function romeDay() { return romeCalendar.format(new Date()); }
  draw();
  void refreshStatus();
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('focus',resume);
  window.addEventListener('pageshow',event=>{if(event.persisted)resume();});
})();
