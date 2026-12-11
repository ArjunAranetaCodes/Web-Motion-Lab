import * as THREE from './three.module.min.js';

const faces = [
  {name:'Mango', kind:'The curious cat', bg:'#bba0fa', fur:'#ffce59', trim:'#fb8c6b', shine:'#ffe68c'},
  {name:'Sprout', kind:'The daydreaming frog', bg:'#ffac9a', fur:'#bfe979', trim:'#7eb759', shine:'#dfefa3'},
  {name:'Bubbles', kind:'The bashful axolotl', bg:'#a8dbef', fur:'#f99bc2', trim:'#de5d9b', shine:'#ffc2d9'}
];
const ink = '#24182d';
const cream = '#fff7e5';
const byId = id => document.getElementById(id);
const stage = byId('stage');
const loop = byId('loop');
const next = byId('next');
const viewportPortal = byId('viewport-portal');
const selectors = [...document.querySelectorAll('[data-face]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,1000);
camera.position.z = 500;
let renderer;
try {
  renderer = new THREE.WebGLRenderer({alpha:true,antialias:true});
} catch (error) {
  byId('hint').textContent = 'WEBGL 2 IS REQUIRED';
  [stage,loop,next,...selectors].forEach(button => {button.disabled = true;});
  throw error;
}
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
byId('scene').append(renderer.domElement);

let layer = 0;
function group(parent,x=0,y=0) {
  const part = new THREE.Group();
  part.position.set(x,y,0);
  parent.add(part);
  return part;
}

function paint(parent,geometry,color) {
  const material = new THREE.MeshBasicMaterial({
    color,side:THREE.DoubleSide,depthTest:false,depthWrite:false,transparent:true
  });
  const mesh = new THREE.Mesh(geometry,material);
  mesh.renderOrder = ++layer;
  parent.add(mesh);
  return mesh;
}

// Coordinates follow illustration conventions, with positive y pointing down.
function shape(parent,color,commands) {
  const path = new THREE.Shape();
  path.moveTo(...commands[0]);
  for (const points of commands.slice(1)) {
    if (points.length === 6) path.bezierCurveTo(...points);
    else if (points.length === 4) path.quadraticCurveTo(...points);
    else path.lineTo(...points);
  }
  path.closePath();
  return paint(parent,new THREE.ShapeGeometry(path,28),color);
}

const circle = new THREE.CircleGeometry(1,56);
function oval(parent,x,y,rx,ry,color,angle=0) {
  const mesh = paint(parent,circle,color);
  mesh.position.set(x,y,0);
  mesh.scale.set(rx,ry,1);
  mesh.rotation.z = angle;
  return mesh;
}

function spark(parent,x,y,size) {
  const piece = group(parent,x,y);
  piece.scale.setScalar(size);
  shape(piece,cream,[[0,-1],[.15,-.16,.78,0],[.15,.16,0,1],[-.15,.16,-.78,0],[-.15,-.16,0,-1]]);
}

function drawFace(data,style) {
  const root = group(scene);
  root.scale.y = -1;
  for (let i=0;i<56;i++) {
    const a = i/56*Math.PI*2;
    oval(root,Math.cos(a)*235,Math.sin(a)*163,1.4,1.4,cream);
  }
  oval(root,0,156,125,14,ink).material.opacity = .14;
  for (const [x,y,size] of [[-218,-102,23],[222,76,19],[180,-132,12],[-188,104,12]]) spark(root,x,y,size);
  for (const [x,y] of [[-267,-27],[250,-74],[155,130],[-140,-131]]) oval(root,x,y,4,4,ink);

  const head = group(root);
  for (const side of [-1,1]) {
    if (style === 0) {
      const ear = group(head,side*89);
      ear.scale.x = side;
      shape(ear,ink,[[-56,-72],[-21,-99,10,-137,41,-145],[62,-146,66,-73,65,-16],[-56,-25]]);
      shape(ear,data.fur,[[-49,-70],[-18,-94,13,-131,41,-140],[55,-144,62,-82,60,-25],[-49,-26]]);
      shape(ear,data.trim,[[-18,-65],[12,-100,36,-111],[45,-104,49,-47],[-18,-53]]);
    } else if (style === 1) {
      oval(head,side*76,-73,57,54,ink);
      oval(head,side*76,-72,52,49,data.fur);
      oval(head,side*76-12,-101,16,6,data.shine,-.2);
    } else {
      const gills = group(head,side*107,-33);
      gills.scale.x = side;
      for (const [y,angle] of [[-47,-.58],[0,-.12],[47,.34]]) {
        const tuft = group(gills,23,y);
        tuft.rotation.z = angle;
        oval(tuft,20,0,63,19,ink);
        oval(tuft,20,0,58,14,data.trim);
        oval(tuft,50,-4,10,1.5,cream);
      }
    }
  }

  const silhouette = [[0,-100],[90,-103,166,-61,166,26],[167,106,86,133,0,134],[-90,134,-170,103,-169,26],[-169,-55,-96,-105,0,-100]];
  shape(head,ink,silhouette);
  shape(head,data.fur,silhouette).scale.set(.971,.953,1);
  shape(head,data.shine,[[-130,-35],[-107,-83,-42,-97,17,-92],[-37,-83,-77,-66,-117,-34],[-126,-29,-130,-35]]);

  for (const side of [-1,1]) {
    const x = side*55;
    const eye = group(head,x,-17);
    eye.rotation.z = side*(style === 0 ? .15 : -.1);
    const height = style === 0 ? 34 : 37;
    oval(eye,0,0,30,height,ink);
    oval(eye,0,0,26,height-4,cream);
    oval(eye,7,3,13,20,ink);
    oval(eye,3,-4,4,5,'#ffffff');
    if (style === 0) {
      shape(eye,ink,[[-29,-10],[-21,-42,4,-34],[21,-31,28,-10],[4,-19,-29,-10]]);
      oval(head,x+side*5,-64,17,4,ink,side*-.18);
    }
    oval(head,side*110,34,22,11,data.trim,side*-.12);
    if (style === 0) {
      for (const [cx,y,angle] of [[140,34,-.24],[142,51,.08],[131,66,.34]]) {
        oval(head,side*cx,y,18,1.7,ink,side*angle);
      }
    } else {
      for (const [cx,y] of [[100,33],[111,29],[121,36]]) oval(head,side*cx,y,2,2,ink);
    }
  }
  if (style === 0) oval(head,0,27,12,7,ink);
  if (style === 1) for (const x of [-8,8]) oval(head,x,26,2.5,3,ink);

  const mouth = group(head,0,69);
  oval(mouth,0,0,32,32,ink);
  const inside = group(mouth);
  shape(inside,cream,[[-20,-16],[-11,-29,11,-29,20,-16],[10,-12,-10,-12,-20,-16]]);
  shape(inside,'#ff839d',[[-21,17],[-15,8,-5,9,0,13],[6,9,15,8,21,17],[12,32,-12,32,-21,17]]);
  return {root,head,mouth,inside};
}

const drawings = faces.map(drawFace);
let current = 0;
let transition;
let scrollTarget = 0;
let scrollProgress = 0;
let previousFrame;
let touchY;
let suppressClickUntil = 0;
let autoplay = false;
let timer;
let viewWidth;
let viewHeight;
let frame;
const clamp = t => Math.min(1,Math.max(0,t));
const ease = t => t*t*(3-2*t);
const portalColor = new THREE.Color(ink);
const background = new THREE.Color();

function showIdentity() {
  const data = faces[current];
  byId('name').textContent = data.name;
  byId('kind').textContent = data.kind;
  byId('world').textContent = 'THE ' + data.name.toUpperCase() + ' WORLD';
  byId('index').textContent = String(current+1).padStart(2,'0') + ' / 03';
  byId('swatch').style.background = data.fur;
  stage.style.backgroundColor = data.bg;
  stage.setAttribute('aria-label','Open ' + data.name + '’s mouth');
  selectors.forEach((button,i) => {
    if(i === current) button.setAttribute('aria-current','true');
    else button.removeAttribute('aria-current');
  });
}

function resize() {
  const {clientWidth:width,clientHeight:height} = stage;
  if(!width || !height) return;
  const unit = Math.min(width/555,height/385);
  viewWidth = width/unit;
  viewHeight = height/unit;
  camera.left = -viewWidth/2;
  camera.right = viewWidth/2;
  camera.top = viewHeight/2;
  camera.bottom = -viewHeight/2;
  camera.updateProjectionMatrix();
  renderer.setSize(width,height,false);
}
new ResizeObserver(resize).observe(stage);

function schedule() {
  clearTimeout(timer);
  if(autoplay && scrollTarget === 0) timer = setTimeout(() => open(),2400);
}

function open(target=(current+1)%faces.length) {
  if(transition || target === current) return;
  clearTimeout(timer);
  if(reduced.matches) {
    current = target;
    showIdentity();
    schedule();
    return;
  }
  stage.setAttribute('aria-busy','true');
  transition = {target,start:performance.now(),openingFrom:scrollProgress,switched:false};
  scrollTarget = 0;
  scrollProgress = 0;
}

function growBy(pixels) {
  if (transition) return;
  clearTimeout(timer);
  scrollTarget = clamp(scrollTarget + pixels/660);
  if (reduced.matches && scrollTarget === 1) {
    scrollTarget = 0;
    open();
  } else if (scrollTarget === 0) {
    schedule();
  }
}

function render(now) {
  frame = requestAnimationFrame(render);
  const elapsed = Math.min(now-(previousFrame ?? now),50);
  previousFrame = now;
  let scale = 1;
  let stretch = 1;
  let details = 1;
  let reveal = 1;
  let portal = false;
  let viewportFade = 0;
  let clipPath = 'none';
  let opening = 0;
  const motion = reduced.matches ? 0 : Math.sin(now*.0024)*4;

  if (transition) {
    const age = now-transition.start;
    if (age < 820) {
      opening = transition.openingFrom + (1-transition.openingFrom)*clamp(age/820);
    } else {
      if (!transition.switched) {
        current = transition.target;
        showIdentity();
        transition.switched = true;
      }
      const p = clamp((age-820)/620);
      scale = .16 + .84*(1-Math.pow(1-p,3));
      reveal = ease(clamp(p*1.38));
      portal = reveal < .34;
      viewportFade = 1-ease(clamp(p/.76));
      if (p === 1) {
        transition = undefined;
        stage.removeAttribute('aria-busy');
        schedule();
      }
    }
  } else if (!reduced.matches && (scrollTarget || scrollProgress)) {
    scrollProgress += (scrollTarget-scrollProgress)*(1-Math.exp(-elapsed/52));
    if (Math.abs(scrollTarget-scrollProgress) < .006) scrollProgress = scrollTarget;
    opening = scrollProgress;
    if (opening === 1) {
      open();
      transition.start -= 820;
    }
  }

  if (opening > 0) {
    const bounds = stage.getBoundingClientRect();
    const unit = bounds.width/viewWidth;
    const x = bounds.left + bounds.width/2;
    const y = bounds.top + bounds.height/2 + (69+motion)*unit;
    const farX = Math.max(Math.abs(x),Math.abs(innerWidth-x));
    const farY = Math.max(Math.abs(y),Math.abs(innerHeight-y));
    const initialRadius = 32*unit;
    const radius = initialRadius + (Math.hypot(farX,farY)+2-initialRadius)*Math.pow(opening,1.8);
    stretch = radius/initialRadius;
    const stageEdge = Math.min(bounds.width/2,y-bounds.top,bounds.bottom-y);
    details = 1-ease(clamp((radius-initialRadius)/Math.max(1,stageEdge-initialRadius)));
    const edge = stageEdge-1;
    if (radius >= edge) {
      clipPath = 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)';
      viewportFade = 1;
    }
    portal = radius > bounds.width*.45;
  }
  drawings.forEach((drawing,i) => { drawing.root.visible = i === current; });
  const drawing = drawings[current];
  drawing.root.scale.set(scale,-scale,1);
  drawing.head.position.y = motion;
  drawing.mouth.scale.set(stretch,stretch,1);
  drawing.inside.visible = details > 0;
  drawing.inside.children.forEach(mesh => { mesh.material.opacity = details; });
  if(reveal < 1) {
    background.set(faces[current].bg);
    renderer.setClearColor(background.lerp(portalColor,1-reveal),1-reveal);
    drawing.root.visible = reveal > .065;
  } else {
    renderer.setClearColor(portalColor,0);
  }
  stage.classList.toggle('portal',portal);
  viewportPortal.style.clipPath = clipPath;
  viewportPortal.style.opacity = viewportFade;
  renderer.render(scene,camera);
}

window.addEventListener('wheel',event => {
  if (event.ctrlKey || event.metaKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  const bounds = stage.getBoundingClientRect();
  const visibleHeight = Math.min(bounds.bottom,innerHeight)-Math.max(bounds.top,0);
  if (visibleHeight < Math.min(bounds.height,innerHeight)*.65) return;
  if (event.deltaY < 0 && !scrollTarget && !transition) return;
  if (!event.cancelable || event.deltaY === 0) return;
  event.preventDefault();
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
  growBy(event.deltaY*unit);
},{passive:false});

stage.addEventListener('pointerdown',event => {
  if (event.pointerType === 'touch' && event.isPrimary) touchY = event.clientY;
});
stage.addEventListener('pointermove',event => {
  if (event.pointerType !== 'touch' || !event.isPrimary || touchY === undefined) return;
  const delta = touchY-event.clientY;
  if (Math.abs(delta) < 3) return;
  growBy(delta*2);
  touchY = event.clientY;
  suppressClickUntil = performance.now()+350;
});
for (const type of ['pointerup','pointercancel']) {
  stage.addEventListener(type,() => {touchY = undefined;});
}
stage.addEventListener('click',() => {
  if (performance.now() >= suppressClickUntil) open();
});
next.addEventListener('click',() => open());
selectors.forEach(button => button.addEventListener('click',() => open(Number(button.dataset.face))));
loop.addEventListener('click',() => {
  autoplay = !autoplay;
  loop.setAttribute('aria-pressed',String(autoplay));
  loop.lastChild.textContent = autoplay ? ' Pause' : ' Auto play';
  schedule();
});
document.addEventListener('keydown',event => {
  if(event.code !== 'Space' || event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
    event.target.closest('a,button,input,textarea,select,[contenteditable]')) return;
  event.preventDefault();
  open();
});
renderer.domElement.addEventListener('webglcontextlost',event => {
  event.preventDefault();
  cancelAnimationFrame(frame);
  viewportPortal.style.opacity = 0;
  byId('hint').textContent = 'RECONNECTING WEBGL';
});
renderer.domElement.addEventListener('webglcontextrestored',() => {
  byId('hint').textContent = 'SCROLL TO OPEN';
  frame = requestAnimationFrame(render);
});
resize();
showIdentity();
frame = requestAnimationFrame(render);




