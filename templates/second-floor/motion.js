const preference = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = value => Math.max(0, Math.min(1, value));
const stage = document.querySelector('#stage');
const panels = [...stage.children];
const steps = [...document.querySelectorAll('.steps button')];
const slides = [...document.querySelectorAll('.journey-art .photo')];
const controls = document.querySelector('.scene-controls');
const sceneLinks = [...controls.querySelectorAll('a')];
let current = -1;
let lastWheel = -Infinity;
let wheelDistance = 0;
let touchStart;

function selectStep(index) {
  steps.forEach((button, item) => {
    button.setAttribute('aria-pressed', item === index);
    slides[item].classList.toggle('current', item === index);
  });
}

function showPanel(index, { writeHash = false, focus = false } = {}) {
  if (index < 0 || index >= panels.length || index === current) return;
  const outgoing = panels[current];
  const panel = panels[index];
  const focusWasInPanel = outgoing?.contains(document.activeElement);

  panels.forEach((item, position) => { item.hidden = position !== index; });
  panel.scrollTop = 0;
  sceneLinks.forEach(link => {
    if (hashIndex(link.hash) === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  current = index;

  if (panel.id === 'first-class') selectStep(0);
  if (outgoing && !preference.matches) {
    const wipe = document.createElement('div');
    wipe.className = 'wipe';
    wipe.setAttribute('aria-hidden', 'true');
    wipe.style.setProperty('--previous', getComputedStyle(outgoing).getPropertyValue('--scene') || '#f4eee3');
    [30, 180, 70, 250, 0, 140, 200].forEach(delay => {
      const strip = wipe.appendChild(document.createElement('i'));
      strip.style.animationDelay = delay + 'ms';
    });
    stage.append(wipe);
    setTimeout(() => wipe.remove(), 900);
  }

  if (writeHash) history.pushState(null, '', '#' + (index ? panel.id : 'top'));
  if (focus || focusWasInPanel) {
    panel.focus({ preventScroll:true });
  }
}

function hashIndex(hash) {
  return hash === '#top' || !hash ? 0 : panels.findIndex(panel => '#' + panel.id === hash);
}

function canScroll(direction) {
  const panel = panels[current];
  return direction > 0
    ? panel.scrollTop + panel.clientHeight < panel.scrollHeight - 2
    : panel.scrollTop > 2;
}

function advance(direction) {
  showPanel(current + direction, { writeHash:true });
}

panels.forEach(panel => { panel.tabIndex = -1; });
document.documentElement.classList.add('motion', 'fixed-scenes');
controls.hidden = false;
showPanel(Math.max(0, hashIndex(location.hash)));

steps.forEach((button, index) => button.addEventListener('click', () => selectStep(index)));
addEventListener('hashchange', () => showPanel(hashIndex(location.hash)));
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const index = hashIndex(link.hash);
  if (index < 0) return;
  event.preventDefault();
  showPanel(index, { writeHash:true, focus:true });
});

stage.addEventListener('wheel', event => {
  if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
  const now = performance.now();
  const gap = now - lastWheel;
  lastWheel = now;
  if (gap > 180) wheelDistance = 0;
  if (wheelDistance === null) {
    event.preventDefault();
    return;
  }
  const direction = Math.sign(event.deltaY);
  if (canScroll(direction)) {
    wheelDistance = 0;
    return;
  }
  event.preventDefault();
  const delta = event.deltaMode ? direction * 48 : event.deltaY;
  wheelDistance = Math.sign(wheelDistance) === direction ? wheelDistance + delta : delta;
  if (Math.abs(wheelDistance) >= 42) {
    advance(direction);
    wheelDistance = null;
  }
}, { passive:false });

stage.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1
    ? { x:event.touches[0].clientX, y:event.touches[0].clientY, up:canScroll(-1), down:canScroll(1) }
    : null;
}, { passive:true });
stage.addEventListener('touchcancel', () => { touchStart = null; });
stage.addEventListener('touchend', event => {
  if (!touchStart || event.touches.length) return;
  const start = touchStart;
  touchStart = null;
  const touch = event.changedTouches[0];
  const distance = start.y - touch.clientY;
  const direction = Math.sign(distance);
  if (Math.abs(distance) < 60 || Math.abs(distance) < Math.abs(start.x - touch.clientX)) return;
  if (direction > 0 ? !start.down : !start.up) advance(direction);
}, { passive:true });

document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
      event.target.closest('button, input, textarea, select, summary, [contenteditable]')) return;
  const direction = { ArrowUp:-1, PageUp:-1, ArrowDown:1, PageDown:1 }[event.key];
  if (!direction) return;
  if (canScroll(direction)) {
    event.preventDefault();
    panels[current].scrollBy(0, direction * (event.key.startsWith('Page') ? stage.clientHeight * .85 : 56));
  } else if (!event.repeat) {
    event.preventDefault();
    advance(direction);
  }
});

const hero = document.querySelector('.hero');
const art = hero.querySelector('.hero-art');
const canvas = hero.querySelector('.hero-ribbon');
const context = canvas.getContext('2d');
const trail = [];
const offset = { x:0, y:0 };
const target = { x:0, y:0 };
let animation = 0;

function drawRibbon(now) {
  context.clearRect(0, 0, canvas.width, canvas.height);
  while (trail.length && now - trail[0].time > 480) trail.shift();

  for (let index = 1; index < trail.length; index++) {
    const before = trail[index - 1];
    const point = trail[index];
    const after = trail[index + 1] || point;
    const life = clamp(1 - (now - point.time) / 480);
    context.strokeStyle = 'rgba(223, 239, 118, ' + life * .87 + ')';
    context.lineWidth = 1 + 15 * life;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo((before.x + point.x) / 2, (before.y + point.y) / 2);
    context.quadraticCurveTo(point.x, point.y, (point.x + after.x) / 2, (point.y + after.y) / 2);
    context.stroke();
  }

  offset.x += (target.x - offset.x) * .12;
  offset.y += (target.y - offset.y) * .12;
  art.style.setProperty('--photo-x', offset.x.toFixed(2) + 'px');
  art.style.setProperty('--photo-y', offset.y.toFixed(2) + 'px');
  const settling = Math.hypot(target.x - offset.x, target.y - offset.y) > .05;
  animation = trail.length || settling ? requestAnimationFrame(drawRibbon) : 0;
}

function queueRibbon() {
  if (!animation) animation = requestAnimationFrame(drawRibbon);
}

function clearRibbon() {
  cancelAnimationFrame(animation);
  animation = 0;
  trail.length = 0;
  target.x = target.y = offset.x = offset.y = 0;
  art.style.removeProperty('--photo-x');
  art.style.removeProperty('--photo-y');
  context.clearRect(0, 0, canvas.width, canvas.height);
}

if (context) {
  hero.addEventListener('pointermove', event => {
    if (preference.matches || event.pointerType !== 'mouse') return;
    const bounds = canvas.getBoundingClientRect();
    const width = Math.round(bounds.width);
    const height = Math.round(bounds.height);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) {
      clearRibbon();
      canvas.width = width;
      canvas.height = height;
    }
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    target.x = (clamp(x / width) - .5) * 28;
    target.y = (clamp(y / height) - .5) * 22;
    trail.push({ x, y, time:performance.now() });
    queueRibbon();
  });
  hero.addEventListener('pointerleave', () => {
    target.x = target.y = 0;
    if (!preference.matches) queueRibbon();
  });
  preference.addEventListener('change', clearRibbon);
}

