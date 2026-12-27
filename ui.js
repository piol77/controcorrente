const navToggle=document.querySelector('.nav-toggle');

navToggle?.addEventListener('click',function(event){
  const foreignMenu=document.querySelector('[data-foreign-menu-language]');
  if(foreignMenu){
    event.preventDefault();
    window.location.href='index.html?menu=1';
    return;
  }

  const open=this.getAttribute('aria-expanded')!=='true';
  this.setAttribute('aria-expanded',String(open));
  document.querySelector('#site-nav')?.classList.toggle('open',open);
});

if(new URLSearchParams(window.location.search).get('menu')==='1'){
  const siteNav=document.querySelector('#site-nav');
  if(navToggle&&siteNav){
    navToggle.setAttribute('aria-expanded','true');
    siteNav.classList.add('open');
  }
  try{
    const cleanUrl=new URL(window.location.href);
    cleanUrl.searchParams.delete('menu');
    window.history.replaceState(null,'',cleanUrl.pathname+cleanUrl.search+cleanUrl.hash);
  }catch(_error){}
}


// Etichette pubbliche: solo navigazione e intestazioni, nessuna regola d'ordine.
document.querySelectorAll('nav#site-nav a[href="pranzo.html"]').forEach(function(a){
  a.textContent='Offerta per pranzo';
});
document.querySelectorAll('nav#site-nav a[href^="cena.html"]').forEach(function(a){
  a.textContent='Offerta per cena';
});
if(/\/(?:pranzo|cena|antipasti|primi|secondi)\.html$/.test(window.location.pathname)){
  document.querySelectorAll('.page-head h1').forEach(function(h){
    if(h.textContent.trim()==='Menù pranzo') h.textContent='Offerta per pranzo';
    if(h.textContent.trim()==='Menù cena') h.textContent='Offerta per cena';
  });
}
// Data puramente informativa per cena/offerta del giorno: non usata dalla prenotazione.
(function(){
  const labels=document.querySelectorAll('time[data-display-date]');
  if(!labels.length) return;
  const formatter=new Intl.DateTimeFormat('it-IT',{
    timeZone:'Europe/Rome',weekday:'long',day:'numeric',month:'long',year:'numeric'
  });
  function refreshDisplayDate(){
    const now=new Date();
    const day=formatter.format(now);
    labels.forEach(function(el){el.textContent='Oggi: '+day;});
  }
  refreshDisplayDate();
  window.setInterval(refreshDisplayDate,60000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)refreshDisplayDate();});
})();

document.querySelectorAll('.page-head,.club-banner,.allergen-banner').forEach(function(section){if(section.querySelector(':scope > .nautical-head-spacer'))return;const spacer=document.createElement('div');spacer.className='nautical-head-spacer';spacer.setAttribute('aria-hidden','true');spacer.style.height='1.8em';spacer.style.pointerEvents='none';section.appendChild(spacer);});


// Navigazione condivisa: Chat e ultime cinque voci del menu.
(function(){
  var nav=document.querySelector('#site-nav');
  if(!nav)return;
  nav.querySelectorAll('a[href="bacheca.html"],a[href="bacheca-chat.html"]').forEach(function(a){a.remove()});
  var chat=nav.querySelector('a[href="chat-incontri.html"]');
  if(!chat){
    chat=document.createElement('a');
    chat.href='chat-incontri.html';
  }
  chat.textContent='Chat commensali';
  if(/\/(?:chat-incontri|chat-regole)\.html$/.test(window.location.pathname))chat.setAttribute('aria-current','page');
  nav.querySelectorAll('a[href="pranzo-natale.html"]').forEach(function(a){a.remove()});
  if (!nav.querySelector('a[href="capodanno.html"]')) {
    const link = document.createElement('a');
    link.href = 'capodanno.html';
    link.innerHTML = '<span aria-hidden="true">🥂</span> Capodanno';
    if (/\/capodanno\.html$/.test(window.location.pathname)) link.setAttribute('aria-current', 'page');
    nav.insertBefore(link, nav.querySelector('a[href="offerta.html"]') || nav.querySelector('.languages'));
  }
  var langs=nav.querySelector('.languages');
  [
    chat,
    nav.querySelector('a[href="club.html"]'),
    nav.querySelector('a[href="radio-premi.html"]')
  ].forEach(function(link){if(link)nav.insertBefore(link,langs)});

  const games=document.createElement('section');
  games.id='giochi-capodanno';
  games.setAttribute('aria-labelledby','giochi-capodanno-title');
  Object.assign(games.style,{
    flexBasis:'100%',gridColumn:'1 / -1',borderTop:'1px solid var(--line)',
    marginTop:'12px',paddingTop:'12px'
  });
  const title=document.createElement('h2');
  title.id='giochi-capodanno-title';
  title.textContent='Giochi di Capodanno';
  Object.assign(title.style,{fontSize:'1rem',margin:'0 0 6px',color:'var(--gold)'});
  games.appendChild(title);
  [
    ['milionario.html','Il Milionario per Capodanno'],
    ['impiccato.html','L’impiccato di Capodanno']
  ].forEach(function(entry){
    const link=nav.querySelector('a[href="'+entry[0]+'"]') || document.createElement('a');
    link.href=entry[0];
    link.textContent=entry[1];
    if(entry[0]==='milionario.html'){
      link.target='_blank';
      link.rel='noopener';
    }
    Object.assign(link.style,{display:'block',width:'fit-content',paddingBlock:'9px'});
    games.appendChild(link);
  });
  nav.appendChild(games);
  if(location.hash==='#giochi-capodanno'){
    requestAnimationFrame(function(){games.scrollIntoView({block:'nearest'})});
  }
})();

// Opt-in notifiche condiviso da tutte le sezioni, anche nel frame della radio.
(function(){
  if(document.querySelector('script[data-cc-notifications]'))return;
  const script=document.createElement('script');
  script.src=new URL('notifications.js?v=20261106-desktop-actions-v2',document.currentScript.src).href;
  script.setAttribute('data-cc-notifications','');
  document.head.appendChild(script);
})();

// Cena: manteniamo i vecchi collegamenti, compreso quello nella home.
(() => {
  for(const a of document.querySelectorAll('nav#site-nav a[href="avvento.html"]')) {
    a.textContent='Prenota tavolo cena';
    const dinner=a.closest('nav').querySelector('a[href^="cena.html"],a[href$="#foreign-dinner"]');
    if(dinner) dinner.after(a);
  }
  for(const a of document.querySelectorAll('.promo-news__card[href="avvento.html"]')){
    const h=a.querySelector('h2'), p=a.querySelector('p');
    if(h)h.textContent='Prenota tavolo cena';
    if(p)p.textContent='Controlla i posti disponibili e prenota solo il tavolo. Scegli i piatti al ristorante.';
    if(a.parentElement?.classList.contains('promo-news'))a.parentElement.setAttribute('aria-label','Prenotazioni e novità');
  }
})();

