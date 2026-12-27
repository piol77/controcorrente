'use strict';

const byId = id => document.getElementById(id);
const keyboard = byId('keyboard');
const category = byId('category');
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const maxErrors = 6;
const storageKey = 'cc-impiccato-capodanno-v1';
const normalize = text => text.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
const decks = Object.entries(paroleImpiccato).map(([topic, list]) => [
  topic, list.split(',').map(word => ({ topic, word, id: normalize(word) }))
]);
const allWords = decks.flatMap(([, cards]) => cards);
const keys = new Map();
let history = readHistory();
let round;

function readHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && Array.isArray(saved.seen)) return saved;
  } catch {}
  return { seen: [], last: '', wins: 0, streak: 0, category: '' };
}

function saveHistory() {
  try { localStorage.setItem(storageKey, JSON.stringify(history)); } catch {}
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function start() {
  const pool = decks.find(([topic]) => topic === category.value)?.[1] ?? allWords;
  const seen = new Set(history.seen);
  let candidates = pool.filter(card => !seen.has(card.id));
  if (!candidates.length) {
    pool.forEach(card => seen.delete(card.id));
    candidates = pool;
  }
  const fresh = candidates.filter(card => card.id !== history.last);
  const card = randomItem(fresh.length ? fresh : candidates);
  seen.add(card.id);
  history = { ...history, seen: [...seen], last: card.id, category: category.value };
  saveHistory();
  round = { card, used: new Set(), errors: 0, hintUsed: false, outcome: '' };
  render('Scegli una lettera dalla tastiera.');
}

function unrevealed() {
  return [...new Set(round.card.id)].filter(letter => alphabet.includes(letter) && !round.used.has(letter));
}

function guess(letter, hint = false) {
  if (round.outcome || !/^[A-Z]$/.test(letter) || round.used.has(letter)) return;
  round.used.add(letter);
  const match = round.card.id.includes(letter);
  if (!match || hint) round.errors++;
  let message = hint ? 'Lettera svelata: ' + letter + '.' : match ? 'La ' + letter + ' c’è!' : 'La ' + letter + ' non c’è.';
  if (!unrevealed().length) {
    round.outcome = 'win';
    history.wins = (history.wins || 0) + 1;
    history.streak = (history.streak || 0) + 1;
    message = 'Hai indovinato! La parola era «' + round.card.word + '».';
  } else if (round.errors === maxErrors) {
    round.outcome = 'loss';
    history.streak = 0;
    message = 'Il razzo è partito! La parola era «' + round.card.word + '».';
  }
  if (round.outcome) saveHistory();
  render(message);
}

function render(message) {
  const remaining = maxErrors - round.errors;
  byId('attempts').textContent = remaining === 1 ? '1 tentativo rimasto' : remaining + ' tentativi rimasti';
  [...byId('lights').children].forEach((light, i) => light.classList.toggle('used', i < round.errors));
  byId('topic').textContent = round.card.topic;
  byId('score').textContent = 'Vittorie ' + (history.wins || 0) + ' · Serie ' + (history.streak || 0);
  const word = byId('word');
  word.replaceChildren();
  const spoken = [];
  for (const part of round.card.word.split(' ')) {
    const group = document.createElement('span');
    group.className = 'word-part';
    group.setAttribute('aria-hidden', 'true');
    group.style.setProperty('--tile-size', `min(30px, calc((100cqw - ${part.length * 3}px) / ${part.length}))`);
    for (const char of part) {
      const tile = document.createElement('span');
      const known = round.used.has(normalize(char));
      const reveal = known || round.outcome === 'loss';
      tile.className = 'tile' + (reveal && !known ? ' missed' : '');
      tile.textContent = reveal ? char.toLocaleUpperCase('it-IT') : '';
      group.append(tile);
      spoken.push(reveal ? char : 'lettera da scoprire');
    }
    word.append(group);
    spoken.push(' ');
  }
  word.setAttribute('role', 'img');
  word.setAttribute('aria-label', spoken.join(', ').trim());
  for (const [letter, button] of keys) {
    const used = round.used.has(letter);
    button.setAttribute('aria-pressed', String(used));
    button.setAttribute('aria-disabled', String(used || !!round.outcome));
    button.classList.toggle('hit', used && round.card.id.includes(letter));
    button.classList.toggle('miss', used && !round.card.id.includes(letter));
  }
  byId('hint').disabled = !!round.outcome || round.hintUsed || remaining <= 1;
  byId('status').textContent = message;
  drawRocket(round.errors, round.outcome);
}

for (const [topic] of decks) category.add(new Option(topic, topic));
category.value = decks.some(([topic]) => topic === history.category) ? history.category : '';
category.addEventListener('change', start);
byId('next').addEventListener('click', start);
byId('hint').addEventListener('click', () => {
  if (byId('hint').disabled) return;
  round.hintUsed = true;
  guess(randomItem(unrevealed()), true);
});
for (const letter of alphabet) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'key';
  button.textContent = letter;
  button.addEventListener('click', () => guess(letter));
  keyboard.append(button);
  keys.set(letter, button);
}
window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || event.isComposing
      || event.target.closest?.('select,input,textarea,[contenteditable]') || event.key.length !== 1) return;
  const letter = normalize(event.key);
  if (alphabet.includes(letter)) guess(letter);
});

