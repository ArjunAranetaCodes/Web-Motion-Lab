import { inject } from '@vercel/analytics';
import './style.css';
import './hero-warp.js';

inject();

const projects = [
  ['SONORA', 'sonora', 'sites/sonora/dist/index.html', '3D & WebGL', 'Explore folding headphones, reveal the suspended driver and try three finishes.'],
  ['Forma 65', 'forma-65', 'sites/forma-65/dist/index.html', '3D & WebGL', 'Scroll through the layers of a mechanical keyboard and try three finishes.'],
  ['LUMEN', 'lumen', 'sites/lumen/dist/index.html', '3D & WebGL', 'Explore a digital camera lens in motion and choose from three finishes.'],
  ['Vesper', 'mechanical-flower', 'sites/mechanical-flower/dist/index.html', '3D & WebGL', 'Scroll to unfold 27 titanium petals around a luminous core.'],
  ['Folded Earth', 'architectural-pavilion', 'sites/architectural-pavilion/dist/index.html', '3D & WebGL', 'Watch 204 timber ribs rise and curve into a pavilion.'],
  ['Flux — Curl Noise', 'curl-noise', 'sites/curl-noise/dist/index.html', '3D & WebGL', 'Bend luminous strands with your cursor and tune the speed and turbulence of three flow fields.'],
  ['Ferrule', 'ferrule-fountain-pen', 'sites/ferrule-fountain-pen/dist/index.html', '3D & WebGL', 'A rotating fountain pen that comes apart as you scroll.'],
  ['Veyra', 'veyra', 'sites/veyra/dist/index.html', '3D & WebGL', 'Scroll to morph six holographic sculptures and drag to rotate them.'],
  ['The Last Train', 'last-train', 'sites/last-train/dist/index.html', '3D & WebGL', 'A scroll-driven night train through five nature photographs.', 'sites/last-train/dist/photos/aurora-lake.jpg'],
  ['Noctilux', 'noctilux', 'sites/noctilux/dist/index.html', '3D & WebGL', 'A descent through a torchlit arcade and a violet portal.'],
  ['Second Floor', 'second-floor', 'templates/second-floor/index.html', 'Motion', 'A dance studio with scene wipes and a cursor ribbon.'],
  ['Still Air', 'still-air', 'templates/still-air/index.html', '3D & WebGL', 'A scroll-driven fragrance study with a glass bottle and layered botanical cutouts.', 'templates/still-air/bottle.jpg'],
  ['Jacket Orbit', 'jacket-orbit', 'sites/jacket-orbit/dist/index.html', 'Motion', 'An interactive outerwear study with a scroll-led product reveal.'],
  ['Tidelane Residences', 'tidelane-residences', 'tidelane-residences/index.html', 'Motion', 'A coastal architecture tour with scroll-driven camera moves.'],
  ['Paper Houses', 'paper-houses', 'sites/paper-houses/dist/index.html', '3D & WebGL', 'Folded paper forms lead into a set of architectural scenes.'],
  ['Roofline', 'roofline', 'sites/roofline/dist/index.html', '3D & WebGL', 'Rotate a miniature city to see rainfall, standing water, and runoff moving toward roof drains.'],
  ['Kinetic Studio', 'kinetic-studio', 'templates/kinetic-studio/index.html', 'Motion', 'A studio homepage built around expressive typography and wave motion.'],
  ['Courtyard House', 'courtyard-house', 'sites/courtyard-house/dist/index.html', '3D & WebGL', 'Explore an architectural plan and its spatial model.'],
  ['Hinge Fold Study', 'hinge-fold-study', 'sites/hinge-fold-study/dist/index.html', '3D & WebGL', 'Four textured planes become a study in folding and light.'],
  ['Alpine Laptop Tour', 'alpine-laptop-tour', 'alpine-laptop-tour/index.html', 'Motion', 'A laptop reveal introduces a field guide to the Dolomites.'],
  ['Still Object', 'still-object', 'still-object/dist/index.html', '3D & WebGL', 'An interactive study of a dinner plate, its form and material.'],
  ['Mouthworld', 'mouthworld', 'sites/mouthworld/dist/index.html', 'Play', 'A character-driven experiment in playful web interaction.'],
  ['Lantern Drift', 'lantern-drift', 'lantern-drift/index.html', 'Play', 'A browser game set on a grid of shifting light.'],
  ['Draftroom', 'draftroom', 'draftroom.html', 'Prompts', 'Browse website concepts and tailor prompts for your AI builder.'],
];

const sourceRepository = 'https://github.com/ArjunAranetaCodes/Web-Motion-Lab';
const categories = ['All projects', '3D & WebGL', 'Motion', 'Play'];
const grid = document.querySelector('#projects');
const filters = document.querySelector('.filters');
const search = document.querySelector('#search');
const count = document.querySelector('#count');
const empty = document.querySelector('#empty');
let activeCategory = categories[0];

function render() {
  const query = search.value.trim().toLowerCase();
  const visible = projects.filter(([title, , , category, description]) =>
    (activeCategory === categories[0] || category === activeCategory) &&
    [title, category, description].join(' ').toLowerCase().includes(query),
  );

  grid.innerHTML = visible.map(([title, slug, entry, category, description, preview = `screenshots/${slug}.jpg`]) => {
    const sourceFolder = entry.replace(/(?:\/dist)?\/index\.html$/, '');
    const source = entry === 'draftroom.html'
      ? sourceRepository
      : `${sourceRepository}/tree/main/${sourceFolder}`;

    return `
      <article class="project">
        <a href="./${entry}" aria-label="Open ${title}">
          <div class="project-image"><img src="./${preview}" alt="" width="1440" height="900" loading="lazy"></div>
          <div class="project-copy">
            <span class="category">${category}</span>
            <h3>${title}</h3>
            <p>${description}</p>
          </div>
        </a>
        <div class="project-actions">
          <a class="project-demo" href="./${entry}" aria-label="Open ${title} demo">Demo</a>
          <a href="${source}" target="_blank" rel="noopener" aria-label="Open ${title} source on GitHub in a new tab">Source</a>
        </div>
      </article>
    `;
  }).join('');
  count.textContent = `${visible.length} ${visible.length === 1 ? 'project' : 'projects'}`;
  empty.hidden = visible.length > 0;
}

for (const category of categories) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = category;
  button.setAttribute('aria-pressed', String(category === activeCategory));
  button.addEventListener('click', () => {
    activeCategory = category;
    for (const filter of filters.children) {
      filter.setAttribute('aria-pressed', String(filter === button));
    }
    render();
  });
  filters.append(button);
}

search.addEventListener('input', render);
render();
