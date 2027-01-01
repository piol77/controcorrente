(function () {
  'use strict';
  const KEY = 'controcorrente-preordine-v1';
  const PHONE = '393272292006';
  const catalog = {"antipasti":[["Bruschette con salmone affumicato e formaggio spalmabile (2 pezzi)",10],["Carciofi fritti",13],["Peperoni alla monferrina",8],["Cozze alla marinara (poco pomodoro)",10],["Carne cruda con limone e grana (160 g)",10]],"primi":[["Spaghetti ai frutti di mare",15],["Tagliatelle con carciofi e orata",14],["Linguine con burrata, mandorle e gamberetti*",13],["Linguine al nero di seppia",13],["Trofie con crema di zucca, Taleggio e funghi",12]],"secondi":[["Frittura mista di alici, calamari e gamberetti*",20],["Insalatona con finocchi, arance, avocado e bocconcini di salmone fresco",12],["Filetti di branzino in crosta di mandorle con broccoli saltati",14],["Trancio di salmone all’arancia e pepe rosa",14],["Orata alla griglia con patate al forno",14],["Salmone in crosta di sesamo con verza viola cruda all’aceto balsamico",14],["Filetti di maiale con Taleggio e funghi, con patate al forno",14],["Branzino alla griglia con patate al forno",15],["Galletto ripieno di frutta, salsiccia e castagne con patate al forno",14]]};
  const euro = n => new Intl.NumberFormat('it-IT', {style:'currency', currency:'EUR'}).format(n);
  catalog['menu-fissi'] = [["Grigliata di pesce (alla coppia)", 50], ["Frittura mista di pesce (alla coppia)", 40], ["Spaghettata ai frutti di mare (alla coppia)", 30], ["Aperitivo singolo — Spritz e 5 assaggi di antipasti", 12]];
  // Solo bottiglie Cantine Delite, ai prezzi esposti nella relativa carta.
  catalog['vini-delite'] = [
    ['Generoso · Cantine Delite (bottiglia)',20],
    ['Nonna Seppa · Cantine Delite (bottiglia)',25],
    ['Pentamerone · Cantine Delite (bottiglia)',30],
    ['Emmente · Cantine Delite (bottiglia)',22],
    ['Seicentododici · Cantine Delite (bottiglia)',20]
  ];
  catalog.natale = [['Menù Natale adulti', 40, 3], ['Menù Natale bimbi e ragazzi', 20, 3]];
  const REGULAR_DINNER_CLOSED_DAYS = new Set(['2026-12-24', '2026-12-25', '2026-12-31']);
  const REGULAR_DINNER_CLOSED_MESSAGE = 'La cena ordinaria non è prenotabile il 24, il 25 e il 31 dicembre. Per queste date consulta gli eventuali menù speciali.';
  const regularDinnerClosed = (day, time) => REGULAR_DINNER_CLOSED_DAYS.has(day) && /^\d{2}:\d{2}$/.test(time) && time >= '19:00' && time <= '22:30';
  const LUNCH_FULL_MESSAGE = 'Pranzo del 18 dicembre: sala al completo. Non accettiamo nuove prenotazioni per questo servizio.';
  const lunchFullDec18 = (day, time) => day === '2026-12-18' && /^\d{2}:\d{2}$/.test(time) && time >= '12:00' && time <= '14:30';
  const extraordinaryClosure = (day, time) => {
    if (!day) return '';
    const service = /^\d{2}:\d{2}$/.test(time) ? (time >= '19:00' && time <= '22:30' ? 'cena' : time >= '12:00' && time <= '14:30' ? 'pranzo' : undefined) : undefined;
    return window.CCChiusure?.message(day, service) || (!window.CCChiusure?.ready ? 'Impossibile verificare le chiusure. Attendi o ricarica la pagina.' : '');
  };
  const regularClosureMessage = (day, time) => extraordinaryClosure(day, time) || (lunchFullDec18(day, time) ? LUNCH_FULL_MESSAGE : (regularDinnerClosed(day, time) ? REGULAR_DINNER_CLOSED_MESSAGE : ''));
  const NATALE_DAY = '2026-12-25';
  const NATALE_SOLD_OUT = true;
  const NATALE_CLOSED_MESSAGE = 'Pranzo di Natale: sala al completo. Non accettiamo nuove prenotazioni per il pranzo del 25 dicembre.';
  const NATALE_DEADLINE = '2026-12-20';
  const NATALE_DEPOSIT_RATE = 0.20;
  const nataleDeposit = total => euro(Math.round(total * NATALE_DEPOSIT_RATE));
  const NATALE_MAX_PEOPLE = 25;
  const minimumQuantity = () => 1;
  const read = () => { try {
    const cart = JSON.parse(localStorage.getItem(KEY)) || {};
    return Object.fromEntries(Object.entries(cart).filter(([key, item]) =>
      !key.startsWith('bibite-vini:') && item && Number.isInteger(item.qty) && item.qty > 0 && Number.isFinite(item.price)).flatMap(([key,item])=>{ const [section,index]=key.split(':');
        let keyNow=key, indexNow=index;
        if(['antipasti','primi','secondi'].includes(section)){
          const matched=catalog[section].findIndex(dish=>dish[0]===item.name);
          if(matched<0) return [];
          keyNow=section+':'+matched; indexNow=String(matched);
        }
        if(section==='secondi' && item.name==='Filetti di maiale con fichi su crema di zucca') return [];
        const current=catalog[section]?.[Number(indexNow)];
        if((section==='vini-delite' || section==='natale') && !current)return [];
        return [[keyNow,current ? {...item,qty:Math.max(minimumQuantity(section,indexNow),item.qty),name:current[0],price:current[1]} : item]];
      }));
  } catch (_) { return {}; } };
  const save = cart => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (_) { /* Browser storage may be disabled. */ } };
  const id = (section, index) => section + ':' + index;
  function row(section, index) {
    if (catalog[section]) return catalog[section][index];
  }
  const service = section => ['pranzo', 'natale'].includes(section) ? section : 'cena';
  let lunchDate = '';
  function readLunchDate(doc) {
    lunchDate = doc.querySelector('.lunch-date time')?.getAttribute('datetime') || '';
  }
  function todayInRome() {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date());
    const part = type => parts.find(p => p.type === type).value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  }
  function nowInRomeMinute() {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date());
    const part = type => parts.find(p => p.type === type).value;
    return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`;
  }
  function currentRomeMinutes() {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date());
    const part = type => parts.find(p => p.type === type).value;
    return Number(part('hour')) * 60 + Number(part('minute'));
  }
  function isHoliday(day) {
    const date = new Date(day + 'T12:00:00Z');
    // Saturday lunch follows the same festive service rules as Sunday.
    if ([0, 6].includes(date.getUTCDay())) return true;
    // Italian public holidays and San Giovanni, patron of Torino (24 June).
    if (['01-01','01-06','04-25','05-01','06-02','06-24','08-15','10-04','11-01','12-08','12-25','12-26'].includes(day.slice(5))) return true;
    // Gregorian Easter: also allow Easter Monday at lunch.
    const y = date.getUTCFullYear(), a = y % 19, b = Math.floor(y / 100), c = y % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    const monday = new Date(Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 2));
    return day === monday.toISOString().slice(0, 10);
  }
  function checkLunchDate(requestedDay) {
    if (lunchDate && lunchDate === requestedDay) return true;
    const cart = read();
    Object.keys(cart).filter(key => key.startsWith('pranzo:')).forEach(key => delete cart[key]);
    save(cart);
    window.dispatchEvent(new Event('order-date-invalid'));
    const date = /^\d{4}-\d{2}-\d{2}$/.test(lunchDate) ? lunchDate.split('-').reverse().join('/') : '';
    window.alert(date
      ? 'Il menù pranzo del ' + date + ' non è valido per il giorno scelto (' + requestedDay.split('-').reverse().join('/') + '). Non è possibile ordinare questi piatti. La selezione pranzo è stata azzerata.'
      : 'La data del menù pranzo non è disponibile. Non è possibile ordinare questi piatti. La selezione pranzo è stata azzerata.');
    return false;
  }
  const priceNumber = text => Number((text.match(/\d+(?:[.,]\d+)?/) || [NaN])[0].toString().replace(',', '.'));
  function whatsappCourse(key, item) {
    const section = key.split(':')[0];
    const courses = {antipasti: 0, primi: 1, secondi: 2};
    if (Object.prototype.hasOwnProperty.call(courses, section)) return courses[section];
    if (section === 'menu-fissi' || /^Menù completo:/i.test(item.name)) return 3;
    if (section === 'vini-delite') return 4;
    const current = catalog[section]?.find(dish => dish[0] === item.name);
    if (Number.isInteger(current?.[2])) return current[2];
    return dishCourse(item.name);
  }
  function dishCourse(name, explicit = '') {
    if (/^antipast/i.test(explicit)) return 0;
    if (/^prim/i.test(explicit)) return 1;
    if (/^second/i.test(explicit)) return 2;
    if (/^(?:bruschett|gamberetti.*salsa rosa|funghi.*fritti|carne cruda|tartar|ravioli orientali|cozze.*marinara)/i.test(name)) return 0;
    if (/^(?:spaghetti|linguine|bucatini|tagliatelle|fusilli|farfalle|orecchiette|conchigliette|gnocch|risotto|riso (?:saltato|all)|udon|penne|rigatoni|pasta|ravioli|parmigiana)/i.test(name)) return 1;
    return 2;
  }
  function dailyCatalog(doc, section) {
    if (section === 'pranzo') return Array.from(doc.querySelectorAll('.lunch-dish')).map(dish =>
      [dish.querySelector('h3')?.textContent.trim(), priceNumber(dish.querySelector('strong')?.textContent || ''),
        dishCourse(dish.querySelector('h3')?.textContent.trim() || '', dish.dataset.orderCourse || dish.closest('.lunch-course')?.querySelector('h2')?.textContent || '')]);
    const individual = Array.from(doc.querySelectorAll('.daily-menu:not(.daily-fixed-menu) .daily-dish')).map(dish => [
      dish.querySelector('h2')?.textContent.trim(),
      priceNumber(dish.querySelector('.daily-dish-price')?.textContent || ''),
      dishCourse(dish.querySelector('h2')?.textContent.trim() || '', dish.dataset.orderCourse || '')
    ]).filter(([name, price]) => name && Number.isFinite(price));
    const fixed = Array.from(doc.querySelectorAll('.daily-fixed-menu')).map(menu => {
      const dishes = Array.from(menu.querySelectorAll('.daily-dish h2')).map(el => el.textContent.trim());
      const price = priceNumber(menu.querySelector('.daily-price strong')?.textContent || '');
      return ['Menù completo: ' + dishes.join('; '), price];
    }).filter(([name, price]) => name && Number.isFinite(price));
    return individual.concat(fixed);
  }
  function dailyKey(section, item) { return section + ':' + encodeURIComponent(item[0]); }
  function reconcileDaily(section) {
    const cart = read();
    for (const key of Object.keys(cart)) {
      if (!key.startsWith(section + ':')) continue;
      const item = catalog[section].find(item => dailyKey(section, item) === key);
      if (item) { cart[key].name = item[0]; cart[key].price = item[1]; }
      else delete cart[key];
    }
    save(cart);
  }
  function controls(section, index) {
    const item = row(section, index);
    if (!item) return null;
    const key = ['pranzo', 'offerta'].includes(section) ? dailyKey(section, item) : id(section, index);
    const wrap = document.createElement('div');
    wrap.className = 'order-controls';
    wrap.setAttribute('aria-label', 'Quantità: ' + item[0]);
    const minus = document.createElement('button'), count = document.createElement('output'), plus = document.createElement('button');
    minus.type = plus.type = 'button';
    minus.textContent = '−'; plus.textContent = '+';
    const unit = section === 'vini-delite' ? 'una bottiglia di ' : section === 'menu-fissi' ? (index < 3 ? 'un menù alla coppia: ' : 'un aperitivo singolo: ') : 'una porzione di ';
    minus.setAttribute('aria-label', 'Togli ' + unit + item[0]);
    plus.setAttribute('aria-label', 'Aggiungi ' + unit + item[0]);
    count.setAttribute('aria-label', 'Quantità');
    function refresh() { count.textContent = read()[key]?.qty || 0; updateBadge(); }
    for (const [button, delta] of [[minus, -1], [plus, 1]]) button.addEventListener('click', () => {
      // Temporary lunch-only sold-out notice: 15 October 2026, before 15:00 in Rome.
      const now = nowInRomeMinute();
      if (section === 'pranzo' && now >= '2026-10-15T00:00' && now < '2026-10-15T15:00') {
        window.alert('Posti esauriti');
        return;
      }
      const cart = read(), current = cart[key]?.qty || 0, minimum = minimumQuantity(section, index);
      const next = delta > 0 ? Math.min(99, current ? current + 1 : minimum) : (current <= minimum ? 0 : current - 1);
      if (delta > 0 && Object.keys(cart).some(k => service(k.split(':')[0]) !== service(section))) {
        const includesNatale = section === 'natale' || Object.keys(cart).some(k => k.startsWith('natale:'));
        window.alert(includesNatale
          ? 'Il Pranzo di Natale richiede un preordine separato. Completa o azzera la selezione già iniziata.'
          : 'Pranzo e cena richiedono ordini separati. Completa la richiesta già iniziata prima di aggiungere questi piatti.');
        return;
      }
      if (section === 'natale' && delta > 0 &&
          Object.values(cart).reduce((sum, orderItem) => sum + orderItem.qty, 0) >= NATALE_MAX_PEOPLE) {
        window.alert('Per gruppi oltre ' + NATALE_MAX_PEOPLE + ' persone, chiedi al Ristorante.');
        return;
      }
      if (next) cart[key] = {qty:next, name:item[0], price:item[1]}; else delete cart[key];
      save(cart); refresh();
      if (section === 'natale') renderNataleSelection();
    });
    wrap.append(minus, count, plus); refresh();
    window.addEventListener('pageshow', refresh);
    window.addEventListener('order-date-invalid', refresh);
    return wrap;
  }
  function updateBadge() {
    const badge = document.querySelector('[data-order-count]');
    if (badge) badge.textContent = Object.values(read()).reduce((sum, item) => sum + Number(item.qty || 0), 0);
  }
  function bar() {
    const a = document.createElement('a');
    a.href = 'ordine.html'; a.className = 'order-bar';
    a.innerHTML = 'Riepilogo preordine · <span data-order-count>0</span>';
    document.body.append(a); updateBadge();
  }
  function setupMenu(section) {
    document.querySelectorAll('[data-order-section="'+section+'"]').forEach((dish,index)=>dish.append(controls(section,index)));
  }
  function renderNataleSelection() {
    const cart = read();
    const [adults, kids] = catalog.natale.map((_, index) => cart[id('natale', index)]?.qty || 0);
    const sum = adults * catalog.natale[0][1] + kids * catalog.natale[1][1];
    document.querySelector('[data-natale-total]').textContent =
      adults + ' ' + (adults === 1 ? 'adulto' : 'adulti') + ' · ' + kids + ' ' +
      (kids === 1 ? 'bimbo o ragazzo' : 'bimbi e ragazzi') + ' · Totale ' + euro(sum);
    document.querySelector('[data-natale-summary]').hidden = adults + kids === 0;
  }
  function setupNatale() {
    if (NATALE_SOLD_OUT) return;
    setupMenu('natale');
    bar();
    renderNataleSelection();
    window.addEventListener('pageshow', renderNataleSelection);
  }
  function setupWineDelite() {
    // Solo Cantine Delite: i vini del Trentino e le bibite non sono prenotabili.
    const cards=Array.from(document.querySelectorAll('[data-wine-group="irpinia"] .wine-card'));
    cards.slice(0,catalog['vini-delite'].length).forEach((dish,index)=>{
      const name=dish.querySelector('h3')?.textContent.trim();
      const price=priceNumber(dish.querySelector('.dish-price')?.textContent || '');
      const expected=catalog['vini-delite'][index];
      if(!expected || !expected[0].startsWith(name+' ·') || price!==expected[1])return;
      dish.append(controls('vini-delite',index));
    });
    if(cards.length)bar();
  }
  function setupDaily(section) {
    catalog[section] = dailyCatalog(document, section);
    reconcileDaily(section);
    if (section === 'pranzo') {
      readLunchDate(document);
      document.querySelectorAll('.lunch-dish').forEach((dish, index) => {
        const item = catalog[section][index];
        if (item[0] && Number.isFinite(item[1])) dish.append(controls(section, index));
      });
    } else if (catalog[section].length) {
      const individual = document.querySelectorAll('.daily-menu:not(.daily-fixed-menu) .daily-dish');
      individual.forEach((dish, index) => dish.append(controls(section, index)));
      document.querySelectorAll('.daily-fixed-menu').forEach((menu, index) => {
        menu.querySelector('.fixed-bottom').append(controls(section, individual.length + index));
      });
    }
    if (catalog[section].length) bar();
  }
  function confirmFixedMenuWithoutDiscount(names) {
    return new Promise(resolve => {
      const dialog = document.createElement('dialog');
      dialog.className = 'promo-choice-dialog';
      dialog.setAttribute('aria-labelledby', 'promo-choice-title');
      const heading = document.createElement('h2');
      heading.id = 'promo-choice-title'; heading.textContent = 'Codice Radio Premi e menù promozionali';
      const message = document.createElement('p');
      message.textContent = names.join(', ') + ': questi menù hanno già un prezzo promozionale e non sono cumulabili con lo sconto Radio Premi di 5 €. Vuoi prenotare gli stessi piatti senza usare il codice?';
      const actions = document.createElement('div'); actions.className = 'promo-choice-actions';
      const yes = document.createElement('button'), no = document.createElement('button');
      yes.type = no.type = 'button'; yes.className = no.className = 'button';
      yes.textContent = 'Sì, senza sconto'; no.textContent = 'No, torno al menù';
      yes.addEventListener('click', () => dialog.close('yes'));
      no.addEventListener('click', () => dialog.close('no'));
      dialog.addEventListener('close', () => { const accepted = dialog.returnValue === 'yes'; dialog.remove(); resolve(accepted); }, {once:true});
      actions.append(yes, no); dialog.append(heading, message, actions);
      document.body.append(dialog); dialog.showModal(); no.focus();
    });
  }
  const fixedMenusInCart = cart => Object.entries(cart)
    .filter(([key,item]) => key.startsWith('menu-fissi:') || /^Menù completo:/i.test(item?.name || ''))
    .map(([,item]) => item.name);
  const promoFromNotes = notes => String(notes || '').match(/(?:^|[^0-9])(?:codice(?:\s+radio)?|sconto(?:\s+radio)?|radio|premio)\s*[:#-]?\s*([0-9]{5})(?![A-Za-z0-9])/i)
    || String(notes || '').match(/(?:^|[\s,;])([0-9]{5})(?=$|[\s,;.!?])/);
  function setupRoomAvailability(form, isNatale) {
    const status = form.querySelector('[data-room-availability]');
    if (!status) return;
    const date = form.elements.namedItem('giorno');
    const time = form.elements.namedItem('orario');
    const people = form.elements.namedItem('persone');
    const endpoint = 'https://nchtaewykddmnjolcebs.supabase.co/functions/v1/controcorrente-sala';
    let last = '', result = null, active = null;
    function render() {
      const closure = !isNatale() ? extraordinaryClosure(date.value, time.value) : '';
      if (closure) { status.textContent = closure; return; }
      if (!result) {
        status.textContent = isNatale()
          ? 'Disponibilità da verificare con il Ristorante.'
          : 'Disponibilità da verificare. Puoi inviare la richiesta e attendere la conferma.';
        return;
      }
      if (result.available === 0) {
        status.textContent = 'Nessun posto disponibile nella fascia scelta. Puoi scegliere un altro orario o chiedere una verifica.';
      } else if (Number.isInteger(result.manual_reserved)&&result.manual_reserved>0) {
        status.textContent = 'Posti disponibili indicativi nella fascia: ' + result.available + '. Disposizione del gruppo da verificare con il ristorante. Attendi la conferma.';
      } else if (Number(people.value) > result.largest) {
        status.textContent = 'Posti disponibili nella fascia: ' + result.available +
          '. Nessun tavolo adatto a questo gruppo. Puoi scegliere un altro orario o chiedere una verifica.';
      } else {
        status.textContent = 'Posti disponibili nella fascia: ' + result.available +
          ' · gruppo singolo fino a ' + result.largest + ' persone. Attendi la conferma del ristorante.';
      }
    }
    async function refresh() {
      const [hours, minutes] = time.value.split(':').map(Number);
      const minute = hours * 60 + minutes;
      const inService = (minute >= 720 && minute <= 870) || (minute >= 1140 && minute <= 1350);
      const key = date.value && date.value >= todayInRome() && inService &&
        (!isNatale() || (date.value === NATALE_DAY && minute >= 720 && minute <= 870))
        ? date.value + '|' + minute : '';
      if (!key || key !== last) {
        active?.abort();
        active = null;
        result = null;
        status.textContent = '';
        last = key;
      }
      status.hidden = !key;
      if (!key || active || document.hidden) return;
      if (!result && !status.textContent) status.textContent = 'Controllo disponibilità…';
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      active = controller;
      try {
        const url = new URL(endpoint);
        url.search = new URLSearchParams({date:date.value,minute:String(minute)}).toString();
        const response = await fetch(url,{cache:'no-store',signal:controller.signal});
        const data = response.ok ? await response.json() : null;
        if (active !== controller) return;
        result = data && Number.isInteger(data.available) && Number.isInteger(data.largest) &&
          data.available >= 0 && data.largest >= 0 && data.largest <= data.available ? data : null;
      } catch (_) {
        if (active !== controller) return;
        result = null;
      } finally {
        clearTimeout(timeout);
        if (active === controller) {
          active = null;
          render();
        }
      }
    }
    for (const field of [date,time]) field.addEventListener('change',refresh);
    people.addEventListener('input',() => { if (!status.hidden && result) render(); });
    form.addEventListener('reset',() => setTimeout(refresh));
    document.addEventListener('visibilitychange',refresh);
    document.addEventListener('cc:chiusure',refresh);
    window.addEventListener('pageshow',refresh);
    setInterval(refresh,10000);
    refresh();
  }
  async function setupSummary() {
    const list = document.querySelector('[data-order-list]'), total = document.querySelector('[data-order-total]');
    if (!list || !total) return;
    const form = document.querySelector('[data-order-form]');
    // Collect all missing fields before asking the browser to validate values.
    form.noValidate = true;
    const submit = form.querySelector('[type="submit"]');
    const dayInput = form.querySelector('[name="giorno"]');
    dayInput.min = todayInRome();
    const noteField = form.elements.namedItem('note');
    const peopleField = form.elements.namedItem('persone');
    const regularPeopleMax = peopleField.max;
    const depositLabel = form.querySelector('[data-natale-deposit]');
    const depositField = depositLabel.querySelector('input');
    const rememberForm = () => { try { sessionStorage.setItem('cc-promo-form-return', JSON.stringify(Object.fromEntries(new FormData(form).entries()))); } catch (_) {} };
    let promoTimer;
    noteField.addEventListener('input', () => {
      clearTimeout(promoTimer);
      if (isNatale()) return;
      promoTimer = setTimeout(async () => {
        const code = promoFromNotes(noteField.value), names = fixedMenusInCart(read());
        if (!code || !names.length) return;
        if (!await confirmFixedMenuWithoutDiscount([...new Set(names)])) {
          rememberForm(); window.location.href = 'cena.html#menu-fissi'; return;
        }
        noteField.value = noteField.value.replace(code[0], '').replace(/[;,\s]+$/, '').trim();
      }, 650);
    });
    try {
      const saved = JSON.parse(sessionStorage.getItem('cc-promo-form-return') || 'null');
      if (saved && typeof saved === 'object') for (const name of ['nome','giorno','persone','orario','note']) {
        const field = form.elements.namedItem(name);
        if (field && typeof saved[name] === 'string') field.value = saved[name];
      }
      sessionStorage.removeItem('cc-promo-form-return');
    } catch (_) { /* The cart remains in localStorage if session storage is blocked. */ }
    try {
      const avventoSelected = sessionStorage.getItem('cc-avvento-2026-code');
      if (!isNatale() && !isLunch() && /^AVV-[0-9A-F]{16}$/.test(avventoSelected || '') &&
          !/\bAVV-/i.test(noteField.value) && noteField.value.length + avventoSelected.length + 1 <= noteField.maxLength) {
        noteField.value = [noteField.value, avventoSelected].filter(Boolean).join('\n');
      }
    } catch (_) { /* Il codice si può sempre incollare nelle note. */ }
    setupRoomAvailability(form, isNatale);
    const reset = form.querySelector('[data-reset-order]');
    let menuReady = false;
    const timeInput = form.elements.namedItem('orario');
    const dinnerClosureNotice = form.querySelector('[data-regular-dinner-closure]');
    function updateDinnerClosure() {
      const closure = !isNatale() ? regularClosureMessage(dayInput.value, timeInput.value) : '';
      const closed = Boolean(closure);
      if (dinnerClosureNotice) {
        dinnerClosureNotice.textContent = closure;
        dinnerClosureNotice.hidden = !closed;
      }
      submit.disabled = !menuReady || (NATALE_SOLD_OUT && isNatale()) || closed;
    }
    for (const field of [dayInput, timeInput]) {
      field.addEventListener('input', updateDinnerClosure);
      field.addEventListener('change', updateDinnerClosure);
    }
    document.addEventListener('cc:chiusure', updateDinnerClosure);
    async function refreshDaily() {
      submit.disabled = true; menuReady = false;
      try {
        for (const section of ['pranzo', 'offerta']) {
          if (!Object.keys(read()).some(key => key.startsWith(section + ':'))) continue;
          const response = await fetch(section + '.html', {cache:'no-store'});
          if (!response.ok) throw new Error('menu');
          const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
          if (!doc.querySelector(section === 'pranzo' ? '.lunch-board' : '.daily-menu')) throw new Error('menu');
          if (section === 'pranzo') readLunchDate(doc);
          catalog[section] = dailyCatalog(doc, section); reconcileDaily(section);
        }
        menuReady = true;
      } catch (_) { list.textContent = 'Impossibile aggiornare il menù. Ricarica la pagina prima di inviare.'; }
      submit.disabled = !menuReady;
      if (menuReady) render();
    }
    function isNatale() { return Object.keys(read()).some(key => key.startsWith('natale:')); }
    function isLunch() { return Object.keys(read()).some(key => key.startsWith('pranzo:')); }
    function render() {
      const cart = read(), natale = isNatale(), closedChristmasCart = NATALE_SOLD_OUT && natale;
      updateDinnerClosure();
      list.replaceChildren(); let sum = 0;
      Object.values(cart).forEach(item => {
        if (!item || !Number.isInteger(item.qty) || item.qty < 1 || !Number.isFinite(item.price)) return;
        sum += item.price * item.qty;
        const li = document.createElement('li');
        const label = document.createElement('span'); label.textContent = item.qty + ' × ' + item.name + (natale ? ' · ' + euro(item.price) + ' a persona' : '');
        const price = document.createElement('strong'); price.textContent = euro(item.price * item.qty);
        li.append(label, price); list.append(li);
      });
      if (!list.children.length) { const li = document.createElement('li'); li.textContent = 'Nessun piatto selezionato. Scegli dal menù.'; list.append(li); }
      total.textContent = euro(sum);
      document.querySelector('[data-service-info]').innerHTML = closedChristmasCart
        ? NATALE_CLOSED_MESSAGE + ' Puoi azzerare la selezione per prenotare un altro servizio.'
        : natale
        ? 'Pranzo di Natale · 25 dicembre 2026. Richieste entro il 20 dicembre. '
          + 'La prenotazione è effettiva dopo il versamento e la conferma del Ristorante.'
        : isLunch()
        ? 'Pranzo: acqua, caffè e coperto inclusi. <strong>Attendere la conferma del Ristorante entro le 12 per considerare valido l’ordine.</strong>'
        : 'Cena: per le richieste inviate entro le 18:00, confermiamo entro le 18:30. Prenotando <strong>tavolo e menù</strong> di cena, entro le 18, il coperto di 1,50 € è omaggio. <strong>Attendere la conferma del Ristorante per considerare valido l’ordine.</strong>';
      document.querySelector('[data-add-dishes]').href = natale ? 'pranzo-natale.html' : isLunch() ? 'pranzo.html' : 'cena.html';
      document.querySelector('#order-heading').textContent = natale ? 'Menù del Pranzo di Natale' : 'Piatti e vini';
      form.querySelectorAll('[data-hide-natale]').forEach(el => { el.hidden = natale; });
      document.querySelector('[data-regular-confirmation]').hidden = natale;
      depositLabel.hidden = !natale || closedChristmasCart;
      depositField.disabled = !natale || closedChristmasCart;
      depositField.required = natale && !closedChristmasCart;
      depositField.value = natale && !closedChristmasCart ? nataleDeposit(sum) : '';
      peopleField.max = natale ? String(NATALE_MAX_PEOPLE) : regularPeopleMax;
      noteField.placeholder = natale ? 'Allergie e richieste' : 'Allergie, richieste o codice premio';
      const wineLink=document.querySelector('[data-add-wines]');
      if(wineLink)wineLink.hidden=natale || isLunch();
    }
    render();
    reset.addEventListener('click', () => {
      try { localStorage.removeItem(KEY); } catch (_) { /* Browser storage may be disabled. */ }
      try { sessionStorage.removeItem('cc-avvento-2026-code'); } catch (_) {}
      form.reset();
      submit.disabled = !menuReady;
      render();
      list.focus();
    });
    window.addEventListener('pageshow', refreshDaily);
    refreshDaily();
    form.addEventListener('submit', async event => {
      event.preventDefault();
      // Controllo aggiornato prima di qualsiasi effetto della prenotazione; mantiene il contratto del modulo.
      {
        await window.CCChiusure?.refresh();
        const closure = !isNatale() ? regularClosureMessage(dayInput.value, timeInput.value) : '';
        if (closure) { updateDinnerClosure(); window.alert(closure); return; }
      }
      clearTimeout(promoTimer);
      if (NATALE_SOLD_OUT && isNatale()) { window.alert(NATALE_CLOSED_MESSAGE); return; }
      if (!menuReady) return;
      dayInput.min = todayInRome();
      const requiredFields = [
        ['nome', 'nome e cognome'],
        ['giorno', 'giorno di arrivo'],
        ['persone', 'numero di persone'],
        ['orario', 'orario di arrivo']
      ];
      const missing = requiredFields.filter(([name]) => {
        const field = form.elements.namedItem(name);
        return !field.value.trim() && !field.validity.badInput;
      });
      if (missing.length) {
        window.alert((missing.length === 1 ? 'Manca il dato:' : 'Mancano i dati:')
          + '\n' + missing.map(([, label]) => '• ' + label).join('\n')
          + '\n\nI dati già inseriti e i piatti selezionati sono stati conservati.');
        form.elements.namedItem(missing[0][0]).focus();
        return;
      }
      // Il campo unico deve contenere sia nome sia cognome prima di qualsiasi
      // chiamata Radio Premi, conteggio o apertura di WhatsApp.
      const nameField = form.elements.namedItem('nome');
      const fullName = String(nameField.value || '').trim().replace(/\s+/g, ' ');
      const nameParts = fullName.split(' ');
      if (nameParts.length < 2 || nameParts.some(part => !/[\p{L}]/u.test(part) || /\d/.test(part))) {
        window.alert('Inserisci sia il nome sia il cognome.\n\nLa richiesta non è stata inviata. I piatti e gli altri dati restano compilati.');
        nameField.focus();
        nameField.select();
        return;
      }
      nameField.value = fullName;
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const requestedDay = String(data.get('giorno') || '');
      const requestedTime = String(data.get('orario') || '');
      if (`${requestedDay}T${requestedTime}` < nowInRomeMinute()) {
        window.alert('È impossibile prenotare retroattivamente.');
        return;
      }
      const minutes = (() => {
        const parts = requestedTime.split(':').map(Number);
        return parts.length === 2 && parts.every(Number.isFinite) ? parts[0] * 60 + parts[1] : NaN;
      })();
      const lunchTime = Number.isFinite(minutes) && minutes >= 12 * 60 && minutes <= 14 * 60 + 30;
      if (NATALE_SOLD_OUT && requestedDay === NATALE_DAY && lunchTime) { window.alert(NATALE_CLOSED_MESSAGE); return; }
      const dinnerTime = Number.isFinite(minutes) && minutes >= 19 * 60 && minutes <= 22 * 60 + 30;
      const weekday = new Date(requestedDay + 'T12:00:00Z').getUTCDay();
      if (weekday === 1) {
        window.alert('Il ristorante è chiuso il lunedì. Scegli un altro giorno per la prenotazione.');
        return;
      }
      if (!lunchTime && !dinnerTime) {
        window.alert('Orario di arrivo non valido. Puoi prenotare dalle 12:00 alle 14:30 oppure dalle 19:00 alle 22:30. Il lunedì siamo chiusi.');
        return;
      }
      if (isLunch()) {
        await refreshDaily();
        if (!menuReady) return;
        if (!checkLunchDate(requestedDay)) { render(); list.focus(); return; }
      }
      const cart = read(), dishes = [];
      Object.entries(cart)
        .filter(([, item]) => item && Number.isInteger(item.qty) && item.qty > 0)
        .sort(([keyA, itemA], [keyB, itemB]) => whatsappCourse(keyA, itemA) - whatsappCourse(keyB, itemB))
        .forEach(([, item]) => {
          // A typographic frozen marker preserves the note without closing WhatsApp bold.
          const name = item.name.replace(/\*/g, '＊');
          dishes.push('*' + item.qty + ' × ' + name + ' — ' + euro(item.qty * item.price) + '*');
        });
      if (!dishes.length) { list.focus(); return; }
      const holiday = isHoliday(requestedDay);
      const wrongService = isLunch()
        ? !lunchTime || weekday === 6 || holiday
        : !dinnerTime && !(lunchTime && holiday);
      if (wrongService) {
        if (isNatale()) {
          window.alert('Il Pranzo di Natale è il 25 dicembre 2026. Scegli un orario dalle 12:00 alle 14:30.');
          return;
        }
        const message = isLunch()
          ? 'I piatti selezionati dal Menù di pranzo sono validi solo a pranzo, nel giorno sotto indicato, esclusi sabato, domenica e festivi. L’ordine è stato azzerato.'
          : 'I piatti selezionati dal Menù cena o dall’Offerta del giorno sono validi solo a cena, o a pranzo nei festivi. L’ordine è stato azzerato.';
        try { localStorage.removeItem(KEY); } catch (_) { /* Browser storage may be disabled. */ }
        form.reset();
        render();
        window.alert(message);
        list.focus();
        return;
      }
      const advanceBookingService = weekday === 6 && lunchTime ? 'sabato a pranzo'
        : weekday === 0 && lunchTime ? 'domenica a pranzo'
        : weekday === 0 && dinnerTime ? 'domenica a cena' : '';
      const currentMinutes = currentRomeMinutes();
      if (requestedDay === todayInRome() && ((isLunch() && currentMinutes > 12 * 60) || (!isLunch() && currentMinutes > 18 * 60))) {
        if (!advanceBookingService) window.alert('Stai inviando la richiesta per oggi dopo le ' + (isLunch() ? '12:00' : '18:00') + '. Attendi la conferma specifica del Ristorante.');
      }
      if (isNatale()) {
        if (todayInRome() > NATALE_DEADLINE) {
          window.alert('Il termine per le richieste del Pranzo di Natale era il 20 dicembre 2026.');
          return;
        }
        if (requestedDay !== NATALE_DAY || !lunchTime) {
          window.alert('Il Pranzo di Natale è il 25 dicembre 2026. Scegli un orario dalle 12:00 alle 14:30.');
          return;
        }
        const [adults, kids] = catalog.natale.map((_, index) => cart[id('natale', index)]?.qty || 0);
        if (Object.keys(cart).some(key => !key.startsWith('natale:'))) {
          window.alert('Il Pranzo di Natale richiede un preordine separato. Azzera la selezione e riprova.');
          return;
        }
        if (Number(data.get('persone')) !== adults + kids) {
          window.alert('Il numero di persone deve coincidere con i ' + (adults + kids) + ' menù selezionati.');
          form.elements.namedItem('persone').focus();
          return;
        }
        const notes = String(data.get('note') || 'Nessuna nota').replace(/\s+/g, ' ').replace(/\*/g, '＊');
        const orderTotal = adults * catalog.natale[0][1] + kids * catalog.natale[1][1];
        const deposit = nataleDeposit(orderTotal);
        const pending = 'Caparra del 20% tramite Satispay: ' + deposit
          + '. In attesa della verifica del versamento e della conferma del Ristorante.';
        const nataleLines = ['Buongiorno Controcorrente, vorrei richiedere questo preordine:', '',
          '*Nome e cognome: ' + fullName + '*',
          '*Persone: ' + (adults + kids) + '*',
          '*Orario richiesto: ' + requestedTime + '*', '',
          ...dishes,
          'Servizio: Pranzo',
          'Totale preordine: ' + euro(orderTotal), '',
          'Giorno: ' + requestDate(requestedDay),
          '*Allergie / note: Richiesta Pranzo di Natale 2026 · Adulti: ' + adults
            + ' (' + euro(catalog.natale[0][1]) + ' a persona) · Bimbi e ragazzi: ' + kids
            + ' (' + euro(catalog.natale[1][1]) + ' a persona). ' + pending + ' ' + notes + '*', '',
          'Attendo la vostra conferma via WhatsApp entro le 12. Il tavolo e i piatti sono confermati solo dopo la risposta del Ristorante.'];
        if (submit.dataset.launchingWhatsapp === '1') return;
        submit.dataset.launchingWhatsapp = '1';
        submit.disabled = true;
        if (window.ControcorrentePranzoCounter) {
          try {
            await Promise.race([
              window.ControcorrentePranzoCounter.recordChristmasRequest(adults, kids),
              new Promise(resolve => setTimeout(resolve, 2500))
            ]);
          } catch (_) { /* L'apertura di WhatsApp non dipende dal contatore. */ }
        }
        openWhatsapp(whatsappLink(nataleLines));
        return;
      }
      if (advanceBookingService) {
        window.alert('Per ' + advanceBookingService + ' il ristorante apre solo su prenotazione anticipata.\n\nLa richiesta può essere inviata, ma resta IN SOSPESO: attendi la conferma del ristorante. Se non ricevi la conferma, il ristorante resterà chiuso per quel servizio.');
      }
      // Radio Premi: l'utente inserisce il codice nelle note del preordine.
      // Il server blocca il codice, non conferma uno sconto prima del conto.
      const suppliedNotes = String(data.get('note') || '');
      let bookingNote = suppliedNotes;
      const avventoCodes = suppliedNotes.match(/\bAVV-[0-9A-F]{16}\b/gi) || [];
      const avventoMention = /\bAVV-/i.test(suppliedNotes);
      const avventoNotes = suppliedNotes.replace(/\bAVV-[A-Z0-9-]*/gi,'').replace(/\b(?:codice|premio)\s*[:#-]?\s*$/i,'').trim();
      if (avventoMention) {
        const api=window.CCAvvento;
        const incompatible=!!promoFromNotes(avventoNotes)
          || /\b(?:club|radio|scont[oi]|promo\w*)\b/i.test(avventoNotes)
          || fixedMenusInCart(cart).length>0
          || Object.keys(cart).some(key=>/^(?:offerta|pranzo):/.test(key));
        const avventoSubtotal=Object.values(cart).reduce((c,item)=>c+(Number.isFinite(item?.price)&&Number.isInteger(item.qty)?Math.round(item.price*100)*item.qty:0),0);
        let reason='';
        if (avventoCodes.length!==1) reason='Inserisci un solo codice Avvento valido nelle note.';
        else if (!dinnerTime || isLunch() || holiday) reason='I premi Avvento valgono soltanto a cena nei giorni ammessi.';
        else if (incompatible) reason=api?.message('incompatible') || 'Questo premio non è cumulabile con il tuo ordine.';
        else if (avventoSubtotal<5000) reason=api?.message('subtotal') || 'Per usare il premio il conto minimo è di 50 €.';
        else {
          const code=avventoCodes[0].toUpperCase();
          const tokens=[...new Set([api?.jollyToken?.(code),api?.browserToken?.(),api?.token()].filter(Boolean))];
          for (const token of tokens) {
            const check=await api.request('check',{token,code,day:requestedDay,
              time:requestedTime,total:avventoSubtotal,incompatible:false});
            if (check.ok) break;
            if (check.reason!=='not_found') {reason=api.message(check.reason);break;}
          }
          // Se il browser non riconosce il codice, il bot verifica il mittente
          // e associa il premio soltanto dopo aver controllato la richiesta.
        }
        if (reason) {
          if (!window.confirm(reason+'\n\nVuoi continuare senza il premio Avvento?')) return;
          bookingNote=avventoNotes;
        }
      }
      // Solo codice numerico a 5 cifre nelle note, senza UUID nel testo WhatsApp.
      // Accetta il codice isolato oppure preceduto da una parola descrittiva.
      const promoMatch = promoFromNotes(avventoMention ? bookingNote : suppliedNotes);
      const promoCode = promoMatch ? promoMatch[1].toUpperCase() : null;
      // Un tentativo di codice malformato non deve diventare una normale
      // prenotazione senza premio: bloccalo prima dell'apertura di WhatsApp.
      // Le comuni note su allergie o piatti rimangono invariate.
      const promoAttempt = /^\s*(?=[A-Z0-9-]*\d)[A-Z0-9-]{1,20}\s*$/i.test(suppliedNotes)
        || /^\s*(?:codice(?:\s+radio)?|sconto(?:\s+radio)?|premio)\s*[:#=-]?\s*\S+/i.test(suppliedNotes)
        || /^\s*radio\s*[:#=-]?\s*[A-Z0-9-]+\s*$/i.test(suppliedNotes);
      if (promoAttempt && !promoCode && !avventoMention) {
        window.alert('Codice Radio Premi non valido. Inserisci solo le cinque cifre del codice nelle note. La richiesta non è stata inviata.');
        return;
      }
      const promoNumbers = suppliedNotes.match(/(?:^|[^0-9])[0-9]{5}(?![A-Za-z0-9])/g) || [];
      if (promoCode && promoNumbers.length > 1) {
        window.alert('Inserisci un solo codice Radio Premi nelle note. La richiesta non è stata inviata.');
        return;
      }
      const discountedMenus = promoCode ? fixedMenusInCart(cart) : [];
      if (discountedMenus.length) {
        if (!await confirmFixedMenuWithoutDiscount([...new Set(discountedMenus)])) {
          rememberForm();
          window.location.href = 'cena.html#menu-fissi';
          return;
        }
        // Keep the dish order and other notes; no promotional claim is sent.
        bookingNote = bookingNote.replace(promoMatch[0], '').replace(/[;,\s]+$/, '').trim();
      }
      if (promoCode && !discountedMenus.length) {
        const promoSubtotal=Object.values(cart).reduce((sum,item) => sum
          + (item && Number.isFinite(item.price) && Number.isInteger(item.qty)
            ? item.price * item.qty : 0), 0);
        if (promoSubtotal < 50) {
          window.alert('Per utilizzare il codice Radio Premi la cena deve raggiungere almeno 50 € di conto complessivo prima dello sconto. Mancano '
            + euro(Math.round((50-promoSubtotal)*100)/100)
            + '. Aggiungi altri piatti dal Menù cena oppure una o più bottiglie Cantine Delite dalla sezione Bibite & vini. La richiesta non è stata inviata.');
          return;
        }
        if (!dinnerTime) {
          window.alert('Il codice Radio Premi è valido soltanto per prenotazioni di cena. La richiesta non è stata inviata.');
          return;
        }
        const promoReference = (window.crypto && typeof window.crypto.randomUUID === 'function')
          ? window.crypto.randomUUID() : null;
        if (!promoReference) {
          window.alert('Non è possibile verificare il codice in questo browser. La richiesta non è stata inviata.');
          return;
        }
        let result;
        try {
          const response = await fetch('https://lgjijnhhnjioiyvfmkvy.supabase.co/functions/v1/radio-premi', {
            method: 'POST',
            mode: 'cors',
            cache: 'no-store',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              action: 'claim', code: promoCode, ref: promoReference,
              day: requestedDay, time: requestedTime,
              subtotal: promoSubtotal
            })
          });
          if (!response.ok) throw new Error('Radio Premi server unavailable');
          result = await response.json();
        } catch (_) {
          window.alert('Non è possibile verificare il codice Radio Premi. La prenotazione non è stata inviata. Riprova più tardi.');
          return;
        }
        if (!result || !result.ok) {
          const reasons = {
            inactive: 'La promozione Radio Premi non è ancora attiva.',
            minimum_50: 'Per utilizzare il premio la cena deve raggiungere 50 € di conto prima dello sconto. Aggiungi piatti o bottiglie Cantine Delite.',
             unavailable: 'Codice errato, già riservato da un altro cliente, già utilizzato o scaduto. Il codice va richiesto entro le 23:59 del giorno di emissione.',
            rate_limited: 'Troppi tentativi. Riprova più tardi.',
            dinner_only: 'Il codice è valido solo per una cena entro sette giorni di calendario dall’emissione, contando anche il primo giorno. Verifica giorno e orario.',
            invalid: 'Il codice non è valido: servono esattamente cinque cifre.'
          };
          window.alert((reasons[result && result.reason] || 'Codice non disponibile.')
            + '\nLa richiesta non è stata inviata: correggi o elimina il codice dalle note.');
          return;
        }
        try { localStorage.setItem('cc-radio-ledger-changed', String(Date.now())); } catch (_) {}
        // Riserva interna registrata in Supabase: la sola nota numerica sarà
        // visibile nel WhatsApp, mentre l'UUID resta privato nella banca dati.
        // Un codice di prova non dà alcuno sconto reale.
      }
      data.set('note', bookingNote);
      const lines = ['Buongiorno Controcorrente, vorrei richiedere questo preordine:', '',
        '*Nome e cognome: ' + data.get('nome') + '*',
        '*Persone: ' + data.get('persone') + '*',
        '*Orario richiesto: ' + data.get('orario') + '*', '',
        ...dishes,
        'Servizio: ' + (lunchTime ? 'Pranzo' : 'Cena'), 'Totale preordine: ' + total.textContent, '',
        'Giorno: ' + requestDate(requestedDay),
         '*Allergie / note: ' + String(data.get('note') || 'Nessuna nota').replace(/\*/g, '＊') + '*', '',
        'Attendo la vostra conferma via WhatsApp entro le ' + (lunchTime ? '12' : '18:30') + '. Il tavolo e i piatti sono confermati solo dopo la risposta del Ristorante.'];
      const whatsappUrl = whatsappLink(lines);
      if (submit.dataset.launchingWhatsapp === '1') return;
      submit.dataset.launchingWhatsapp = '1';
      submit.disabled = true;
      if (!isLunch()) {
        try { sessionStorage.removeItem('cc-avvento-2026-code'); } catch (_) {}
      }
      openWhatsapp(whatsappUrl);
    });
    // La chiusura festiva appartiene al calendario del sito, non alla convalida ordinaria.
    form.addEventListener('submit', event => {
      const closure = !isNatale() ? regularClosureMessage(dayInput.value, timeInput.value) : '';
      if (!closure) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      updateDinnerClosure();
      window.alert(closure);
    }, {capture: true});
    function whatsappLink(lines) {
      const encodedMessage = encodeURIComponent(lines.join('\n'));
      const webWhatsappUrl = 'https://wa.me/' + PHONE + '?text=' + encodedMessage;
      // Android opens the app directly; the standard link remains the browser fallback.
      return /Android/i.test(navigator.userAgent)
        ? 'intent://send?phone=' + PHONE + '&text=' + encodedMessage
          + '#Intent;scheme=whatsapp;S.browser_fallback_url=' + encodeURIComponent(webWhatsappUrl) + ';end'
        : webWhatsappUrl;
    }
    function openWhatsapp(whatsappUrl) {
      try { localStorage.removeItem(KEY); } catch (_) { /* Browser storage may be disabled. */ }
      render();
      if (window.__DEMO_OPEN_WHATSAPP) window.__DEMO_OPEN_WHATSAPP(whatsappUrl); else window.location.href = whatsappUrl;
    }
    function requestDate(day) {
      return new Intl.DateTimeFormat('it-IT', {
        timeZone: 'Europe/Rome', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
      }).format(new Date(day + 'T12:00:00Z'));
    }
  }
  document.addEventListener('DOMContentLoaded', () => {
    const page = (window.__DEMO_ROUTE || location.pathname.split('/').pop()).split('#')[0].replace(/\.html$/, '');
    if (page === 'cena') { ['antipasti','primi','secondi','menu-fissi'].forEach(setupMenu); bar(); }
    if (page === 'offerta' || page === 'pranzo') setupDaily(page);
    if (page === 'bibite-vini') setupWineDelite();
    if (page === 'pranzo-natale') setupNatale();
    if (page === 'ordine') setupSummary();
  });
})();







