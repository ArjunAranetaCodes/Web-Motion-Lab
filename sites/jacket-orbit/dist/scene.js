const jackets = [
  {name:'Utility Jacket', fabric:'Olive twill', color:'#61654c', copy:'A cropped silhouette with sculpted shoulders and folded utility pockets.'},
  {name:'Sculpted Puffer', fabric:'Oxblood nylon', color:'#653238', copy:'Wide quilted channels give this cropped puffer its shape.'},
  {name:'Satin Bomber', fabric:'Ink navy satin', color:'#262e40', copy:'A restrained flight silhouette in subtly lustrous navy satin.'},
  {name:'Suede Zip Jacket', fabric:'Tobacco suede', color:'#906547', copy:'A clean collar and covered pockets let the warm suede take focus.'},
  {name:'Hooded Shell', fabric:'Limestone technical weave', color:'#c8c6b9', copy:'A pale technical shell with a sculpted hood and concealed fastenings.'}
];
const $ = id => document.getElementById(id);
const stage = document.querySelector('.stage');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let target = 0, current = 0, selected = -1, fallbackImage;
const artwork = ['olive','oxblood','navy','tobacco','limestone'].map(name => './jackets/' + name + '.png');
const themes = ['#484f2e','#572c39','#2b3a57','#60432c','#555c53'];
const wrap = index => ((index % jackets.length) + jackets.length) % jackets.length;
function select(index) {
  const position = Math.round(target);
  const distance = wrap(index - position + 2) - 2;
  target = position + distance;
  show(wrap(index));
}
function show(index) {
  if (selected === index) return;
  selected = index;
  const jacket = jackets[index];
  $('name').textContent = jacket.name;
  $('material').textContent = jacket.fabric.toUpperCase();
  $('description').textContent = jacket.copy;
  $('count').textContent = String(index + 1).padStart(2,'0') + ' / ' + String(jackets.length).padStart(2,'0');
  stage.style.setProperty('--theme', themes[index]);
  if (fallbackImage) fallbackImage.src = artwork[index];
  updatePanels(jacket);
}
$('prev').onclick = () => select(selected - 1);
$('next').onclick = () => select(selected + 1);
const panels = $('jacket-panels');
const focusedJacket = $('focused-jacket');
let focusDissolve;
const detailsToggle = $('details-toggle');
const cartKey = 'outerform-cart';
let cart = {};
try {
  const saved = JSON.parse(localStorage.getItem(cartKey));
  for (const {name} of jackets) {
    if (Number.isSafeInteger(saved?.[name]) && saved[name] > 0) cart[name] = saved[name];
  }
} catch {
  // The cart works for this visit when browser storage is unavailable.
}

function updatePanels(jacket) {
  focusedJacket.src = artwork[selected];
  focusDissolve?.cancel();
  if (!panels.inert && !motion.matches) {
    focusDissolve = focusedJacket.animate([
      {opacity:.12, filter:'blur(12px)'},
      {opacity:1, filter:'blur(0)'}
    ], {duration:440, easing:'ease-out'});
  }
  $('detail-name').textContent = jacket.name;
  $('detail-material').textContent = jacket.fabric;
  $('detail-description').textContent = jacket.copy;
  $('cart-feedback').textContent = '';
}

function updateCartCount() {
  const total = Object.values(cart).reduce((sum, quantity) => sum + quantity,0);
  $('cart-count').textContent = total ? total + (total === 1 ? ' item in cart' : ' items in cart') : 'Cart is empty';
}

function setDetails(open) {
  if (!open && panels.contains(document.activeElement)) detailsToggle.focus({preventScroll:true});
  if (!open) focusDissolve?.cancel();
  stage.classList.toggle('has-details',open);
  panels.inert = !open;
  detailsToggle.setAttribute('aria-expanded',String(open));
  if (open) $('detail-name').focus({preventScroll:true});
}

