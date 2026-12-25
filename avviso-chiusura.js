// Chiusura straordinaria di Santo Stefano, valida fino al 27 dicembre (Europe/Rome).
(() => {
  const end = Date.parse('2026-12-27T00:00:00+01:00');
  const start = Date.parse('2026-12-25T00:00:00+01:00');
  let timer;
  function refresh() {
    clearTimeout(timer);
    const now = Date.now();
    let notice = document.getElementById('chiusura-2026-12-26');
    const main = document.querySelector('main');
    if (now >= start && now < end && main) {
      if (!notice) {
        notice = document.createElement('section');
        notice.id = 'chiusura-2026-12-26';
        notice.className = 'offer';
        notice.setAttribute('role','status');
        notice.style.textAlign = 'center';
        notice.innerHTML = '<h2 style="margin:0 0 8px">Sabato 26 dicembre · Chiusura straordinaria</h2><p style="margin:0">Il ristorante resterà chiuso a pranzo e a cena.</p>';
        const head = main.querySelector('.page-head');
        if (head) head.insertAdjacentElement('afterend', notice);
        else main.prepend(notice);
      }
    } else notice?.remove();
    if (now < end) timer = setTimeout(refresh, Math.min(2147483647, (now < start ? start : end) - now));
  }
  refresh();
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',refresh);
})();
