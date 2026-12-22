import * as THREE from './three.module.min.js';
import {carriage,landscape} from './art.js';

const photoLinks = [...document.querySelectorAll('.photo-link')];
const stops = photoLinks.map(link => link.nextElementSibling.querySelector('h3').textContent);
const captions = photoLinks.map(link => link.nextElementSibling.querySelector('p').textContent);
const lastStop = stops.length-1;
const view = document.querySelector('#view');
const route = document.querySelector('.journey');
const screen = document.querySelector('.screen');
const intro = document.querySelector('#intro');
const destination = document.querySelector('#destination');
const destNumber = document.querySelector('#dest-number');
const destTitle = document.querySelector('#dest-title');
const destCaption = document.querySelector('#dest-caption');
const advance = document.querySelector('#advance');
const advanceLabel = document.querySelector('#advance-label');
const progress = document.querySelector('#progress');
const status = document.querySelector('#status');
const buttons = [...document.querySelectorAll('[data-stop]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const worlds = stops.map((_,index) => {
  const canvas = document.createElement('canvas');
  canvas.width = 1134;
  canvas.height = 702;
  canvas.getContext('2d').drawImage(landscape(index),0,0,canvas.width,canvas.height);
  return canvas;
});
const photoTextures = [];
const clamp = value => Math.min(1,Math.max(0,value));
const ease = value => {
  const t = clamp(value);
  return t*t*(3-2*t);
};

function texture(canvas) {
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 4;
  photoTextures.push(map);
  return map;
}

