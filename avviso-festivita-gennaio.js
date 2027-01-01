// Avvisi informativi per le festività del 1–6 gennaio 2027, in Europe/Rome.
// Visibili in anticipo dal 31 dicembre. Per annunciare altre aperture,
// aggiornare solo festivita-gennaio-2027.json con le date confermate da Paolo.
// Non è una chiusura del calendario e non modifica ordini o disponibilità.
(() => {
  'use strict';
  if (window.CCFestivitaGennaio) return;
  window.CCFestivitaGennaio = true;
  const start = '2026-12-31', first = '2027-01-01', last = '2027-01-06';
  const inPeriod = d => typeof d === 'string' && /^2027-01-0[1-6]$/.test(d);
  const showing = d => d >= start && d <= last;
  const localDay = () => new Intl.DateTimeFormat('sv-SE', {
    timeZone:'Europe/Rome', year:'numeric', month:'2-digit', day:'2-digit'
  }).format(new Date());
  const scriptURL = document.currentScript.src;
  const lang = (document.documentElement.lang || 'it').toLowerCase().split('-')[0];
  const locale = lang === 'en' ? 'en-GB' : lang === 'zh' ? 'zh-CN' : 'it-IT';
  const dateLabel = day => new Intl.DateTimeFormat(locale, {weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
  const capital = s => s.charAt(0).toUpperCase()+s.slice(1);
  const copy = lang === 'en' ? {
    title:'Holiday opening hours · 1–6 January',
    intro:'From 1 to 6 January, we will open only in the evening, exclusively by advance reservation (by 12:00 noon on the same day).',
    today:'Today: ', open:'Open tonight', planned:'Planned opening', evening:'Evening', schedule:'Planned evening openings'
  } : lang === 'zh' ? {
    title:'节日营业时间 · 1月1日至6日',
    intro:'1月1日至6日，我们仅在晚间营业，且仅接受提前预约（须在当天中午12:00前预订）。',
    today:'今天：', open:'今晚营业', planned:'计划营业', evening:'晚间', schedule:'晚间营业安排'
  } : {
    title:'Orari delle festività · 1–6 gennaio',
    intro:'Dal 1° al 6 gennaio apriremo solo la sera, esclusivamente su prenotazione anticipata (entro le ore 12:00 del giorno stesso).',
    today:'Oggi: ', open:'Stasera aperti', planned:'Apertura prevista', evening:'Sera', schedule:'Aperture serali previste'
  };
  const openingTimes = {'2027-01-02':'19:30', '2027-01-06':'20:00'};
  let confirmed = new Set(['2027-01-06']), pending = false, timer;
  function paint() {
    const day = localDay();
    let box = document.getElementById('cc-avviso-festivita-gennaio');
    if (!showing(day)) { if (box) box.remove(); return; }
    if (!box) {
      box = document.createElement('section');
      box.id = 'cc-avviso-festivita-gennaio';
      box.setAttribute('role','status');
      Object.assign(box.style, {boxSizing:'border-box',maxWidth:'1000px',margin:'12px auto 16px',padding:'13px 18px',border:'1px solid #d5b672',borderRadius:'13px',background:'#102a40',color:'#f9edcf',textAlign:'center',lineHeight:'1.5',width:'min(94%, 1000px)'});
      const heading = document.createElement('h2'), intro = document.createElement('p'), status = document.createElement('p'), grid = document.createElement('div');
      heading.textContent = copy.title; intro.textContent = copy.intro;
      Object.assign(heading.style,{margin:'0 0 6px',fontSize:'1.12rem',fontWeight:'800',color:'#f9edcf'});
      Object.assign(intro.style,{margin:'0',fontSize:'1.03rem',fontWeight:'600',color:'#f9edcf'});
      Object.assign(status.style,{margin:'8px 0 0',fontSize:'1.05rem',fontWeight:'700',color:'#f9edcf'});
      grid.setAttribute('aria-label',copy.schedule);
      Object.assign(grid.style,{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%, 210px),1fr))',gap:'6px',maxWidth:'520px',margin:'10px auto 0',fontSize:'.86rem'});
      box.append(heading,intro,status,grid);
      const main = document.querySelector('main');
      // Sui contatti l'avviso fa parte degli orari; negli altri punti resta in alto.
      const hours = document.querySelector('.opening-hours');
      if (hours) hours.before(box);
      else if (main && main.id === 'stage') main.before(box);
      else if (main) main.prepend(box);
      else document.body.prepend(box);
    }
    const status = box.children[2], grid = box.children[3];
    status.hidden = !inPeriod(day);
    const isOpen = confirmed.has(day);
    const todayLabel = inPeriod(day) ? copy.today+dateLabel(day)+(isOpen ? ' · '+copy.open+(openingTimes[day]?' · '+openingTimes[day]:''):'') : '';
    if (status.textContent !== todayLabel) status.textContent = todayLabel;
    status.style.color = isOpen ? '#a7e8ba' : '#f9edcf';
    // Elimina dalla griglia le date già trascorse senza cancellare la configurazione.
    const upcoming = [...confirmed].filter(d=>d>=day).sort();
    const key = day+'|'+upcoming.join(',');
    if (grid.dataset.scheduleKey !== key) {
      grid.replaceChildren();
      grid.dataset.scheduleKey = key;
      for (const d of upcoming) {
        const cell = document.createElement('div');
        Object.assign(cell.style,{padding:'6px 9px',border:'1px solid #537d76',borderRadius:'8px',background:'#17394a',color:'#c6efd4'});
        const date = document.createElement('strong'), detail = document.createElement('span');
        date.textContent = capital(dateLabel(d)); date.style.display = 'block';
        detail.textContent = (d===day?copy.open:copy.planned)+' · '+copy.evening+(openingTimes[d]?' · '+(lang==='it'?'ore ':'')+openingTimes[d]:'');
        cell.append(date,detail); grid.append(cell);
      }
    }
    grid.style.display = upcoming.length ? 'grid' : 'none';
  }
  async function refresh() {
    paint();
    if (!showing(localDay()) || document.hidden || pending) return;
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
    // Controllo a mezzanotte anche su pagine lasciate aperte; cessare dopo il 6.
    if (localDay() <= last) timer = setTimeout(tick,60000-(Date.now()%60000)+100);
  }
  window.addEventListener('pageshow',tick);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
  tick();
})();
