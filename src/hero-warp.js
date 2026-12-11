const banner = document.querySelector('.hero-banner');
const cursor = banner.querySelector('.hero-cursor');
const preview = banner.querySelector('.feature-image');
const effects = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');

const lens = document.createElement('div');
lens.className = 'feature-warp';
lens.setAttribute('aria-hidden', 'true');

let pendingFrame = 0;
let pointer;

function draw() {
  pendingFrame = 0;
  const bannerBounds = banner.getBoundingClientRect();
  const previewBounds = preview.getBoundingClientRect();
  const x = pointer.clientX - previewBounds.left;
  const y = pointer.clientY - previewBounds.top;

  cursor.style.setProperty('--x', pointer.clientX - bannerBounds.left + 'px');
  cursor.style.setProperty('--y', pointer.clientY - bannerBounds.top + 'px');
  banner.classList.add('has-cursor');

  const overPreview = x >= 0 && x <= previewBounds.width && y >= 0 && y <= previewBounds.height;
  if (overPreview && !lens.firstChild) {
    const image = preview.querySelector('img').cloneNode();
    image.alt = '';
    image.removeAttribute('fetchpriority');
    lens.append(image);
    preview.append(lens);
  }

  preview.classList.toggle('is-warping', overPreview);
  if (overPreview) {
    lens.style.setProperty('--x', x + 'px');
    lens.style.setProperty('--y', y + 'px');
  }
}

function clear() {
  cancelAnimationFrame(pendingFrame);
  pendingFrame = 0;
  banner.classList.remove('has-cursor');
  preview.classList.remove('is-warping');
}

banner.addEventListener('pointermove', event => {
  if (!effects.matches || event.pointerType !== 'mouse') return;
  pointer = event;
  if (!pendingFrame) pendingFrame = requestAnimationFrame(draw);
}, { passive: true });

banner.addEventListener('pointerleave', clear);
banner.addEventListener('pointercancel', clear);
effects.addEventListener('change', clear);
