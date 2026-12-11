(() => {
  const hero = document.querySelector('#plan');
  const stage = hero.querySelector('.plan-stage');
  const media = hero.querySelector('.plan-media');
  const plan = document.querySelector('#blueprint');
  const canvas = document.querySelector('#house-model');
  const viewLabel = document.querySelector('#view-label');
  const hint = document.querySelector('#scroll-hint');
  const meter = document.querySelector('#plan-progress');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const three = window.THREE;
  if (!three) return;

  let renderer;
  try {
    renderer = new three.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = three.SRGBColorSpace;
  renderer.toneMapping = three.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = three.PCFSoftShadowMap;

  const scene = new three.Scene();
  const camera = new three.OrthographicCamera(-1, 1, 1, -1, 1, 2000);
  const lookAt = new three.Vector3();
  const tourCamera = new three.PerspectiveCamera(66, 1, .5, 2000);
  tourCamera.rotation.order = 'YXZ';
  const porchPosition = new three.Vector3(0, 44, 195);
  const porchOrientation = new three.Quaternion();
  const daylight = new three.DirectionalLight(0xffe4c7, 2.1);
  daylight.position.set(-280, 440, -210);
  daylight.castShadow = true;
  daylight.shadow.mapSize.set(2048, 2048);
  Object.assign(daylight.shadow.camera, {
    left: -390, right: 390, top: 320, bottom: -320, near: 50, far: 1000
  });
  daylight.shadow.camera.updateProjectionMatrix();
  daylight.shadow.normalBias = .65;
  daylight.shadow.bias = -.0002;
  daylight.shadow.autoUpdate = false;
  daylight.shadow.needsUpdate = true;
  scene.add(daylight, new three.HemisphereLight(0xdceaff, 0x85796a, 1.35));

  const material = color => new three.MeshStandardMaterial({ color, roughness: .86 });
  const textureLoader = new three.TextureLoader();
  const tileSizes = new Map();
  function texturedMaterial(asset, tint, tileSize, normalStrength, roughness = 1) {
    const surface = material(tint);
    const maps = window.houseTextures?.[asset];
    if (!maps) return surface;
    const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    for (const [type, property] of [['Color', 'map'], ['NormalGL', 'normalMap'], ['Roughness', 'roughnessMap']]) {
      const texture = textureLoader.load(maps[type], () => {
        queueRender();
        queueWalk();
      });
      texture.wrapS = texture.wrapT = three.RepeatWrapping;
      texture.anisotropy = anisotropy;
      if (type === 'Color') texture.colorSpace = three.SRGBColorSpace;
      surface[property] = texture;
    }
    surface.roughness = roughness;
    surface.normalScale.setScalar(normalStrength);
    tileSizes.set(surface, tileSize);
    return surface;
  }
  const plaster = texturedMaterial('Plaster003', 0xfff4e3, 62, .32);
  const trim = material(0x293e45);
  const floor = texturedMaterial('WoodFloor041', 0xffeed8, 57, .55, .88);
  const slab = texturedMaterial('Concrete034', 0x8e9b9c, 70, .45);
  const garden = texturedMaterial('Grass001', 0xd6e1bc, 54, .72);
  const paving = texturedMaterial('Concrete034', 0xded7c4, 40, .5);
  const linen = material(0xd0bca1);
  const velvet = material(0x577b74);
  const wood = material(0x876041);
  const foliage = material(0x65865a);
  const glass = new three.MeshStandardMaterial({
    color: 0x77b5be, roughness: .28, transparent: true, opacity: .55, depthWrite: false
  });
  const boxGeometry = new three.BoxGeometry(1, 1, 1);
  const rising = [];
  const obstacles = [];

  // The model uses the SVG viewBox coordinates for its horizontal plane.
  function box(x, z, width, depth, height, surface, base = 0, animated = true) {
    const tile = tileSizes.get(surface);
    let geometry = boxGeometry;
    if (tile) {
      geometry = boxGeometry.clone();
      const { position, normal, uv } = geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const px = x + position.getX(i) * width;
        const pz = z + position.getZ(i) * depth;
        const py = base + (position.getY(i) + .5) * height;
        const nx = normal.getX(i);
        const ny = normal.getY(i);
        const nz = normal.getZ(i);
        // Use the same dimensions across adjacent surfaces, even on narrow wall segments.
        const u = nx ? -nx * pz : (nz || 1) * px;
        const v = ny ? -ny * pz : py;
        uv.setXY(i, u / tile, v / tile);
      }
    }
    const mesh = new three.Mesh(geometry, surface);
    mesh.position.set(x - 350, base + height / 2, z - 260);
    mesh.scale.set(width, height, depth);
    mesh.castShadow = animated && surface !== glass;
    mesh.receiveShadow = surface !== glass;
    scene.add(mesh);
    if (animated) {
      rising.push({ mesh, height, base });
      if (base < 47 && height > 4 && surface !== glass) {
        obstacles.push({ left: x - width / 2 - 5, right: x + width / 2 + 5,
          near: z - depth / 2 - 5, far: z + depth / 2 + 5 });
      }
    }
  }

  // Keep the concrete cap below the finished floor to avoid depth fighting.
  box(350, 271, 554, 350, 10, slab, -12, false);
  box(350, 457.5, 70, 23, 5, slab, -7, false);
  box(350, 271, 544, 340, 2, floor, -2, false);
  box(350, 213.5, 192, 195, 2, garden, 0, false);
  box(350, 452, 65, 24, 2, paving, 0, false);
  for (const z of [155, 181, 207, 233, 259, 285]) {
    box(350, z, 23, 16, 1, paving, 2, false);
  }

  // Split each blueprint wall at its windows so the glass occupies the actual opening.
  const wallPaths = plan.querySelector('#walls').querySelectorAll('path');
  function segments(d) {
    const tokens = d.match(/[MHVhv]|-?\d+(?:\.\d+)?/g);
    const lines = [];
    let x = 0;
    let z = 0;
    for (let i = 0; i < tokens.length;) {
      const command = tokens[i++];
      const value = Number(tokens[i++]);
      if (command === 'M') {
        x = value;
        z = Number(tokens[i++]);
        continue;
      }
      const nextX = command === 'H' ? value : command === 'h' ? x + value : x;
      const nextZ = command === 'V' ? value : command === 'v' ? z + value : z;
      const horizontal = z === nextZ;
      const start = horizontal ? x : z;
      const end = horizontal ? nextX : nextZ;
      lines.push({ horizontal, axis: horizontal ? z : x, start: Math.min(start, end), end: Math.max(start, end) });
      x = nextX;
      z = nextZ;
    }
    return lines;
  }
  const walls = segments(wallPaths[0].getAttribute('d'));
  const windows = [...wallPaths].filter(path => path.getAttribute('stroke-width') === '2')
    .flatMap(path => segments(path.getAttribute('d')));
  const wallHeight = 70;
  for (const wall of walls) {
    function strip(start, end, thickness, height, surface, base = 0) {
      if (end <= start) return;
      const middle = (start + end) / 2;
      const length = end - start;
      if (wall.horizontal) box(middle, wall.axis, length, thickness, height, surface, base);
      else box(wall.axis, middle, thickness, length, height, surface, base);
    }
    const openings = windows.filter(window => window.horizontal === wall.horizontal && window.axis === wall.axis &&
      window.start >= wall.start && window.end <= wall.end).sort((a, b) => a.start - b.start);
    let cursor = wall.start;
    for (const { start, end } of openings) {
      strip(cursor, start, 6, wallHeight, plaster);
      strip(start, end, 6, 23, plaster);
      strip(start, end, 6, 8, plaster, 62);
      strip(start, end, 3, 39, glass, 23);
      strip(start, end, 6, 2, trim, 22);
      strip(start, end, 6, 2, trim, 61);
      for (const frame of [start, (start + end) / 2, end - 2]) {
        strip(frame, frame + 2, 5, 39, trim, 23);
      }
      cursor = end;
    }
    strip(cursor, wall.end, 6, wallHeight, plaster);
  }

  for (const [x, z, width] of [[92, 128, 63], [92, 239, 63], [540, 133, 66]]) {
    box(x + width / 2, z + 24, width, 48, 10, wood);
    box(x + width / 2, z + 24, width - 4, 44, 7, linen, 10);
    for (const offset of [13, 34]) box(x + 11, z + offset, 13, 16, 4, plaster, 17);
  }
  box(110, 387, 26, 74, 13, velvet);
  box(101, 387, 8, 74, 23, velvet);
  box(156, 411, 67, 27, 13, velvet);
  box(156, 421, 67, 7, 23, velvet);
  box(169, 362, 42, 27, 11, wood);
  box(589, 390, 42, 68, 27, wood);
  box(589, 390, 45, 69, 3, plaster, 27);
  box(519, 400, 46, 25, 23, wood);
  for (const x of [508, 530]) {
    for (const z of [382, 419]) box(x, z, 13, 10, 13, velvet);
  }
  box(559, 244, 77, 23, 14, linen);
  box(590, 283, 18, 25, 14, linen);
  const crown = new three.IcosahedronGeometry(1, 1);
  for (const [x, z, radius] of [[312, 175, 25], [390, 261, 22], [291, 269, 12]]) {
    box(x, z, 5, 5, radius, wood, 2);
    const tree = new three.Mesh(crown, foliage);
    tree.castShadow = true;
    tree.receiveShadow = true;
    tree.position.set(x - 350, 1, z - 260);
    tree.scale.set(radius, 1, radius);
    rising.push({ mesh: tree, height: radius * 1.4, base: radius * 1.1 });
    scene.add(tree);
    obstacles.push({ left: x - 10, right: x + 10, near: z - 10, far: z + 10 });
  }

  const clamp = value => Math.min(1, Math.max(0, value));
  function ease(start, end, value) {
    const t = clamp((value - start) / (end - start));
    return t * t * (3 - 2 * t);
  }

  let frame = 0;
  let interactive = false;
  let width = 0;
  let height = 0;
  let shadowElevation = -1;
  function render() {
    frame = 0;
    if (!interactive || walking) return;
    const bounds = hero.getBoundingClientRect();
    const distance = hero.offsetHeight - stage.offsetHeight;
    const progress = clamp(-bounds.top / Math.max(1, distance));
    const reveal = ease(.05, .17, progress);
    const tilt = ease(.11, .36, progress);
    const elevation = ease(.09, .32, progress);
    const approach = ease(.43, .66, progress);
    const zoom = 1 + .2 * ease(0, .14, progress) - .08 * tilt;

    plan.style.opacity = 1 - reveal;
    plan.style.transform = 'scale(' + zoom + ')';
    canvas.style.opacity = reveal;
    canvas.setAttribute('aria-hidden', reveal < .5);
    plan.setAttribute('aria-hidden', reveal >= .5);
    meter.value = progress;
    if (progress < .11) viewLabel.textContent = 'TOP VIEW';
    else if (progress < .36) viewLabel.textContent = 'PLAN TO MODEL';
    else if (progress < .43) viewLabel.textContent = '3D CUTAWAY';
    else if (progress < .66) viewLabel.textContent = 'APPROACHING THE PORCH';
    else if (progress < .82) viewLabel.textContent = 'WALKING INSIDE';
    else viewLabel.textContent = 'IN THE COURTYARD';
    if (!reveal) return;

    const nextWidth = media.clientWidth;
    const nextHeight = media.clientHeight;
    if (nextWidth !== width || nextHeight !== height) {
      width = nextWidth;
      height = nextHeight;
      renderer.setSize(width, height, false);
    }
    const scale = Math.min(width / 700, height / 520) * zoom;
    if (!scale) return;
    camera.left = -width / (2 * scale);
    camera.right = -camera.left;
    camera.top = height / (2 * scale);
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();

    // The camera starts facing straight down with north at the top of the screen.
    const angle = tilt * 1.02;
    const orbit = tilt * .48;
    lookAt.set(0, tilt * 14, 0);
    camera.position.set(Math.sin(orbit) * Math.sin(angle) * 750,
      Math.cos(angle) * 750 + lookAt.y, Math.cos(orbit) * Math.sin(angle) * 750);
    camera.up.set(0, Math.sin(angle), -Math.cos(angle));
    camera.lookAt(lookAt);
    for (const { mesh, height: fullHeight, base } of rising) {
      const currentHeight = fullHeight * Math.max(.012, elevation);
      mesh.scale.y = currentHeight;
      mesh.position.y = base * elevation + currentHeight / 2;
    }
    if (shadowElevation !== elevation) {
      shadowElevation = elevation;
      daylight.shadow.needsUpdate = true;
    }
    if (!approach) {
      renderer.render(scene, camera);
      return;
    }

    if (progress < .66) {
      tourCamera.position.lerpVectors(camera.position, porchPosition, approach);
      tourCamera.quaternion.slerpQuaternions(camera.quaternion, porchOrientation, approach);
    } else {
      // The open centerline leads from the porch, through the entry, to the garden.
      const entrance = ease(.66, .82, progress);
      const gardenWalk = ease(.78, 1, progress);
      tourCamera.position.set(0, 44, 195 - 151 * entrance - 94 * gardenWalk);
      const glanceRight = ease(.72, .78, progress) - ease(.78, .84, progress);
      const glanceLeft = ease(.84, .93, progress);
      tourCamera.rotation.set(-.06 * glanceLeft, -.39 * glanceRight + .5 * glanceLeft, 0);
    }

    tourCamera.aspect = width / height;
    tourCamera.updateProjectionMatrix();
    if (approach < 1) {
      // Normalize perspective at the cutaway distance before blending the lenses.
      const perspective = tourCamera.projectionMatrix.elements;
      const orthographic = camera.projectionMatrix.elements;
      for (let i = 0; i < perspective.length; i++) {
        perspective[i] = three.MathUtils.lerp(orthographic[i], perspective[i] / 750, approach);
      }
      tourCamera.projectionMatrixInverse.copy(tourCamera.projectionMatrix).invert();
    }
    renderer.render(scene, tourCamera);
  }
  function queueRender() {
    if (!frame && interactive && !walking) frame = requestAnimationFrame(render);
  }
  function setMode() {
    const available = !renderer.getContext().isContextLost();
    if (!available && walking) walkthrough.close();
    enterHouse.hidden = !available;
    interactive = !motion.matches && available;
    hero.classList.toggle('is-interactive', interactive);
    meter.hidden = !interactive;
    hint.textContent = interactive ? 'Scroll from plan to courtyard' : 'Explore the floor plan';
    if (walking) return;
    if (interactive) {
      queueRender();
    } else {
      canvas.style.opacity = 0;
      canvas.setAttribute('aria-hidden', 'true');
      plan.removeAttribute('style');
      plan.removeAttribute('aria-hidden');
      viewLabel.textContent = 'TOP VIEW';
    }
  }
  const walkthrough = document.querySelector('#walkthrough');
  const walkView = document.querySelector('#walk-view');
  const enterHouse = document.querySelector('#enter-house');
  const exitHouse = document.querySelector('#exit-house');
  const walkCamera = new three.PerspectiveCamera(68, 1, .5, 1400);
  walkCamera.rotation.order = 'YXZ';
  const keys = new Map([
    ['w', 'forward'], ['arrowup', 'forward'], ['s', 'back'], ['arrowdown', 'back'],
    ['a', 'left'], ['arrowleft', 'left'], ['d', 'right'], ['arrowright', 'right'],
    ['q', 'turnLeft'], ['e', 'turnRight']
  ]);
  const pressedKeys = new Set();
  const pressedButtons = new Map();
  let walking = false;
  let walkFrame = 0;
  let previousTime = 0;
  let walkX, walkZ, yaw, pitch;
  let dragPointer = null;

  function canWalk(x, z) {
    const onPorch = x >= 321 && x <= 379 && z > 435 && z <= 465;
    const inside = x >= 83 && x <= 617 && z >= 106 && z <= 445;
    return (onPorch || inside) && !obstacles.some(({ left, right, near, far }) =>
      x > left && x < right && z > near && z < far);
  }

  function renderWalk() {
    const width = walkView.clientWidth;
    const height = walkView.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    if (walkCamera.aspect !== aspect || canvas.clientWidth !== walkWidth || canvas.clientHeight !== walkHeight) {
      walkWidth = canvas.clientWidth;
      walkHeight = canvas.clientHeight;
      renderer.setSize(width, height, false);
      walkCamera.aspect = aspect;
      walkCamera.updateProjectionMatrix();
    }
    walkCamera.position.set(walkX - 350, 44, walkZ - 260);
    walkCamera.rotation.set(pitch, yaw, 0);
    renderer.render(scene, walkCamera);
  }
  let walkWidth = 0;
  let walkHeight = 0;

  function move(time) {
    walkFrame = 0;
    if (!walking) return;
    const seconds = previousTime ? Math.min((time - previousTime) / 1000, .05) : 0;
    previousTime = time;
    const actions = new Set([...Array.from(pressedKeys, key => keys.get(key)), ...pressedButtons.values()]);
    const axis = (positive, negative) => Number(actions.has(positive)) - Number(actions.has(negative));
    yaw += axis('turnLeft', 'turnRight') * seconds * 1.7;
    const front = axis('forward', 'back');
    const side = axis('right', 'left');
    const stride = seconds * 55 / Math.max(1, Math.hypot(front, side));
    const nextX = walkX + (side * Math.cos(yaw) - front * Math.sin(yaw)) * stride;
    const nextZ = walkZ - (side * Math.sin(yaw) + front * Math.cos(yaw)) * stride;
    if (canWalk(nextX, walkZ)) walkX = nextX;
    if (canWalk(walkX, nextZ)) walkZ = nextZ;
    renderWalk();
    if (actions.size) walkFrame = requestAnimationFrame(move);
    else previousTime = 0;
  }

  function queueWalk() {
    if (walking && !walkFrame) walkFrame = requestAnimationFrame(move);
  }

  enterHouse.addEventListener('click', () => {
    walking = true;
    walkX = 350;
    walkZ = 455;
    yaw = 0;
    pitch = 0;
    for (const { mesh, height, base } of rising) {
      mesh.scale.y = height;
      mesh.position.y = base + height / 2;
    }
    shadowElevation = 1;
    daylight.shadow.needsUpdate = true;
    walkthrough.showModal();
    walkView.append(canvas);
    canvas.style.opacity = 1;
    canvas.setAttribute('aria-hidden', 'false');
    canvas.setAttribute('aria-label', 'First-person view inside Courtyard House');
    walkWidth = walkHeight = 0;
    renderWalk();
  });

  exitHouse.addEventListener('click', () => walkthrough.close());
  walkthrough.addEventListener('close', () => {
    walking = false;
    pressedKeys.clear();
    pressedButtons.clear();
    previousTime = 0;
    dragPointer = null;
    cancelAnimationFrame(walkFrame);
    walkFrame = 0;
    media.append(canvas);
    canvas.setAttribute('aria-label', 'Roofless 3D view of Courtyard House, showing the rooms and central garden');
    width = height = 0;
    setMode();
    if (!enterHouse.hidden) enterHouse.focus({ preventScroll: true });
  });

  walkthrough.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (!keys.has(key) || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    pressedKeys.add(key);
    queueWalk();
  });
  window.addEventListener('keyup', event => pressedKeys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => {
    pressedKeys.clear();
    pressedButtons.clear();
  });
  walkView.addEventListener('pointerdown', event => {
    if (event.button !== 0 || dragPointer !== null) return;
    dragPointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    walkView.setPointerCapture(event.pointerId);
  });
  walkView.addEventListener('pointermove', event => {
    if (dragPointer?.id !== event.pointerId) return;
    yaw -= (event.clientX - dragPointer.x) * .007;
    pitch = Math.max(-1.2, Math.min(1.2, pitch - (event.clientY - dragPointer.y) * .007));
    dragPointer.x = event.clientX;
    dragPointer.y = event.clientY;
    queueWalk();
  });
  walkView.addEventListener('lostpointercapture', () => { dragPointer = null; });
  for (const button of walkthrough.querySelectorAll('[data-walk]')) {
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      button.setPointerCapture(event.pointerId);
      pressedButtons.set(event.pointerId, button.dataset.walk);
      queueWalk();
    });
    button.addEventListener('lostpointercapture', event => pressedButtons.delete(event.pointerId));
    button.addEventListener('click', event => {
      // A keyboard or assistive-technology activation takes one step.
      if (event.detail) return;
      const id = button.dataset.walk;
      pressedButtons.set(id, id);
      previousTime = performance.now() - 40;
      cancelAnimationFrame(walkFrame);
      move(performance.now());
      pressedButtons.delete(id);
    });
  }
  new ResizeObserver(() => { if (walking) renderWalk(); }).observe(walkView);

  canvas.addEventListener('webglcontextlost', setMode);
  canvas.addEventListener('webglcontextrestored', setMode);
  window.addEventListener('scroll', queueRender, { passive: true });
  new ResizeObserver(queueRender).observe(media);
  motion.addEventListener('change', setMode);
  setMode();
})();



