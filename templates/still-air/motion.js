const preference = matchMedia('(prefers-reduced-motion: reduce)');
const stage = document.querySelector('#stage');
const panels = [...stage.children];
const controls = document.querySelector('.scene-nav');
const sceneLinks = [...controls.querySelectorAll('a')];
let current = -1;
let lastWheel = -Infinity;
let wheelDistance = 0;
let touchStart;
let bottleDistance = 0;
const fullTurn = 640;
const bottleView = document.querySelector('.bottle-view');
const bottleHero = bottleView.closest('.hero');
let rotateBottle = null;

function updateIngredients(progress) {
  const reveal = (start, end) => {
    const phase = Math.max(0, Math.min(1, (progress - start) / (end - start)));
    return phase * phase * (3 - 2 * phase);
  };
  bottleHero.style.setProperty('--cedar-spread', reveal(.02, .48));
  bottleHero.style.setProperty('--iris-spread', reveal(.14, .66));
  bottleHero.style.setProperty('--bergamot-spread', reveal(.28, .84));
}

try {
  rotateBottle = createStillAirBottle(bottleView, updateIngredients);
} catch (error) {
  console.warn('Still Air 3D preview is unavailable.', error);
}
if (rotateBottle) {
  bottleHero.classList.add('has-model');
  document.querySelector('.turn-hint').hidden = false;
  bottleView.addEventListener('webglcontextlost', () => {
    rotateBottle = null;
    bottleHero.classList.remove('has-model');
    document.querySelector('.turn-hint').hidden = true;
  }, { capture:true });
}

preference.addEventListener('change', () => {
  if (!preference.matches) return;
  bottleDistance = 0;
  rotateBottle?.(0);
});

function turnBottle(distance) {
  if (current !== 0 || !rotateBottle || preference.matches) return false;
  const nextDistance = Math.max(0, Math.min(fullTurn, bottleDistance + distance));
  if (nextDistance === bottleDistance) return false;
  bottleDistance = nextDistance;
  rotateBottle(bottleDistance / fullTurn);
  return true;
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

  if (outgoing && !preference.matches) {
    stage.querySelector('.glass')?.remove();
    const glass = document.createElement('div');
    glass.className = 'glass';
    glass.setAttribute('aria-hidden', 'true');
    glass.append(document.createElement('span'), document.createElement('span'));
    stage.append(glass);
    setTimeout(() => glass.remove(), 900);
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
document.documentElement.classList.add('fixed');
controls.hidden = false;
showPanel(Math.max(0, hashIndex(location.hash)));

addEventListener('hashchange', () => showPanel(hashIndex(location.hash)));
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const index = hashIndex(link.hash);
  if (index < 0) return;
  event.preventDefault();
  if (link.dataset.noteLink) selectNote(link.dataset.noteLink);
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
  if (turnBottle(delta)) {
    if (bottleDistance === fullTurn) wheelDistance = null;
    return;
  }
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
  if (direction > 0 ? !start.down : !start.up) {
    if (!turnBottle(distance)) advance(direction);
  }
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
    if (!turnBottle(direction * 160)) advance(direction);
  }
});




const noteData = {
  cedar: ['Dry, warm, and woody.', 'Cedar gives Dry Cedar its pencil-shaving edge and a finish that softens into vetiver.'],
  iris: ['Powdery and cool.', 'Orris, made from the iris rhizome, gives Soft Iris its soft powdery character. Violet leaf adds a green edge.'],
  bergamot: ['Bright, green, and bittersweet.', 'Bergamot opens Green Light with a burst of citrus peel before cardamom and petitgrain come through.']
};
const notes = document.querySelector('#notes');
const noteButtons = [...notes.querySelectorAll('button[data-note]')];
const notePhotos = [...notes.querySelectorAll('img[data-note]')];

function selectNote(note) {
  const [title, description] = noteData[note];
  notes.dataset.note = note;
  notes.querySelector('.note-copy h3').textContent = title;
  notes.querySelector('.note-copy p').textContent = description;
  noteButtons.forEach(button => button.setAttribute('aria-pressed', button.dataset.note === note));
  notePhotos.forEach(photo => photo.classList.toggle('current', photo.dataset.note === note));
}

noteButtons.forEach(button => button.addEventListener('click', () => selectNote(button.dataset.note)));

const hero = document.querySelector('.hero');
const light = hero.querySelector('.light');
const point = { x:70, y:50, alpha:0 };
const target = { ...point };
let pointerFrame = 0;
let fadeTimer = 0;

function drawLight() {
  point.x += (target.x - point.x) * .13;
  point.y += (target.y - point.y) * .13;
  point.alpha += (target.alpha - point.alpha) * .09;
  light.style.setProperty('--x', point.x + '%');
  light.style.setProperty('--y', point.y + '%');
  light.style.setProperty('--light', point.alpha);
  const settling = Math.hypot(target.x - point.x, target.y - point.y) > .15 ||
    Math.abs(target.alpha - point.alpha) > .005;
  pointerFrame = settling ? requestAnimationFrame(drawLight) : 0;
}

function fadeLight() {
  target.alpha = 0;
  if (!pointerFrame) pointerFrame = requestAnimationFrame(drawLight);
}

hero.addEventListener('pointermove', event => {
  if (preference.matches || event.pointerType !== 'mouse') return;
  const bounds = hero.getBoundingClientRect();
  target.x = (event.clientX - bounds.left) / bounds.width * 100;
  target.y = (event.clientY - bounds.top) / bounds.height * 100;
  target.alpha = 1;
  if (!pointerFrame) pointerFrame = requestAnimationFrame(drawLight);
  clearTimeout(fadeTimer);
  fadeTimer = setTimeout(fadeLight, 250);
});
hero.addEventListener('pointerleave', () => {
  clearTimeout(fadeTimer);
  fadeLight();
});
