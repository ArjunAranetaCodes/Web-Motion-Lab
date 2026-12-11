const canvas = document.querySelector('#ribbon');
const context = canvas.getContext('2d');
const button = document.querySelector('#motion-toggle');
const hero = canvas.closest('.hero');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const pointer = { x: 0, y: 0 };
const offset = { x: 0, y: 0 };
let width = 0;
let height = 0;
let elapsed = 0;
let previousTime = null;
let frame = 0;
let paused = false;
let visible = true;

function paint() {
  const narrow = width <= 620;
  const radius = Math.min(width * (narrow ? .42 : .28), height * .51);
  const centerX = width * (narrow ? .57 : .73) + offset.x;
  const centerY = height * (narrow ? .31 : .49) + offset.y;
  const gradient = context.createLinearGradient(centerX - radius, centerY - radius, centerX + radius, centerY + radius);
  gradient.addColorStop(0, '#6944ca');
  gradient.addColorStop(.4, '#d3a5ff');
  gradient.addColorStop(.63, '#a98eff');
  gradient.addColorStop(1, '#6143b1');
  context.clearRect(0, 0, width, height);
  context.strokeStyle = gradient;
  context.lineWidth = 1.2;

  for (let strand = 0; strand < 46; strand++) {
    const band = (strand / 45 - .5) * .52;
    context.globalAlpha = .4 + .55 * Math.sin(Math.PI * strand / 45);
    context.beginPath();
    for (let step = 0; step <= 160; step++) {
      const angle = step / 160 * Math.PI * 2;
      const twist = angle * 3 + elapsed * .7;
      const wave = 1 + .21 * Math.sin(twist) + band * Math.cos(angle * 2 - elapsed * .45);
      const x = centerX + radius * (wave * Math.cos(angle) + .16 * Math.sin(angle * 2));
      const y = centerY + radius * (.78 * wave * Math.sin(angle) + band * Math.sin(angle * 2 - elapsed * .45));
      if (step === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    context.stroke();
  }
  context.globalAlpha = 1;
}

function tick(now) {
  if (previousTime !== null) elapsed += Math.min(now - previousTime, 50) / 1000;
  previousTime = now;
  offset.x += (pointer.x - offset.x) * .08;
  offset.y += (pointer.y - offset.y) * .08;
  paint();
  frame = requestAnimationFrame(tick);
}

function syncMotion() {
  const stopped = paused || reducedMotion.matches;
  button.hidden = reducedMotion.matches;
  button.textContent = paused ? 'Resume motion' : 'Pause motion';

  if (stopped || !visible || document.hidden) {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = null;
    if (reducedMotion.matches) {
      offset.x = offset.y = 0;
      paint();
    }
  } else if (!frame) {
    frame = requestAnimationFrame(tick);
  }
}

if (context) {
  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1, 2);
    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    paint();
  }

  resize();
  new ResizeObserver(resize).observe(hero);
  hero.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || paused || reducedMotion.matches) return;
    const bounds = hero.getBoundingClientRect();
    pointer.x = ((event.clientX - bounds.left) / bounds.width - .5) * 64;
    pointer.y = ((event.clientY - bounds.top) / bounds.height - .5) * 48;
  });
  hero.addEventListener('pointerleave', () => { pointer.x = pointer.y = 0; });
  button.addEventListener('click', () => {
    paused = !paused;
    syncMotion();
  });
  reducedMotion.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  syncMotion();
}

if ('IntersectionObserver' in window) {
  if (context) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncMotion();
    }).observe(hero);
  }

  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove('is-pending');
      revealObserver.unobserve(entry.target);
    }
  }, { threshold: .08 });
  document.querySelectorAll('.reveal').forEach(element => {
    element.classList.add('is-pending');
    revealObserver.observe(element);
  });
}
