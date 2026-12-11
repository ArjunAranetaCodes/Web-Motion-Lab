const journey = document.querySelector('.journey');
const stage = document.querySelector('.stage');
const planes = [...document.querySelectorAll('.plane')];
const progressBar = document.querySelector('progress');
const toggle = document.querySelector('.fold');
const label = document.querySelector('.fold-label');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let frame = 0;
let drawScene;
let progress = 0;


function update() {
  frame = 0;
  const range = journey.offsetHeight - journey.firstElementChild.offsetHeight;
  const scroll = Math.min(1, Math.max(0, -journey.getBoundingClientRect().top / Math.max(1, range)));
  const folded = scroll >= 0.5;
  const eased = scroll * scroll * (3 - 2 * scroll);
  progress = reducedMotion.matches ? Number(folded) : eased;
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  const quarter = width / 4;
  const angle = progress * Math.PI / 2;
  const placements = [
    [0, quarter, -angle],
    [quarter, quarter, 0],
    [quarter * 2, quarter, 0],
    [quarter * 3, quarter, angle],
  ];

  placements.forEach(([left, size, rotation], index) => {
    const plane = planes[index];
    plane.style.left = left + 'px';
    plane.style.width = size + 'px';
    plane.style.transform = 'rotateY(' + rotation + 'rad)';
    if (index === 0 || index === 3) plane.style.setProperty('--fold-ink', 1 - progress);
  });
  drawScene?.(width, height, placements);
  progressBar.value = Math.round(scroll * 100);
  label.textContent = folded ? 'Unfold panels' : 'Fold panels';
}

function invalidate() {
  if (!frame) frame = requestAnimationFrame(update);
}

addEventListener('scroll', invalidate, { passive: true });
const resize = new ResizeObserver(invalidate);
resize.observe(stage);
resize.observe(journey);
reducedMotion.addEventListener('change', invalidate);
toggle.addEventListener('click', () => {
  const foldTarget = progress < 0.5;
  const top = journey.getBoundingClientRect().top + scrollY;
  const range = journey.offsetHeight - journey.firstElementChild.offsetHeight;
  scrollTo({ top: top + (foldTarget ? range : 0), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
});
invalidate();

const vertexShader = `
  uniform float panel;
  uniform float foldAngle;
  uniform float panelWidth;
  varying vec2 vUv;
  varying vec3 paperNormal;

  void main() {
    vUv = uv;
    vec3 point = position;
    paperNormal = vec3(0.0, 0.0, 1.0);

    if (foldAngle > .0001) {
      float side = panel < .5 ? -1.0 : 1.0;
      float distanceFromCrease = abs(position.x) * panelWidth;
      // Shorten the rounded bend as the crease tightens.
      float bend = panelWidth * mix(.32, .035, foldAngle / 1.571);
      float radius = bend / foldAngle;
      float turn = min(distanceFromCrease / radius, foldAngle);
      float flap = max(0.0, distanceFromCrease - bend);
      point.x = side * (radius * sin(turn) + flap * cos(turn)) / panelWidth;
      point.z = -radius * (1.0 - cos(turn)) - flap * sin(turn);
      paperNormal = vec3(side * sin(turn), 0.0, cos(turn));
    }

    gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
  }
`;

const fragmentShader = `
  uniform float panel;
  uniform float foldProgress;
  uniform vec2 paperSize;
  varying vec2 vUv;
  varying vec3 paperNormal;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 w = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), w.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), w.x), w.y);
  }

  void main() {
    vec3 stock = vec3(.81, .54, .36);
    if (panel > .5) stock = vec3(.96, .90, .78);
    if (panel > 1.5) stock = vec3(.88, .83, .70);
    if (panel > 2.5) stock = vec3(.75, .44, .30);

    vec2 p = vUv * paperSize;
    float pulp = noise(p * .15) - .5;
    float fibers = noise(p * vec2(.32, 1.20)) - .5;
    float flecks = smoothstep(.91, .99, hash(floor(p * 1.4)));
    vec3 color = stock + vec3(pulp * .065 + fibers * .053 - flecks * .13);
    vec3 light = normalize(vec3(-.38, .42, 1.0));
    color *= .66 + .34 * max(0.0, dot(normalize(paperNormal), light));
    color *= .96 + .05 * vUv.y - .025 * vUv.x;

    float crease = panel < .5 || (panel > 1.5 && panel < 2.5)
      ? paperSize.x - p.x : p.x;
    float foldContact = sin(foldProgress * 3.14159);
    float creaseShadow = exp(-crease / (4.0 + 18.0 * foldContact));
    float edgeLight = exp(-crease / 1.3);
    color *= 1.0 - (.055 + .17 * foldContact) * creaseShadow;
    color += vec3(.065 * edgeLight);
    if (panel > .5 && panel < 2.5) {
      float centerSeam = paperSize.x - crease;
      color *= 1.0 - .08 * exp(-centerSeam / 1.8);
    }
    color *= .87 + .13 * smoothstep(0.0, 2.0, min(p.y, paperSize.y - p.y));
    gl_FragColor = vec4(color, 1.0);
  }
`;


async function initWebGL() {
  const THREE = await import('./three.module.min.js');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 1, 5000);
  const distance = 1050;
  camera.position.z = distance;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  const meshes = planes.map((_, index) => {
    const geometry = new THREE.PlaneGeometry(1, 1, 64, 1);
    if (index === 0) geometry.translate(-.5, 0, 0);
    if (index === 3) geometry.translate(.5, 0, 0);
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: {
        panel: { value: index },
        foldAngle: { value: 0 },
        foldProgress: { value: 0 },
        panelWidth: { value: 1 },
        paperSize: { value: new THREE.Vector2(1, 1) },
      },
      vertexShader,
      fragmentShader,
    }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });

  let lastWidth;
  let lastHeight;
  let lastRatio;
  drawScene = (width, height, placements) => {
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio, 2);
    if (width !== lastWidth || height !== lastHeight || ratio !== lastRatio) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / (2 * distance)));
      camera.updateProjectionMatrix();
      lastWidth = width;
      lastHeight = height;
      lastRatio = ratio;
    }
    placements.forEach(([left, size, angle], index) => {
      const mesh = meshes[index];
      const anchor = index === 0 ? left + size : index === 3 ? left : left + size / 2;
      mesh.position.x = anchor - width / 2;
      mesh.scale.set(size, height, 1);
      const { uniforms } = mesh.material;
      uniforms.foldAngle.value = Math.abs(angle);
      uniforms.foldProgress.value = progress;
      uniforms.panelWidth.value = size;
      uniforms.paperSize.value.set(size, height);
    });
    renderer.render(scene, camera);
  };
  renderer.domElement.addEventListener('webglcontextlost', () => stage.classList.remove('webgl'));
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    stage.classList.add('webgl');
    invalidate();
  });
  stage.prepend(renderer.domElement);
  stage.classList.add('webgl');
  invalidate();
}

if ('WebGL2RenderingContext' in window) {
  initWebGL().catch((error) => console.warn('Using the CSS panel renderer.', error));
}
