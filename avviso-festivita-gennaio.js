// Avvisi informativi per le festività del 1–6 gennaio 2027, in Europe/Rome.
// Per annunciare un'apertura confermata da Paolo, aggiornare solo festivita-gennaio-2027.json.
// Non è una chiusura del calendario: non interferisce con ordini, disponibilità o conferme.
(() => {
  'use strict';
  if (window.CCFestivitaGennaio) return;
  window.CCFestivitaGennaio = true;
  const first = '2027-01-01', last = '2027-01-06';
  const inPeriod = d => typeof d === 'string' && /^2027-01-0[1-6]$/.test(d);
  const localDay = () => new Intl.DateTimeFormat('sv-SE', {
    timeZone:'Europe/Rome', year:'numeric', month:'2-digit', day:'2-digit'
  }).format(new Date());
  const scriptURL = document.currentScript.src;
  const lang = (document.documentElement.lang || 'it').toLowerCase().split('-')[0];
  let confirmed = new Set(['2027-01-06']), pending = false, timer;
  function paint() {
    const day = localDay();
    let box = document.getElementById('cc-avviso-festivita-gennaio');
    if (!inPeriod(day)) { if (box) box.remove(); return; }
    const l = lang === 'en' ? 'en-GB' : lang === 'zh' ? 'zh-CN' : 'it-IT';
    const date = new Intl.DateTimeFormat(l, {weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
    const copy = lang === 'en'
      ? ['During the holidays ('+date+'), we open for dinner only with advance reservations made by 12:00 noon.', 'Open tonight!']
      : lang === 'zh'
      ? ['节日期间（'+date+'），餐厅晚餐仅接受提前预订，请于当天中午12:00前预订。', '今晚营业！']
      : ['Durante le festività ('+date+'), il ristorante apre a cena esclusivamente su prenotazione anticipata, da effettuare entro le ore 12:00.', 'Stasera aperti'];
    if (!box) {
      box = document.createElement('section');
      box.id = 'cc-avviso-festivita-gennaio';
      box.setAttribute('role','status');
      Object.assign(box.style, {boxSizing:'border-box',maxWidth:'1000px',margin:'12px auto 16px',padding:'13px 18px',border:'1px solid #d5b672',borderRadius:'13px',background:'#102a40',color:'#f9edcf',textAlign:'center',lineHeight:'1.5',width:'min(94%, 1000px)'});
      const p = document.createElement('p'), status = document.createElement('p');
      Object.assign(p.style,{margin:'0',fontSize:'1.03rem',fontWeight:'600',color:'#f9edcf'});
      Object.assign(status.style,{margin:'8px 0 0',fontSize:'1.2rem',fontWeight:'800',color:'#a7e8ba'});
      box.append(p,status);
      const main = document.querySelector('main');
      // Lo stage del quiz viene sostituito dal gioco; l'avviso resta indipendente.
      if (main && main.id === 'stage') main.before(box);
      else if (main) main.prepend(box);
      else document.body.prepend(box);
    }
    if (box.firstChild.textContent !== copy[0]) box.firstChild.textContent = copy[0];
    const isOpen = confirmed.has(day);
    box.lastChild.hidden = !isOpen;
    const label = isOpen ? copy[1] : '';
    if (box.lastChild.textContent !== label) box.lastChild.textContent = label;
  }
  async function refresh() {
    paint();
    if (!inPeriod(localDay()) || document.hidden || pending) return;
    pending = true;
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),6000);
    try {
      const url = new URL('festivita-gennaio-2027.json',scriptURL);
      url.searchParams.set('t',String(Date.now()));
      const response = await fetch(url,{cache:'no-store',signal:controller.signal});
      if (!response.ok) return;
      const data = await response.json();
      if (data.schema === 1 && Array.isArray(data.apertureConfermate) && data.apertureConfermate.every(inPeriod)) {
        confirmed = new Set(data.apertureConfermate);
        paint();
      }
    } catch (_) { /* conserva l'ultima configurazione valida */ }
    finally { clearTimeout(timeout); pending = false; }
  }
  function tick() {
    clearTimeout(timer);
    refresh();
    // Controllo anche a mezzanotte su una pagina lasciata aperta; cessare dopo il 6.
    if (localDay() <= last) timer = setTimeout(tick,60000-(Date.now()%60000)+100);
  }
  window.addEventListener('pageshow',tick);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
  tick();
})();
