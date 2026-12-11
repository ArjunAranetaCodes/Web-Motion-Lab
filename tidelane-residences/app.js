const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const story = document.querySelector('.story');
const stage = story.querySelector('.stage');
const island = story.querySelector('.coast-image');
const orbitFrames = [...island.querySelectorAll('.orbit-frame')];
const orbitBlur = story.querySelector('#orbit-blur');
const facadeBlur = story.querySelector('#facade-blur');
const wideFront = story.querySelector('.wide-front-scene');
const building = story.querySelector('.building-scene');
const reception = story.querySelector('.reception-image');
const receptionIndex = 3;
const chapterButtons = [...story.querySelectorAll('[data-chapter]')];
const buildingIndex = 1;
const closeFacadeStart = 1.31;
const arrivalIndex = 2;
const title = story.querySelector('h1');
const chapterTitle = story.querySelector('.chapter-title');
const chapterCopy = story.querySelector('.chapter-copy');
const progressBar = story.querySelector('.progress i');
const chapters = [
  ['', 'Oceanfront residences shaped by the shoreline.'],
  ['Built around the view.', 'Follow the path to the entrance.'],
  ['Step inside.', 'Scroll to open the lobby doors.'],
  ['Welcome to Tidelane.', 'Our reception team is here to greet you.'],
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
let currentChapter = -1;
let framePending = false;

function renderTour() {
  framePending = false;
  const travel = Math.max(1, story.offsetHeight - stage.offsetHeight);
  const progress = clamp(-story.getBoundingClientRect().top / travel, 0, 1);
  const position = progress * chapters.length;
  const index = Math.min(Math.floor(position), chapters.length - 1);
  island.style.opacity = index === 0 ? '1' : '0';
  const showWideFront = index === buildingIndex && position < closeFacadeStart;
  wideFront.style.opacity = showWideFront ? '1' : '0';
  building.style.opacity = position >= closeFacadeStart && index < receptionIndex ? '1' : '0';
  reception.style.opacity = index === receptionIndex ? '1' : '0';

  const flyIn = reducedMotion.matches ? 0 : clamp((position - .17) / .74, 0, 1);
  const flight = flyIn * flyIn * (3 - 2 * flyIn);
  if (index === 0) {
    const orbit = flight * (orbitFrames.length - 1);
    const frameIndex = Math.floor(orbit);
    const fraction = orbit - frameIndex;
    const mix = clamp((fraction - .63) / .37, 0, 1);
    const blend = mix * mix * (3 - 2 * mix);
    const smear = Math.sin(Math.PI * mix);
    island.classList.toggle('is-turning', smear > .015);
    orbitBlur.setAttribute('stdDeviation', (smear * 8).toFixed(2) + ' ' + (smear * .8).toFixed(2));
    orbitFrames.forEach((frame, i) => {
      const outgoing = i === frameIndex;
      const incoming = i === frameIndex + 1;
      const pan = outgoing ? -3.2 * blend : incoming ? 3.2 * (1 - blend) : 0;
      frame.style.opacity = outgoing ? '1' : incoming ? String(blend) : '0';
      frame.style.setProperty('--orbit-pan', pan + '%');
      frame.style.setProperty('--angle-progress', String(outgoing ? fraction : 0));
    });
  }

  const widePush = reducedMotion.matches ? 0 : clamp((position - buildingIndex) / (closeFacadeStart - buildingIndex), 0, 1);
  wideFront.style.setProperty('--wide-push', String(widePush * widePush * (3 - 2 * widePush)));
  const approach = clamp((position - closeFacadeStart) / (arrivalIndex - closeFacadeStart), 0, 1);
  const camera = reducedMotion.matches ? Number(index >= arrivalIndex) : approach * approach * (3 - 2 * approach);
  const closeup = reducedMotion.matches ? 0 : clamp((position - arrivalIndex - .43) / .57, 0, 1);
  const cameraPush = closeup * closeup * (3 - 2 * closeup);
  building.style.setProperty('--approach', String(camera));
  building.style.setProperty('--door-push', String(cameraPush));
  const orbitDip = clamp(1 - Math.abs(position - buildingIndex) / .07, 0, 1);
  const buildingDip = clamp(1 - Math.abs(position - closeFacadeStart) / .065, 0, 1);
  const receptionDip = clamp(1 - Math.abs(position - receptionIndex) / .18, 0, 1);
  const horizontalSmear = reducedMotion.matches ? 0 : orbitDip * orbitDip;
  const forwardSmear = reducedMotion.matches ? 0 : buildingDip * buildingDip;
  const handoff = Math.max(horizontalSmear, forwardSmear);
  stage.classList.toggle('is-handoff', handoff > .02);
  facadeBlur.setAttribute('stdDeviation', (horizontalSmear * 17 + forwardSmear * 10).toFixed(2) + ' ' + (horizontalSmear * 2 + forwardSmear * 8).toFixed(2));
  stage.style.setProperty('--handoff', String(handoff));
  const darkness = reducedMotion.matches ? 0 : Math.max(handoff * .16, receptionDip);
  stage.style.setProperty('--scene-darkness', String(darkness));

  const doorTime = position - arrivalIndex;
  const doorPhase = clamp((doorTime - .08) / .35, 0, 1);
  const opening = reducedMotion.matches ? Number(doorPhase >= .5) : doorPhase * doorPhase * (3 - 2 * doorPhase);
  building.style.setProperty('--door-left', (-100 * opening) + '%');
  building.style.setProperty('--door-right', (100 * opening) + '%');
  progressBar.style.transform = 'scaleX(' + progress + ')';
  if (currentChapter === index) return;
  currentChapter = index;
  stage.classList.toggle('is-arrival', index === arrivalIndex);
  stage.classList.toggle('is-reception', index === chapters.length - 1);
  title.classList.toggle('tour-title-hidden', index !== 0);
  chapterTitle.hidden = index === 0;
  [chapterTitle.textContent, chapterCopy.textContent] = chapters[index];
  chapterButtons.forEach((button, i) => {
    if (i === index) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
}

function queueTour() {
  if (framePending) return;
  framePending = true;
  requestAnimationFrame(renderTour);
}

chapterButtons.forEach((button, index) => {
  button.addEventListener('click', () => {
    const travel = story.offsetHeight - stage.offsetHeight;
    window.scrollTo({
      top: window.scrollY + story.getBoundingClientRect().top + travel * (index ? (index + .06) / chapters.length : 0),
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
    });
  });
});

window.addEventListener('scroll', queueTour, { passive: true });
window.addEventListener('resize', queueTour);
reducedMotion.addEventListener('change', queueTour);
renderTour();

if ('IntersectionObserver' in window && !reducedMotion.matches) {
  document.documentElement.classList.add('motion');
  const reveals = new IntersectionObserver((entries, observer) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      target.classList.add('seen');
      observer.unobserve(target);
      target.querySelectorAll('[data-count]').forEach(counter => {
        const total = Number(counter.dataset.count);
        const start = performance.now();
        function tick(now) {
          const progress = Math.min(1, (now - start) / 850);
          counter.textContent = Math.round(total * (1 - (1 - progress) ** 3));
          if (progress < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    });
  }, { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(element => reveals.observe(element));
}

function setPressed(buttons, selected) {
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
}

const filters = [...document.querySelectorAll('[data-filter]')];
const cards = [...document.querySelectorAll('[data-type]')];
filters.forEach(button => button.addEventListener('click', () => {
  setPressed(filters, button);
  cards.forEach(card => {
    card.hidden = button.dataset.filter !== 'all' && card.dataset.type !== button.dataset.filter;
  });
  document.querySelector('#filter-status').textContent = cards.filter(card => !card.hidden).length + ' homes shown';
}));

const plans = {
  2: { name: 'The Cove', size: 118, beds: 2, baths: 2, walls: 'M52 151H195V54 M195 151V280 M52 219H195 M195 215H263V280', rooms: [[113,111,'Bedroom 1'],[112,191,'Bedroom 2'],[67,254,'Bath'],[303,142,'Living'],[306,224,'Kitchen']] },
  3: { name: 'The Headland', size: 176, beds: 3, baths: 3, walls: 'M52 139H205V54 M205 139V280 M52 208H205 M205 224H275V280 M282 54V115H387', rooms: [[117,106,'Bedroom 1'],[117,177,'Bedroom 2'],[118,248,'Bedroom 3'],[326,92,'Bath'],[304,170,'Living'],[331,245,'Kitchen']] },
  4: { name: 'The Horizon', size: 284, beds: 4, baths: 4, walls: 'M52 142H156V54 M52 214H156V142 M156 214V280 M285 54V280 M285 143H387 M285 212H387', rooms: [[103,110,'Bedroom 1'],[104,181,'Bedroom 2'],[101,253,'Kitchen'],[222,159,'Living'],[336,107,'Bedroom 3'],[336,181,'Bedroom 4'],[336,246,'Bath']] },
};
const planButtons = [...document.querySelectorAll('[data-plan]')];
const drawing = document.querySelector('#drawing');
function showPlan(key) {
  const plan = plans[key];
  setPressed(planButtons, planButtons.find(button => button.dataset.plan === key));
  document.querySelector('#plan-name').textContent = plan.name;
  document.querySelector('#plan-copy').textContent = plan.size + ' m² · ' + plan.beds + ' bedrooms · ' + plan.baths + ' bathrooms';
  document.querySelector('#viewing select').value = plan.name;
  drawing.setAttribute('aria-label', 'Illustrative floor plan for ' + plan.name);
  drawing.innerHTML = '<g class="drawing"><path pathLength="1" d="M52 54H387V280H52Z M52 54V20H387V54"/><path pathLength="1" d="' + plan.walls + '"/><text x="220" y="42" text-anchor="middle">Ocean terrace</text>' +
    plan.rooms.map(([x, y, label]) => '<text x="' + x + '" y="' + y + '" text-anchor="middle">' + label + '</text>').join('') + '</g>';
}
planButtons.forEach(button => button.addEventListener('click', () => showPlan(button.dataset.plan)));
document.querySelectorAll('[data-plan-go]').forEach(button => button.addEventListener('click', () => {
  const key = button.dataset.planGo;
  showPlan(key);
  document.querySelector('#plans').scrollIntoView();
  planButtons.find(planButton => planButton.dataset.plan === key).focus({ preventScroll: true });
}));
showPlan('2');

const placeButtons = [...document.querySelectorAll('[data-place]')];
const places = [
  { x: 346, y: 96, caption: 'Shelter Beach · 4 min walk', route: 'M222 168Q272 117 346 96' },
  { x: 300, y: 230, caption: 'Headland Track · 8 min walk', route: 'M222 168Q261 171 300 230' },
  { x: 226, y: 282, caption: 'Village Marina · 12 min walk', route: 'M222 168Q169 210 226 282' },
];
function showPlace(index) {
  setPressed(placeButtons, placeButtons[index]);
  const place = places[index];
  const marker = document.querySelector('#map-marker');
  marker.setAttribute('cx', place.x);
  marker.setAttribute('cy', place.y);
  document.querySelector('#map-route').setAttribute('d', place.route);
  document.querySelector('#place-caption').textContent = place.caption;
}
placeButtons.forEach((button, index) => button.addEventListener('click', () => showPlace(index)));
showPlace(0);

const viewing = document.querySelector('#viewing');
viewing.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(viewing);
  document.querySelector('#form-status').textContent = 'Viewing enquiry preview for ' + data.get('residence') + ' · ' + data.get('name').trim() + ' · ' + data.get('email');
});


















