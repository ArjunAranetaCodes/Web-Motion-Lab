(() => {
  const assessment = document.querySelector('.assessment-dialog');
  document.querySelector('.intro .assessment').addEventListener('click', () => assessment.showModal());

  const canvas = document.querySelector('.city');
  const unavailable = document.querySelector('.unavailable');
  const consolePanel = document.querySelector('.console');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch {
    unavailable.hidden = false;
    return;
  }
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera();
  const orbitRadius = Math.hypot(22, 24);
  const initialYaw = Math.atan2(22, 24);
  let yaw = initialYaw;
  let targetYaw = initialYaw;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const hemisphere = new THREE.HemisphereLight(0xf4f7ff, 0x5c6658, 1.65);
  const sun = new THREE.DirectionalLight(0xffecd1, 2.05);
  sun.position.set(-8, 14, 7);
  scene.add(hemisphere, sun);

  let seed = 91;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const standard = color => new THREE.MeshStandardMaterial({ color, roughness: .85 });
  const block = new THREE.BoxGeometry(1, 1, 1);
  function box(parent, material, x, y, z, width, height, depth) {
    const mesh = new THREE.Mesh(block, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    parent.add(mesh);
    return mesh;
  }
  const materials = {
    base:standard(0x343e41), edge:standard(0x87968a), street:standard(0x454f55),
    sidewalk:standard(0x9d9f90), stripes:standard(0xd2c7a7), grass:standard(0x566f50),
    trunk:standard(0x504335), foliage:[standard(0x597b4f),standard(0x789260),standard(0x456b55)],
    roofs:[standard(0x4c5a54),standard(0x6d655a),standard(0x66747e)],
    walls:[standard(0xd6bf99),standard(0xa55643),standard(0xc2b8a6),standard(0x738686),standard(0xbda176)]
  };
  box(scene, materials.base, 0, -.63, 0, 17.2, 1.05, 17.2);
  box(scene, materials.edge, 0, -.13, 0, 17.3, .18, 17.3);
  box(scene, materials.street, 0, 0, 0, 16.9, .12, 16.9);

  for (const road of [-4,0,4]) {
    for (let along = -7.5; along <= 7.5; along += .75) {
      if (Math.abs(along % 4) < .56) continue;
      box(scene, materials.stripes, road, .065, along, .065, .013, .29);
      box(scene, materials.stripes, along, .065, road, .29, .013, .065);
    }
    for (let stripe = -.37; stripe <= .38; stripe += .15) {
      box(scene, materials.stripes, road + stripe, .067, .61, .068, .016, .28);
      box(scene, materials.stripes, .61, .067, road + stripe, .28, .016, .068);
    }
  }
  const glass = new THREE.MeshStandardMaterial({ color:0x233d4a, roughness:.37, metalness:.19 });
  const warmGlass = new THREE.MeshStandardMaterial({ color:0xffcc82, emissive:0xbe712f, emissiveIntensity:.28 });
  const windowMatrix = new THREE.Matrix4();
  const windows = [[], []];
  function addWindows(x, z, w, d, h) {
    const floors = Math.floor(h / .48);
    for (let floor = 0; floor < floors; floor++) {
      const y = .45 + floor * .48;
      for (const step of [-1, 0, 1]) {
        for (const side of [-1, 1]) {
          windows[Number(random() < .1)].push([x + step * w * .27, y, z + side * d / 2, w * .15, .24, .025]);
          windows[Number(random() < .1)].push([x + side * w / 2, y, z + step * d * .27, .025, .24, d * .15]);
        }
      }
    }
  }
  const leaf = new THREE.IcosahedronGeometry(.34, 1);
  const treeTrunk = new THREE.CylinderGeometry(.055,.09,.58,7);
  function plant(x, z, size) {
    const tree = new THREE.Group();
    tree.position.set(x,.17,z);
    tree.scale.setScalar(size);
    const trunk = new THREE.Mesh(treeTrunk, materials.trunk);
    trunk.position.y = .29;
    tree.add(trunk);
    const crown = new THREE.Mesh(leaf, materials.foliage[Math.floor(random()*3)]);
    crown.position.y = .69;
    crown.scale.set(.95,1.35,.92);
    tree.add(crown);
    scene.add(tree);
  }

  const roofs = [];
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 4; column++) {
      const x = column * 4 - 6;
      const z = row * 4 - 6;
      box(scene, materials.sidewalk, x,.09,z,3.13,.15,3.13);
      const park = (row === 1 && column === 2) || (row === 3 && column === 0);
      if (park) {
        box(scene, materials.grass, x,.17,z,2.85,.06,2.85);
        box(scene, materials.sidewalk,x,.207,z,.35,.02,2.78);
        for (const offset of [-.92,.92]) {
          plant(x+offset,z-.85,1.10);
          plant(x+offset,z+.72,1.30);
        }
        continue;
      }
      const height = 1.04 + random()*2.9 + (row<2 && column>1 ? 1.35 : 0);
      const width = 1.77 + random()*.68;
      const depth = 1.67 + random()*.68;
      const wall = materials.walls[Math.floor(random()*materials.walls.length)];
      const roof = materials.roofs[Math.floor(random()*materials.roofs.length)];
      box(scene, wall,x,.17+height/2,z,width,height,depth);
      box(scene, roof,x,height+.2,z,width+.13,.11,depth+.13);
      box(scene, roof,x-.27,height+.39,z+.19,width*.32,.29,depth*.33);
      addWindows(x,z,width,depth,height);
      roofs.push({x:x+.2,z:z-.18,y:height+.264,w:width,d:depth});
      plant(x+1.34,z+1.18,.68+random()*.17);
    }
  }
  windows.forEach((entries, index) => {
    const mesh = new THREE.InstancedMesh(block,index ? warmGlass : glass,entries.length);
    entries.forEach(([x,y,z,w,h,d],i) => {
      windowMatrix.makeScale(w,h,d);
      windowMatrix.setPosition(x,y,z);
      mesh.setMatrixAt(i,windowMatrix);
    });
    scene.add(mesh);
  });

  const puddleGeometry = new THREE.CircleGeometry(1,32);
  const puddleMaterial = new THREE.MeshBasicMaterial({color:0x9bc7e9,transparent:true,opacity:0,depthWrite:false});
  const rippleMaterial = new THREE.MeshBasicMaterial({color:0xc6e1ff,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});
  const puddles = new THREE.Group();
  const ripples = roofs.map((roof,index) => {
    const puddle = new THREE.Mesh(puddleGeometry,puddleMaterial);
    puddle.rotation.x = -Math.PI/2;
    puddle.position.set(roof.x,roof.y,roof.z);
    puddle.scale.set(roof.w*.25,roof.d*.24,1);
    puddles.add(puddle);
    const ripple = new THREE.Mesh(new THREE.RingGeometry(.94,1,24),rippleMaterial);
    ripple.rotation.x = -Math.PI/2;
    ripple.position.copy(puddle.position);
    ripple.position.y += .008;
    puddles.add(ripple);
    return {puddle, ripple, width:roof.w, depth:roof.d, phase:index*.19};
  });
  scene.add(puddles);

  const dropCount = 980;
  const drops = Array.from({length:dropCount},()=>({x:random()*18-9,y:random()*13,z:random()*18-9}));
  const dropPositions = new Float32Array(dropCount*6);
  const rainGeometry = new THREE.BufferGeometry();
  const rainPositions = new THREE.BufferAttribute(dropPositions,3).setUsage(THREE.DynamicDrawUsage);
  rainGeometry.setAttribute('position',rainPositions);
  const rainMaterial = new THREE.LineBasicMaterial({color:0xa9cfff,transparent:true,opacity:0,depthWrite:false});
  const rain = new THREE.LineSegments(rainGeometry,rainMaterial);
  rain.frustumCulled = false;
  scene.add(rain);

  const drainage = new THREE.Group();
  const drainMaterial = new THREE.MeshBasicMaterial({color:0x83f9e0,transparent:true,opacity:0,depthWrite:false});
  const routeMaterial = new THREE.LineBasicMaterial({color:0x5dccbe,transparent:true,opacity:0,depthWrite:false});
  const tracerShape = new THREE.SphereGeometry(.047,8,6);
  const drainShape = new THREE.RingGeometry(.08,.115,20);
  const routes = [];
  roofs.forEach((roof, index) => {
    const outlet = new THREE.Vector3(roof.x+.29, roof.y+.035, roof.z-roof.d*.29);
    const drain = new THREE.Mesh(drainShape, drainMaterial);
    drain.rotation.x = -Math.PI/2;
    drain.position.copy(outlet);
    drainage.add(drain);
    for (const offset of [-.25,.25]) {
      const inlet = new THREE.Vector3(roof.x+offset,roof.y+.07,roof.z+roof.d*.18);
      const path = new THREE.LineCurve3(inlet,outlet);
      routes.push({path,phase:index*.17+offset,tracer:new THREE.Mesh(tracerShape,drainMaterial)});
      drainage.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([inlet,outlet]),routeMaterial));
    }
  });
  for (const {tracer} of routes) drainage.add(tracer);
  scene.add(drainage);

  const dial = document.querySelector('.dial');
  const reading = document.querySelector('.reading');
  const presets = [...document.querySelectorAll('.presets button')];
  const conditions = ['Dry roof','Rain','Pooling','Drainage'];
  const modes = ['clear','rain','pooling','drainage'];
  const copy = [
    ['Flat roof', 'drainage', 'Follow the water from the first rainfall to the roof drain.'],
    ['Rainfall', 'begins', 'Water spreads across the roof and collects in low spots.'],
    ['Standing', 'water', 'Low spots can hold water after the rain stops.'],
    ['Runoff', 'drains', 'Roof slopes guide runoff toward drain outlets. Follow the teal traces.']
  ];
  const room = document.querySelector('.room');
  const exhibit = document.querySelector('.exhibit');
  const headline = document.querySelector('#title');
  const description = document.querySelector('.intro p');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let textAnimations = [];
  function updateCopy(index) {
    const [first, second, detail] = copy[index];
    headline.firstElementChild.textContent = first;
    headline.lastElementChild.textContent = second;
    description.textContent = detail;
    textAnimations.forEach(animation => animation.cancel());
    textAnimations = reducedMotion.matches ? [] : [headline, description].map((element, order) =>
      element.animate(
        [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 480, delay: order * 90, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards' }
      )
    );
  }
  let active = 0, wet = 0, pooling = 0, flow = 0;
  function select(index) {
    const next = THREE.MathUtils.clamp(index, 0, conditions.length - 1);
    if (next === active) return;
    active = next;
    const turn = initialYaw + active * Math.PI / 2 - yaw;
    targetYaw = yaw + Math.atan2(Math.sin(turn), Math.cos(turn));
    const condition = conditions[active];
    document.body.dataset.weather = modes[active];
    dial.style.setProperty('--turn',(-135+active*90)+'deg');
    dial.setAttribute('aria-valuenow',active);
    dial.setAttribute('aria-valuetext',condition);
    reading.textContent = condition;
    presets.forEach((button,i)=>button.setAttribute('aria-pressed',i===active));
    updateCopy(active);
  }

  let lastWheel = -Infinity;
  let wheelTravel = 0;
  let wheelHandled = false;
  function stepFromWheel(event) {
    if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    event.preventDefault();
    if (event.timeStamp - lastWheel > 170) {
      wheelTravel = 0;
      wheelHandled = false;
    }
    lastWheel = event.timeStamp;
    if (wheelHandled) return;
    const units = [1, 16, room.clientHeight][event.deltaMode] ?? 1;
    wheelTravel += event.deltaY * units;
    if (Math.abs(wheelTravel) < 30) return;
    select(active + Math.sign(wheelTravel));
    wheelHandled = true;
  }
  room.addEventListener('wheel', stepFromWheel, { passive: false });

  let swipe;
  exhibit.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' && event.isPrimary) {
      swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  });
  exhibit.addEventListener('pointerup', event => {
    if (swipe?.id !== event.pointerId) return;
    const distance = swipe.y - event.clientY;
    const horizontal = Math.abs(swipe.x - event.clientX);
    swipe = undefined;
    if (Math.abs(distance) >= 40 && Math.abs(distance) > horizontal) {
      select(active + Math.sign(distance));
    }
  });
  exhibit.addEventListener('pointercancel', () => { swipe = undefined; });

  presets.forEach((button,index)=>button.addEventListener('click',()=>select(index)));
  dial.addEventListener('keydown',event=>{
    const target = {ArrowRight:active+1,ArrowUp:active+1,ArrowLeft:active-1,ArrowDown:active-1,Home:0,End:3}[event.key];
    if(target===undefined) return;
    event.preventDefault();
    select(target);
  });
  function turnDial(event) {
    const bounds = dial.getBoundingClientRect();
    const x = event.clientX-bounds.left-bounds.width/2;
    const y = event.clientY-bounds.top-bounds.height/2;
    if(Math.hypot(x,y)<8) return;
    const angle = Math.atan2(x,-y)*180/Math.PI;
    select(Math.round((angle+135)/90));
  }
  dial.addEventListener('pointerdown',event=>{
    if(event.button!==0) return;
    dial.focus();
    dial.setPointerCapture(event.pointerId);
    turnDial(event);
  });
  dial.addEventListener('pointermove',event=>{
    if(dial.hasPointerCapture(event.pointerId)) turnDial(event);
  });

  const viewport = canvas.parentElement;
  function resize() {
    const {clientWidth:width,clientHeight:height} = viewport;
    if(!width || !height) return;
    const aspect = width/height;
    const size = Math.max(12.3,13.25/aspect);
    camera.left = -size*aspect;
    camera.right = size*aspect;
    camera.top = size;
    camera.bottom = -size;
    camera.near = .1;
    camera.far = 110;
    camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
  }
  consolePanel.hidden = false;
  updateCopy(active);
  const observer = new ResizeObserver(resize);
  observer.observe(viewport);
  observer.observe(room);
  resize();

  const clearLight = new THREE.Color(0xffecd1);
  const rainLight = new THREE.Color(0xa3bcf2);
  let previous = 0;
  let time = 0;
  let frame;
  function draw(now) {
    const delta = Math.min((now-previous)/1000,.04);
    previous = now;
    const still = reducedMotion.matches;
    const response = still ? 1 : 1-Math.exp(-delta*3.4);
    if(!still) time += delta;
    yaw += (targetYaw - yaw) * response;
    camera.position.set(orbitRadius * Math.sin(yaw), 20, orbitRadius * Math.cos(yaw));
    camera.lookAt(0, 1, 0);
    wet += (Number(active === 1) - wet) * response;
    pooling += ((active === 2 ? 1 : active === 1 ? .42 : 0) - pooling) * response;
    flow += (Number(active === 3) - flow) * response;
    sun.intensity = 2.05 - wet * 1.06;
    sun.color.copy(clearLight).lerp(rainLight, wet * .85);
    hemisphere.intensity = 1.65 - wet * .42;
    materials.street.roughness = .85 - wet * .55;
    rain.visible = wet > .01;
    rainMaterial.opacity = wet * .54;
    puddles.visible = pooling > .01;
    puddleMaterial.opacity = pooling * .62;
    rippleMaterial.opacity = wet * .42;
    for (const {puddle,ripple,width,depth,phase} of ripples) {
      const size = .17 + pooling * .23;
      puddle.scale.set(width * size, depth * size, 1);
      ripple.scale.setScalar(.1 + ((time * 1.3 + phase) % 1) * .3);
    }
    if (rain.visible) {
      drops.forEach((drop,index) => {
        if (!still) drop.y = (drop.y - delta * 15 + 13) % 13;
        dropPositions.set([drop.x,drop.y,drop.z,drop.x+.085,drop.y+.41,drop.z+.023], index * 6);
      });
      rainPositions.needsUpdate = true;
    }
    drainage.visible = flow > .01;
    drainMaterial.opacity = flow;
    routeMaterial.opacity = flow * .85;
    if (drainage.visible) {
      for (const {path,tracer,phase} of routes) {
        path.getPoint((time * .84 + phase + 1) % 1, tracer.position);
      }
    }
    renderer.render(scene,camera);
    frame = requestAnimationFrame(draw);
  }
  canvas.addEventListener('webglcontextlost',()=>{
    cancelAnimationFrame(frame);
    observer.disconnect();
    room.removeEventListener('wheel', stepFromWheel);
    consolePanel.hidden = true;
    unavailable.hidden = false;
  },{once:true});
  frame = requestAnimationFrame(draw);
})();