const canvas = byId('rocket');
const pen = canvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let animation = 0;

function shape(points, fill, stroke = '#112539', width = 4) {
  pen.beginPath();
  points.forEach(([x, y], i) => i ? pen.lineTo(x, y) : pen.moveTo(x, y));
  if (fill) { pen.closePath(); pen.fillStyle = fill; pen.fill(); }
  if (stroke) { pen.strokeStyle = stroke; pen.lineWidth = width; pen.stroke(); }
}

function circle(x, y, radius, fill) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, Math.PI * 2);
  pen.fillStyle = fill;
  pen.fill();
}

function firework(x, y, radius, color) {
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const a = Math.cos(angle), b = Math.sin(angle);
    shape([[x + radius * .4 * a, y + radius * .4 * b], [x + radius * a, y + radius * b]], null, color, 3);
    circle(x + radius * 1.18 * a, y + radius * 1.18 * b, 2.4, color);
  }
}

function paint(errors, outcome, progress) {
  const sky = pen.createLinearGradient(0, 0, 0, 600);
  sky.addColorStop(0, '#11283f');
  sky.addColorStop(1, '#1d4960');
  pen.fillStyle = sky;
  pen.fillRect(0, 0, 600, 600);
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  for (let i = 1; i < 63; i++) circle((i * 197) % 596, (i * 331) % 490, i % 7 === 0 ? 2.8 : 1.3, i % 3 === 0 ? '#f6d897' : '#9ad9ca88');
  firework(126, 144, 52, '#ffb199');
  firework(473, 192, 65, '#a7e6cb');
  firework(402, 82, 26, '#ffdb91');
  circle(522, 96, 29, '#ffdda1');
  circle(533, 87, 27, '#132c44');
  shape([[0, 482], [81, 459], [81, 393], [118, 393], [118, 436], [150, 436], [150, 362], [175, 333], [199, 362], [199, 433], [238, 433], [238, 469], [389, 466], [389, 400], [433, 400], [433, 443], [470, 443], [470, 364], [514, 364], [514, 433], [552, 433], [552, 464], [600, 476], [600, 600], [0, 600]], '#11283f', null);
  for (const [x, y] of [[92, 411], [165, 376], [165, 402], [181, 401], [405, 414], [483, 382], [500, 408]]) {
    pen.fillStyle = '#dbb975';
    pen.fillRect(x, y, 7, 11);
  }
  shape([[83, 502], [213, 502], [229, 480], [374, 480], [392, 502], [518, 502]], null, '#6d999e', 4);
  if (outcome === 'win') {
    firework(303, 243, 125, '#ffda91');
    for (let i = 0; i < 16; i++) {
      const x = 56 + (i * 69) % 492;
      const y = 116 + (i * 87) % 310;
      shape([[x, y], [x + 5, y + 10]], null, i % 2 ? '#f6a892' : '#a9ead1', 4);
    }
  }
  pen.save();
  pen.translate(progress * 57, -progress * 415);
  pen.rotate(0.13);
  const ghost = '#86bbb64e';
  shape([[239, 399], [239, 253], [273, 177], [312, 137], [350, 177], [382, 253], [382, 399], [239, 399]], null, ghost, 5);
  if (errors >= 3) {
    shape([[244, 336], [194, 383], [184, 446], [247, 416]], '#ff9a83');
    shape([[374, 335], [426, 379], [440, 445], [374, 414]], '#ff9a83');
  }
  if (errors >= 1) shape([[239, 253], [382, 253], [374, 397], [353, 422], [268, 422], [245, 397]], '#fff0d3');
  if (errors >= 2) shape([[239, 254], [268, 188], [310, 144], [351, 189], [382, 254]], '#ff9a83');
  if (errors >= 4) {
    circle(310, 307, 43, '#17364c');
    circle(310, 307, 34, '#ace7d0');
    circle(301, 296, 10, '#e3fae5');
  }
  if (errors >= 5) shape([[269, 411], [352, 411], [345, 446], [274, 446]], '#80bdb2');
  if (errors >= 6) {
    shape([[276, 447], [295, 507], [308, 481], [323, 509], [348, 447]], '#ff9a83', null);
    shape([[294, 447], [309, 481], [329, 447]], '#ffde8c', null);
  }
  pen.restore();
}

function drawRocket(errors, outcome) {
  if (!pen) return;
  cancelAnimationFrame(animation);
  if (outcome !== 'loss' || reducedMotion.matches) {
    paint(errors, outcome, outcome === 'loss' ? .34 : 0);
    return;
  }
  const start = performance.now();
  const frame = now => {
    const progress = Math.min(1, (now - start) / 1100);
    paint(errors, outcome, progress ** 2);
    if (progress < 1) animation = requestAnimationFrame(frame);
  };
  animation = requestAnimationFrame(frame);
}

start();
