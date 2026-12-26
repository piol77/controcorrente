(function () {
  'use strict';
  const form = document.querySelector('[data-capodanno-form]');
  if (!form) return;
  const DAY = '2026-12-31', DEADLINE = '2026-12-29', PRICE = 45, RATE = 0.20;
  const API = 'https://nchtaewykddmnjolcebs.supabase.co/functions/v1/controcorrente-coperti/counter';
  const COUNTER = 'controcorrente_capodanno_2026_persone_v1';
  const confirmation = 'Attendere la conferma del Ristorante per considerare valido l’ordine.';
  const conditions = 'Prenotazioni e annullamenti entro il 29 dicembre 2026, salvo esaurimento dei posti.';
  const money = n => new Intl.NumberFormat('it-IT', {style: 'currency', currency: 'EUR'}).format(n);
  const field = name => form.elements.namedItem(name);
  const button = form.querySelector('[type="submit"]');
  const reset = form.querySelector('[data-reset-order]');
  const status = document.querySelector('[data-capodanno-status]');
  const count = document.querySelector('[data-capodanno-count]');
  let launching = false, launched = false, reading = false;
  const timeout = () => typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(7000) : undefined;
  function today() {
    const parts = new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(new Date());
    const part = name => parts.find(p => p.type === name).value;
    return part('year') + '-' + part('month') + '-' + part('day');
  }
  function totals() {
    const people = Number(field('persone').value);
    const valid = Number.isInteger(people) && people >= 1 && people <= 25;
    document.querySelector('[data-capodanno-total]').textContent = valid ? money(people * PRICE) : '—';
    field('caparra').value = valid ? money(people * PRICE * RATE) : '';
  }
  async function refresh() {
    if (reading) return;
    reading = true;
    try {
      const response = await fetch(API + '/get/' + COUNTER, {cache: 'no-store', credentials: 'omit', signal: timeout()});
      if (!response.ok) throw Error('Unavailable');
      const data = await response.json();
      if (!Number.isSafeInteger(data.value) || data.value < 0 || data.historical_pending) throw Error('Invalid count');
      count.textContent = data.value.toLocaleString('it-IT');
    } catch (_) {
      count.textContent = 'Dato temporaneamente non disponibile';
    } finally { reading = false; }
  }
  async function record(people) {
    // Same anonymous per-person counter used for Christmas, with its own event key.
    return Promise.allSettled(Array.from({length: people}, (_, i) =>
      fetch(API + '/hit/' + COUNTER + '?req=' + Date.now() + '-' + i + '-' + Math.random().toString(36).slice(2), {
        cache: 'no-store', credentials: 'omit', keepalive: true, signal: timeout()
      }).then(r => { if (!r.ok) throw Error('Unavailable'); })
    ));
  }
  form.addEventListener('input', () => {
    totals();
    if (launched && !launching) {
      launched = false;
      button.disabled = false;
      status.textContent = '';
    }
  });
  if (reset) reset.addEventListener('click', () => {
    if (launching) return;
    form.reset();
    launched = false;
    button.disabled = false;
    status.textContent = '';
    totals();
    field('nome').focus();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (launching || launched) return;
    if (today() > DEADLINE) {
      window.alert('Il termine per le richieste di Capodanno era il 29 dicembre 2026. Contatta il Ristorante.');
      return;
    }
    if (!form.reportValidity()) return;
    const name = field('nome').value.trim().replace(/\s+/g, ' ');
    if (name.split(' ').length < 2 || name.split(' ').some(p => !/[\p{L}]/u.test(p) || /\d/.test(p))) {
      window.alert('Inserisci sia il nome sia il cognome. I dati già inseriti restano compilati.');
      field('nome').focus();
      return;
    }
    const people = Number(field('persone').value), time = field('orario').value;
    if (!Number.isInteger(people) || people < 1 || people > 25) return;
    if (field('giorno').value !== DAY || !/^\d{2}:\d{2}$/.test(time) || time < '19:00' || time > '22:30') {
      window.alert('La cena di Capodanno è il 31 dicembre 2026. Scegli un orario dalle 19:00 alle 22:30.');
      return;
    }
    const clean = text => text.replace(/\s+/g, ' ').replace(/\*/g, '＊').trim();
    const total = people * PRICE, deposit = total * RATE;
    const pending = 'Caparra del 20% tramite Satispay: ' + money(deposit) + '. In attesa della verifica del versamento e della conferma del Ristorante.';
    const lines = ['Buongiorno Controcorrente, vorrei richiedere questo preordine:', '',
      '*Nome e cognome: ' + clean(name) + '*', '*Persone: ' + people + '*', '*Orario richiesto: ' + time + '*', '',
      '*' + people + ' × Menù di Capodanno — ' + money(total) + '*',
      'Servizio: Cena', 'Totale preordine: ' + money(total), '',
      'Giorno: giovedì 31 dicembre 2026',
      '*Allergie / note: Richiesta Cena di Capodanno 2026. Prezzo: ' + money(PRICE) + ' a persona. ' + pending + ' ' + conditions + ' ' + confirmation + ' ' + clean(field('note').value || 'Nessuna nota') + '*', '',
      'Attendo la vostra conferma via WhatsApp entro le 18:30. Il tavolo e i piatti sono confermati solo dopo la risposta del Ristorante.'];
    const encoded = encodeURIComponent(lines.join('\n'));
    const webUrl = 'https://wa.me/393272292006?text=' + encoded;
    const url = /Android/i.test(navigator.userAgent)
      ? 'intent://send?phone=393272292006&text=' + encoded + '#Intent;scheme=whatsapp;S.browser_fallback_url=' + encodeURIComponent(webUrl) + ';end'
      : webUrl;
    launching = true;
    button.disabled = true;
    if (reset) reset.disabled = true;
    status.textContent = 'Apertura di WhatsApp…';
    try {
      const tracking = record(people);
      void tracking.then(refresh);
      await Promise.race([tracking, new Promise(resolve => setTimeout(resolve, 2000))]);
      launched = true;
      status.textContent = 'Richiesta preparata: premi Invia in WhatsApp. ' + confirmation;
      if (window.__DEMO_OPEN_WHATSAPP) window.__DEMO_OPEN_WHATSAPP(url);
      else window.location.href = url;
    } finally {
      launching = false;
      if (reset) reset.disabled = false;
      if (!launched) button.disabled = false;
    }
  });
  totals();
  if (typeof window.ccWatchPanel === 'function') window.ccWatchPanel(refresh, 20000);
  else void refresh();
})();
