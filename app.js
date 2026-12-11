const concepts = [
  ['still-form', 'Still Form', 'Portfolio', 'Objects for slower days.', '#e9e1fc', '#35214d', '44% 56% 40% 60%', 'a ceramics studio', 'a project gallery and a commissions form'],
  ['ledger', 'Ledger Lane', 'Product', 'Know where it goes.', '#f2ddae', '#412a16', '20%', 'an expense tracker for freelancers', 'a dashboard preview, feature list, and pricing'],
  ['highline', 'Highline Weekends', 'Travel', 'Take the long way.', '#cee2d2', '#183f37', '50%', 'a guided hiking company', 'a trip calendar, difficulty labels, and an inquiry form'],
  ['press', 'Small Press', 'Editorial', 'Stories worth keeping.', '#f3d7ce', '#572b2a', '10% 60% 25% 60%', 'an independent book publisher', 'a new releases shelf and a newsletter form'],
  ['afterlight', 'Afterlight', 'Portfolio', 'Stay for the light.', '#d5deef', '#28364f', '62% 38% 62% 38%', 'an architectural photographer', 'an image-led project index and a contact page'],
  ['common', 'Common Hours', 'Product', 'Work at your own pace.', '#e2e6aa', '#354020', '40% 20%', 'a scheduling tool for small teams', 'an onboarding walkthrough and a plan comparison']
].map(([id, name, category, headline, background, foreground, curve, subject, sections]) => ({
  id, name, category, headline, background, foreground, curve,
  prompt: 'Headline: ' + headline + '\n\nDesign a responsive website for ' + subject +
    '. Include ' + sections + '. Use a clear type hierarchy, generous spacing, and accessible controls. ' +
    'Use ' + background + ' for the feature panel and ' + foreground + ' for its text.'
}));

const byId = id => document.getElementById(id);
const saved = new Set();
try {
  const previous = JSON.parse(localStorage.getItem('draftroom.saved') || '[]');
  if (Array.isArray(previous)) previous.forEach(id => {
    if (concepts.some(concept => concept.id === id)) saved.add(id);
  });
} catch {}
let category = 'All';
let savedOnly = false;
let active;
const dialog = byId('detail');
const prompt = byId('prompt');

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}

function artwork(concept, headline = concept.headline) {
  const art = element('div', 'art');
  art.style.setProperty('--bg', concept.background);
  art.style.setProperty('--fg', concept.foreground);
  art.style.setProperty('--curve', concept.curve);
  art.append(element('span', '', concept.name), element('strong', '', headline));
  return art;
}

function updatePreview() {
  const headline = prompt.value.match(/^Headline:[ \t]*(.+)$/im)?.[1]?.trim();
  byId('preview').replaceChildren(artwork(active, headline || active.headline));
}

function showConcept(concept) {
  active = concept;
  byId('title').textContent = concept.name;
  byId('category').textContent = concept.category;
  prompt.value = concept.prompt;
  byId('status').textContent = '';
  updatePreview();
  dialog.showModal();
}

function render() {
  const query = byId('search').value.trim().toLowerCase();
  const visible = concepts.filter(concept =>
    (!savedOnly || saved.has(concept.id)) &&
    (category === 'All' || concept.category === category) &&
    [concept.name, concept.category, concept.prompt].some(value => value.toLowerCase().includes(query))
  );
  byId('count').textContent = saved.size;
  byId('saved').setAttribute('aria-pressed', savedOnly);
  byId('results').textContent = visible.length
    ? visible.length + (visible.length === 1 ? ' concept' : ' concepts')
    : savedOnly && !saved.size ? 'No saved concepts yet.' : 'No concepts match these filters.';
  byId('grid').replaceChildren(...visible.map(concept => {
    const card = element('article', 'card');
    const heading = element('div', 'card-head');
    const title = element('h3');
    const body = element('div');
    const open = element('button', 'open', concept.name);
    open.addEventListener('click', () => showConcept(concept));
    const bookmark = element('button', 'bookmark', 'Save');
    bookmark.id = 'save-' + concept.id;
    bookmark.setAttribute('aria-pressed', saved.has(concept.id));
    bookmark.setAttribute('aria-label', 'Save ' + concept.name);
    bookmark.addEventListener('click', () => {
      if (saved.has(concept.id)) saved.delete(concept.id);
      else saved.add(concept.id);
      try { localStorage.setItem('draftroom.saved', JSON.stringify([...saved])); } catch {}
      render();
      (byId(bookmark.id) || byId('saved')).focus();
    });
    title.append(open);
    body.append(title, element('p', '', concept.category));
    heading.append(body, bookmark);
    card.append(artwork(concept), heading);
    return card;
  }));
}

for (const label of ['All', ...new Set(concepts.map(concept => concept.category))]) {
  const filter = element('button', '', label);
  filter.setAttribute('aria-pressed', label === category);
  filter.addEventListener('click', () => {
    category = label;
    for (const button of byId('filters').children) {
      button.setAttribute('aria-pressed', button === filter);
    }
    render();
  });
  byId('filters').append(filter);
}

byId('search').addEventListener('input', render);
byId('saved').addEventListener('click', () => {
  savedOnly = !savedOnly;
  render();
  if (savedOnly) byId('library').scrollIntoView();
});
prompt.addEventListener('input', () => {
  byId('status').textContent = '';
  updatePreview();
});
byId('reset').addEventListener('click', () => {
  prompt.value = active.prompt;
  updatePreview();
  byId('status').textContent = 'Original prompt restored.';
});
byId('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(prompt.value);
    byId('status').textContent = 'Copied.';
  } catch {
    prompt.focus();
    prompt.select();
    byId('status').textContent = 'Prompt selected. Use your keyboard to copy.';
  }
});
render();
