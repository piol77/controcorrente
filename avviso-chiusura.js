// Fonte unica delle chiusure straordinarie: chiusure-straordinarie.json.
(() => {
  'use strict';
  const dateOK = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d+'T12:00:00Z').toISOString().slice(0,10) === d;
  const romeDay = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const title = d => new Date(d+'T12:00:00Z').toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
  const meals = m => m.includes('pranzo') && m.includes('cena') ? 'a pranzo e a cena' : m.includes('pranzo') ? 'a pranzo' : 'a cena';
  let rows = [], ready = false, pending;
  function isClosed(day,service) {
    return rows.some(r=>r.giorno===day && (!service ? r.servizi.length===2 : r.servizi.includes(service)));
  }
  function message(day,service) {
    const row=rows.find(r=>r.giorno===day && (!service ? r.servizi.length===2 : r.servizi.includes(service)));
    return row ? title(day)+': chiusura straordinaria '+meals(row.servizi)+'.' : '';
  }
  function paint() {
    const main = document.querySelector('main');
    if (!main) return;
    const today=romeDay();
    const active=rows.filter(r=>r.avvisoDal<=today && today<=r.giorno);
    const visible=new Set(active.map(r=>'chiusura-'+r.giorno));
    main.querySelectorAll('[data-chiusura-straordinaria]').forEach(n=>{if(!visible.has(n.id))n.remove()});
    const head=main.querySelector('.page-head,.promo-hero');
    for(const r of active.slice().reverse()) {
      const id='chiusura-'+r.giorno;
      let notice=document.getElementById(id);
      if(!notice) {
        notice=document.createElement('section');
        notice.id=id; notice.className='offer'; notice.dataset.chiusuraStraordinaria='';
        notice.setAttribute('role','status'); notice.style.textAlign='center';
        const h=document.createElement('h2'),p=document.createElement('p');
        h.style.margin='0 0 8px'; p.style.margin='0'; notice.append(h,p);
        if(head)head.insertAdjacentElement('afterend',notice);else main.prepend(notice);
      }
      const label=title(r.giorno);
      notice.firstChild.textContent=label.charAt(0).toUpperCase()+label.slice(1)+' · Chiusura straordinaria';
      notice.lastChild.textContent='Il ristorante resterà chiuso '+meals(r.servizi)+'.';
    }
  }
  async function refresh() {
    if(pending)return pending;
    pending=(async()=>{
      const before=JSON.stringify(rows), wasReady=ready;
      try {
        const controller=new AbortController();
        const timeout=setTimeout(()=>controller.abort(),6000);
        let response;
        try { response=await fetch('chiusure-straordinarie.json?t='+Date.now(),{cache:'no-store',signal:controller.signal}); }
        finally { clearTimeout(timeout); }
        if(!response.ok)throw Error('chiusure');
        const doc=await response.json();
        if(doc.schema!==1||!Array.isArray(doc.chiusure)||!doc.chiusure.every(r=>r&&dateOK(r.giorno)&&dateOK(r.avvisoDal)&&r.avvisoDal<=r.giorno&&Array.isArray(r.servizi)&&r.servizi.length>0&&r.servizi.length<=2&&new Set(r.servizi).size===r.servizi.length&&r.servizi.every(s=>s==='pranzo'||s==='cena'))||new Set(doc.chiusure.map(r=>r.giorno)).size!==doc.chiusure.length)throw Error('schema');
        rows=doc.chiusure;ready=true;
      }catch(_){ready=false;}
      paint();
      if(wasReady!==ready||before!==JSON.stringify(rows))document.dispatchEvent(new Event('cc:chiusure'));
      return ready;
    })().finally(()=>{pending=null});
    return pending;
  }
  window.CCChiusure=Object.freeze({isClosed,message,refresh,get ready(){return ready}});
  // Forza la prima navigazione al nuovo calendario anche dai collegamenti senza versione.
  document.querySelectorAll('a[href="avvento.html"]').forEach(a=>{a.href='avvento.html?v=20261225-chiusure-v2'});
  refresh();
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  setInterval(()=>{if(!document.hidden)refresh()},90000);
})();