function createScene() {
  const renderer = new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  view.append(renderer.domElement);
  const uniforms = {
    size:{value:new THREE.Vector2()},
    centerY:{value:0},
    zoom:{value:1},
    pan:{value:0},
    train:{value:texture(carriage())},
    rain:{value:texture(worlds[0])},
    snow:{value:texture(worlds[1])},
    coast:{value:texture(worlds[2])},
    desert:{value:texture(worlds[3])},
    aurora:{value:texture(worlds[4])},
    time:{value:0}
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec2 uvScreen;
      void main() {
        uvScreen = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }
    `,
    fragmentShader:`
      varying vec2 uvScreen;
      uniform vec2 size;
      uniform float centerY;
      uniform float zoom;
      uniform float pan;
      uniform sampler2D train;
      uniform sampler2D rain;
      uniform sampler2D snow;
      uniform sampler2D coast;
      uniform sampler2D desert;
      uniform sampler2D aurora;
      uniform float time;

      float randomCell(vec2 cell) {
        return fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
      }

      float particles(vec2 uv, float density, vec2 flow, vec2 shape, float seed) {
        vec2 grid = uv*vec2(density,density*.72)-time*flow;
        grid.x += sin(grid.y*.31+seed)*.21;
        vec2 cell = floor(grid);
        float chance = randomCell(cell+seed);
        vec2 center = .19+.62*vec2(randomCell(cell+seed+39.),randomCell(cell.yx+seed+17.));
        vec2 distanceToCenter = fract(grid)-center;
        distanceToCenter.x -= distanceToCenter.y*flow.x*.13;
        float glow = 1.-smoothstep(.25,1.,length(distanceToCenter/shape));
        return glow*smoothstep(.54,.96,chance);
      }

      vec3 weather(vec2 uv, float world) {
        if (world < .5) {
          float rain = particles(uv,54.,vec2(-8.,-31.),vec2(.075,.32),4.);
          return rain*vec3(.30,.43,.52);
        }
        if (world < 1.5) {
          float snow = particles(uv,34.,vec2(.65,-2.8),vec2(.12,.12),12.);
          snow += .48*particles(uv,55.,vec2(-.32,-1.4),vec2(.10,.10),2.);
          return snow*vec3(.65,.74,.82);
        }
        if (world < 2.5) {
          float spray = particles(uv,43.,vec2(2.9,.6),vec2(.19,.06),6.);
          return spray*smoothstep(.53,.77,1.-uv.y)*vec3(.34,.54,.47);
        }
        if (world < 3.5) {
          float sparks = particles(uv,41.,vec2(2.5,3.9),vec2(.13,.14),11.);
          return sparks*mix(.35,1.,smoothstep(.3,.85,1.-uv.y))*vec3(.98,.43,.12);
        }
        float ice = particles(uv,40.,vec2(.7,1.25),vec2(.12,.12),17.);
        return ice*vec3(.24,.56,.51);
      }

      void main() {
        vec2 pixel = vec2(uvScreen.x,1.-uvScreen.y)*size;
        vec2 carriage = (pixel-vec2(size.x*.5,centerY))/zoom;
        carriage.x += pan;
        float windowIndex = floor((carriage.x+270.)/540.);
        float x = carriage.x-windowIndex*540.;
        float y = carriage.y + 225.;
        vec3 color = mix(vec3(.064,.072,.076),vec3(.19,.155,.129),1.-abs(uvScreen.y-.45));
        float streak = .5+.5*sin(pixel.x*.011 + pixel.y*.125);
        color += streak*.009;
        if (y >= 0. && y <= 490.) {
          vec2 glassUV = vec2(x/378.+.5, 1.-(y-108.)/234.);
          vec2 sampleUV = clamp(glassUV,0.,1.);
          vec3 world;
          float glassIndex = mod(windowIndex,5.);
          if(glassIndex < .5) world = texture2D(rain,sampleUV).rgb;
          else if(glassIndex < 1.5) world = texture2D(snow,sampleUV).rgb;
          else if(glassIndex < 2.5) world = texture2D(coast,sampleUV).rgb;
          else if(glassIndex < 3.5) world = texture2D(desert,sampleUV).rgb;
          else world = texture2D(aurora,sampleUV).rgb;

          float reflection = smoothstep(.53,.56,glassUV.x+glassUV.y*.47)
            * (1.-smoothstep(.57,.66,glassUV.x+glassUV.y*.47));
          world += vec3(.15,.11,.07)*reflection*(1.-smoothstep(1.1,2.5,zoom));
          vec4 frame = texture2D(train,vec2(x/540.+.5,1.-y/490.));
          if (frame.a < .999) world += weather(sampleUV,glassIndex)*mix(.77,.34,smoothstep(1.2,3.1,zoom));
          color = mix(world,frame.rgb,frame.a);
        } else {
          float shadow = min(abs(y),abs(y-490.));
          color *= .6 + .4*smoothstep(0.,48.,shadow);
        }
        gl_FragColor = vec4(color,1.);
      }
    `
  });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),material));
  const camera = new THREE.Camera();
  return ({width,height,unit,magnification,cameraY,pan,time}) => {
    if (uniforms.size.value.x !== width || uniforms.size.value.y !== height) {
      renderer.setSize(width,height,false);
      uniforms.size.value.set(width,height);
    }
    uniforms.centerY.value = cameraY;
    uniforms.zoom.value = unit*magnification;
    uniforms.pan.value = pan;
    uniforms.time.value = time;
    renderer.render(scene,camera);
  };
}

function createFallback() {
  view.replaceChildren(...worlds);
  worlds.forEach(canvas => canvas.classList.add('fallback'));
  return ({index,magnification}) => {
    worlds.forEach((canvas,i) => {
      canvas.hidden = i !== index;
      canvas.style.transform = 'scale(' + (1+(magnification-1)*.06) + ')';
    });
  };
}

let draw;
let animated = true;
try {
  draw = createScene();
} catch {
  draw = createFallback();
  animated = false;
}

let previousIndex = -1;
let frame = 0;
let currentStop = 0;
let inside = false;
const maxScroll = () => Math.max(1,route.offsetHeight-screen.offsetHeight);

function render(now = performance.now()) {
  frame = 0;
  const position = clamp(scrollY/maxScroll());
  const chapter = position*stops.length;
  const index = Math.min(lastStop,Math.floor(chapter));
  const phase = chapter-index;
  const width = screen.clientWidth;
  const height = screen.clientHeight;
  const unit = Math.max(.62,Math.min(1.34,width/1120,height/640));
  const enter = index === 0 ? .22 : .2;
  const approach = ease(phase/enter);
  let dive = ease((phase-enter)/.47);
  if (index < lastStop) dive *= 1-ease((phase-.77)/.23);
  const viewProgress = reduced.matches ? Number(dive >= .85) : dive;
  const startOffset = index === 0 ? 142 : 0;
  const pan = index === 0
    ? -startOffset*(1-approach)
    : (index-1+approach)*540;
  const windowCenter = height*(width < 620 ? .646 : .613);
  const full = Math.max(width/(unit*336),height/(unit*197))*1.04;
  const magnification = Math.pow(full,viewProgress);
  const cameraY = windowCenter+(height*.5-windowCenter)*viewProgress;
  draw({width,height,unit,magnification,cameraY,pan,index,time:reduced.matches ? 0 : now/1000});
  if (animated && !reduced.matches && scrollY < route.offsetHeight) requestRender();

  intro.style.opacity = 1-ease(phase/.32);
  intro.hidden = index !== 0;
  destination.style.opacity = ease((dive-.54)/.37);
  progress.style.transform = 'scaleX(' + position + ')';
  currentStop = index;
  inside = phase >= .65;
  const label = inside ? (index < lastStop ? 'Next window' : 'Back aboard') : 'Look inside';
  if (advanceLabel.textContent !== label) advanceLabel.textContent = label;
  if (previousIndex !== index) {
    buttons.forEach((button,i) => {
      if (i === index) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    });
    destNumber.textContent = 'Stop ' + String(index+1).padStart(2,'0');
    destTitle.textContent = stops[index];
    destCaption.textContent = captions[index];
    status.textContent = 'Stop ' + (index+1) + ', ' + stops[index];
    previousIndex = index;
  }
}

function requestRender() {
  if (!frame) frame = requestAnimationFrame(render);
}

function go(index,phase=.69) {
  window.scrollTo({
    top:(index+phase)/stops.length*maxScroll(),
    behavior:reduced.matches ? 'instant' : 'smooth'
  });
}

buttons.forEach(button => button.addEventListener('click',() => go(Number(button.dataset.stop))));
advance.addEventListener('click',() => {
  if (inside && currentStop === lastStop) go(0,0);
  else if (inside) go(currentStop+1);
  else go(currentStop);
});
window.addEventListener('scroll',requestRender,{passive:true});
window.addEventListener('resize',requestRender);
reduced.addEventListener('change',requestRender);

const viewer = document.querySelector('.photo-viewer');
const fullPhoto = viewer.querySelector('img');
const viewerCaption = viewer.querySelector('figcaption');
viewer.querySelector('button').addEventListener('click',() => viewer.close());
viewer.addEventListener('click',event => {
  if (event.target === viewer) viewer.close();
});

photoLinks.forEach((link,index) => {
  const galleryPhoto = link.querySelector('img');
  link.addEventListener('click',event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    fullPhoto.src = link.href;
    fullPhoto.alt = galleryPhoto.alt;
    viewerCaption.textContent = stops[index] + ' · ' + captions[index];
    viewer.showModal();
  });

  const image = new Image();
  image.onload = () => {
    const canvas = worlds[index];
    const scale = Math.max(canvas.width/image.naturalWidth,canvas.height/image.naturalHeight);
    const width = image.naturalWidth*scale;
    const height = image.naturalHeight*scale;
    canvas.getContext('2d').drawImage(image,(canvas.width-width)/2,(canvas.height-height)/2,width,height);
    if (photoTextures[index+1]) photoTextures[index+1].needsUpdate = true;
    requestRender();
  };
  image.src = link.href;
});
render();