detailsToggle.onclick = () => setDetails(panels.inert);
$('close-details').onclick = () => setDetails(false);
$('add-jacket').onclick = () => {
  const {name} = jackets[selected];
  const quantity = (cart[name] ?? 0) + 1;
  cart[name] = quantity;
  try {
    localStorage.setItem(cartKey,JSON.stringify(cart));
  } catch {
    // Keep the current cart in memory.
  }
  updateCartCount();
  $('cart-feedback').textContent = name + ' added · ' + quantity + ' in cart';
};
addEventListener('keydown',event => {
  if (event.key === 'Escape' && !panels.inert) setDetails(false);
});
updateCartCount();

show(0);
const viewport = $('viewport');
let detailAnimations = [];
let wheelDistance = 0;
let lastWheelTime = -Infinity;
let lastWheelSelection = -Infinity;
stage.addEventListener('wheel', event => {
  if (event.ctrlKey || event.metaKey) return;
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
  const delta = (Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX) * unit;
  if (!delta) return;
  const {scrollHeight, clientHeight} = document.documentElement;
  if (scrollHeight <= clientHeight + 1) event.preventDefault();

  const now = event.timeStamp;
  if (now - lastWheelTime > 160 || Math.sign(wheelDistance) !== Math.sign(delta)) {
    wheelDistance = 0;
  }
  lastWheelTime = now;
  if (now - lastWheelSelection < 260) return;

  wheelDistance += delta;
  if (Math.abs(wheelDistance) < 40) return;
  select(selected + Math.sign(wheelDistance));
  stage.classList.add('is-scrolled');
  detailAnimations.forEach(animation => animation.cancel());
  if (!motion.matches) {
    const panels = [stage.querySelector('.product-identity'), $('description')];
    detailAnimations = panels.flatMap((panel,index) => {
      const side = index ? 1 : -1;
      const delay = index * 85;
      const streak = stage.querySelector(index ? '.side-streak-right' : '.side-streak-left');
      return [
        panel.animate([
          {opacity:0, transform:'translate(' + side * 3.5 + 'rem, -1.8rem)', clipPath:'inset(0 0 100% 0)'},
          {opacity:1, transform:'translate(' + side * -.24 + 'rem, 0)', clipPath:'inset(0 0 0 0)', offset:.72},
          {opacity:1, transform:'none', clipPath:'inset(0 0 0 0)'}
        ], {duration:540, delay, easing:'cubic-bezier(.16,1,.3,1)', fill:'backwards'}),
        streak.animate([
          {opacity:0, transform:'scaleX(.06)'},
          {opacity:1, transform:'scaleX(1)', offset:.28},
          {opacity:.45, transform:'scaleX(.85)', offset:.67},
          {opacity:0, transform:'scaleX(.14)'}
        ], {duration:760, delay, easing:'ease-out'})
      ];
    });
  }
  lastWheelSelection = now;
  wheelDistance = 0;
}, {passive:false});

const cursor = $('cursor-effects');
const cursorPulse = cursor.querySelector('b');
let pulse;
function moveCursor(event) {
  if (motion.matches || !event.isPrimary || event.pointerType !== 'mouse') return;
  cursor.style.transform = 'translate3d(' + event.clientX + 'px,' + event.clientY + 'px,0)';
  cursor.classList.add('is-visible');
  const interactive = event.target.closest('button,a') ||
    (viewport.contains(event.target) && viewport.style.cursor === 'pointer');
  cursor.classList.toggle('is-interactive', Boolean(interactive));
}
addEventListener('pointermove',moveCursor,{passive:true});
addEventListener('pointerdown',event => {
  if (motion.matches || !event.isPrimary || event.pointerType !== 'mouse' || event.button !== 0) return;
  moveCursor(event);
  pulse?.cancel();
  pulse = cursorPulse.animate([
    {opacity:.9, transform:'scale(.55)'},
    {opacity:0, transform:'scale(2.4)'}
  ], {duration:420,easing:'ease-out'});
});
const hideCursor = () => cursor.classList.remove('is-visible');
document.documentElement.addEventListener('pointerleave',hideCursor);
addEventListener('blur',hideCursor);
motion.addEventListener('change',hideCursor);

