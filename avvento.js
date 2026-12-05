(() => {
  const api=window.CCAvvento;
  const calendar=document.getElementById('avvento-days');
  const status=document.getElementById('avvento-status');
  const dialog=document.getElementById('avvento-prize');
  const copy=dialog.querySelector('button[data-copy]');
  const date=new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Rome'});
  const deadline=new Intl.DateTimeFormat('it-IT',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Rome'});
  let state={};
  let records=[];
  let opening=false;
  let loadPromise;
  let statusPromise;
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
      : (jokes[row.prize-1] || 'La cuoca dice: «Oggi il regalo lo offre la casa.»');
    const code=dialog.querySelector('code');
    code.textContent=row.code||'';
    code.parentElement.hidden=!row.code;
    dialog.querySelector('[data-deadline]').textContent=row.archive?'Omaggio scaduto. Non è più prenotabile.':'Prenota entro il '+deadline.format(new Date(row.deadline))+
      '. Ultima data utile per la cena: '+date.format(new Date(row.last_dinner+'T12:00:00Z'))+'.';
    const booking=dialog.querySelector('[data-book]');
    const available=Boolean(row.code) && row.state==='available' && new Date(row.deadline).getTime()>Date.now();
    booking.hidden=copy.hidden=dialog.querySelector('[data-use-code]').hidden=!available;
    booking.href='cena.html';
    booking.onclick=event=>{
      let keepAudio=false;
      try {
        sessionStorage.setItem('cc-avvento-2026-code',row.code);
        keepAudio=sessionStorage.getItem('cc-jazz-session-enabled-v2')==='on' ||
          sessionStorage.getItem('cc-walkie-enabled-session-v1')==='on';
      } catch {}
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      // Usa la navigazione di Chrome nella stessa scheda, salvo una sessione audio attiva.
      booking.target=keepAudio?'_self':'_top';
      dialog.close();
    };
    copy.onclick=async()=>{
      try { await navigator.clipboard.writeText(row.code); copy.textContent='Codice copiato'; }
      catch {
        const range=document.createRange();
        range.selectNodeContents(code);
        const selection=window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent='Codice selezionato';
      }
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
      const history=state.history?.find(entry=>entry.issue_day===iso);
      const archived=history?{...history,state:'expired',archive:true}:null;
      const button=document.createElement('button');
      button.type='button';
      button.textContent=String(day);
      button.disabled=!row && !archived && !(state.active && state.day===iso);
      button.setAttribute('aria-label',day+' dicembre'+(row||archived?', premio da consultare':button.disabled?', chiuso':', apri il cassettino'));
      button.classList.toggle('opened',Boolean(row||archived));
      if (row) button.addEventListener('click',()=>showPrize(row));
      else if (archived) button.addEventListener('click',()=>showPrize(archived));
      else if (!button.disabled) button.addEventListener('click',()=>void reveal(button,iso));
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

  function updateRecords(rows) {
    for (const row of rows) {
      records=records.filter(entry=>entry.issue_day!==row.issue_day);
      records.push(row);
    }
    draw();
  }

  async function reveal(button, day) {
    if (opening) return;
    opening=true;
    button.disabled=true;
    status.textContent='Apro il cassettino…';
    void openDoor(button);
    try {
      await loadPromise;
      const previous=records.find(entry=>entry.issue_day===day);
      if (previous) {showStatus();showPrize(previous);return;}
      const result=await api.request('reveal',{day,token:api.browserToken(true)});
      if (!result.ok) {
        if (result.reason==='day_changed') void refreshStatus();
        else status.textContent=api.message(result.reason)+' Tocca di nuovo la casella per riprovare.';
        return;
      }
      showStatus();
      showPrize(result.record);
      updateRecords([result.record]);
    } finally { opening=false;button.disabled=false; }
  }

  function showStatus() {
    status.textContent=state.jolly?''
      : state.day<'2026-12-01'?'I cassettini si aprono dal 1° dicembre.'
      : state.day>'2026-12-25'?'Il calendario si è concluso il 25 dicembre.'
      : state.active?'Apri il cassettino di oggi.':'Il calendario è in pausa. Riprova più tardi.';
  }

  function refreshStatus() {
    if (statusPromise) return statusPromise;
    statusPromise=(async()=>{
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
    })().finally(()=>{statusPromise=undefined;});
    return statusPromise;
  }

  function loadRecords() {
    const tokens=[...new Set([api.browserToken(),api.token()].filter(Boolean))];
    return Promise.all(tokens.map(token=>api.request('mine',{token}))).then(results=>{
      for (const result of results) if (result.ok) updateRecords(result.records);
    });
  }

  dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
  const romeCalendar=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'});
  function resume() {
    if (!document.hidden && state.day!==romeCalendar.format(new Date())) void refreshStatus();
  }
  draw();
  loadPromise=loadRecords();
  void refreshStatus();
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('focus',resume);
  window.addEventListener('pageshow',event=>{if(event.persisted)resume();});
})();