async function render() {
  const T = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  const renderer = new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.setClearColor(0,0);
  viewport.append(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(34,1,.1,80);
  const loader = new T.TextureLoader();
  const maps = await Promise.all(artwork.map(url => loader.loadAsync(url)));
  const plane = new T.PlaneGeometry(2.8,2.8);
  const ray = new T.Raycaster();
  const pointer = new T.Vector2();
  const models = maps.map((map, index) => {
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
    const jacket = new T.Mesh(plane,new T.MeshBasicMaterial({map,transparent:true,alphaTest:.025,depthWrite:false,toneMapped:false}));
    const mask = document.createElement('canvas');
    mask.width = mask.height = 96;
    const context = mask.getContext('2d');
    context.drawImage(map.image,0,0,96,96);
    jacket.userData = {index, mask:context.getImageData(0,0,96,96).data};
    scene.add(jacket);
    return jacket;
  });
  function jacketAt(event) {
    const bounds = renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1,
      1 - (event.clientY - bounds.top) / bounds.height * 2);
    ray.setFromCamera(pointer,camera);
    return ray.intersectObjects(models,false).find(({object,uv}) => {
      const x = Math.max(0,Math.min(95,Math.floor(uv.x * 96)));
      const y = Math.max(0,Math.min(95,Math.floor((1 - uv.y) * 96)));
      return object.userData.mask[(y * 96 + x) * 4 + 3] > 40;
    })?.object;
  }
  let drag;
  viewport.addEventListener('pointerdown',event => {
    if (event.button !== 0 || drag) return;
    drag = {id:event.pointerId,x:event.clientX,start:target,moved:false};
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove',event => {
    if (drag?.id !== event.pointerId) {
      viewport.style.cursor = jacketAt(event) ? 'pointer' : 'grab';
      return;
    }
    const dx = drag.x - event.clientX;
    drag.moved ||= Math.abs(dx) > 8;
    if (!drag.moved) return;
    target = drag.start + dx / 125;
    show(wrap(Math.round(target)));
  });
  viewport.addEventListener('pointerup',event => {
    if (drag?.id !== event.pointerId) return;
    if (drag.moved) target = Math.round(target);
    else {
      const jacket = jacketAt(event);
      if (jacket) {
        select(jacket.userData.index);
        setDetails(true);
      }
    }
    drag = undefined;
  });
  viewport.addEventListener('lostpointercapture',() => {
    if (!drag) return;
    target = Math.round(target);
    drag = undefined;
  });
  const radius=3.8, step=2*Math.PI/models.length;
  function size() {
    const {clientWidth:w,clientHeight:h}=viewport;
    const narrow=w/h<1;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    const distance=Math.max(14,8.6*h/w);
    camera.position.set(0,narrow?3.4:4.1,distance);
    camera.lookAt(0,0,0);
    camera.setViewOffset(w,h,-w*(narrow?0:.13),h*(narrow?-.03:.02),w,h);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(viewport);
  size();
  renderer.setAnimationLoop(() => {
    current=motion.matches?Math.round(target):T.MathUtils.lerp(current,target,.105);
    models.forEach((j,i) => {
      const angle=(i-current)*step;
      const front=(1+Math.cos(angle))/2;
      j.position.set(radius*Math.sin(angle), -.12+(.15*(1-front)),radius*Math.cos(angle));
      j.quaternion.copy(camera.quaternion);
      j.scale.setScalar(.77+.53*front**3);
    });
    renderer.render(scene,camera);
  });
}
render().catch(error => {
  console.error(error);
  viewport.classList.add('unavailable');
  fallbackImage = new Image();
  fallbackImage.alt = '';
  fallbackImage.onclick = () => setDetails(true);
  fallbackImage.src = artwork[selected];
  viewport.replaceChildren(fallbackImage);
  $('hint').textContent='Scroll or use the buttons to browse';
});









