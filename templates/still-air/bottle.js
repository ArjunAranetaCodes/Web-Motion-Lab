function createStillAirBottle(view, onTurn) {
  const T = window.THREE;
  if (!T) return null;

  let renderer;
  try {
    renderer = new T.WebGLRenderer({ alpha:true, antialias:true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, .1, 50);
  camera.position.set(0, .75, 8);
  camera.lookAt(0, .04, 0);

  const studio = new T.Scene();
  studio.background = new T.Color('#302417');
  function softbox(color, intensity, width, height, x, y, z) {
    const material = new T.MeshBasicMaterial({ color:new T.Color(color).multiplyScalar(intensity), side:T.DoubleSide });
    const panel = new T.Mesh(new T.PlaneGeometry(width, height), material);
    panel.position.set(x,y,z);
    panel.lookAt(0,0,0);
    studio.add(panel);
  }
  softbox('#fff2df', 5, 1.8, 6, -4, 2, 3);
  softbox('#fff9ec', 3.5, .75, 5, 4, 1, -2);
  softbox('#ffdb9d', 4, 4, 2.5, .4, 2, -5);
  softbox('#f8e7d7', 2, 4, 2, 0, 5, 1);
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio, .045).texture;
  pmrem.dispose();
  studio.children.forEach(panel => { panel.geometry.dispose(); panel.material.dispose(); });

  const key = new T.DirectionalLight('#fff0db', 2.2);
  key.position.set(-4,5,4);
  scene.add(key, new T.HemisphereLight('#fff2e1','#3d1d10',1.25));

  function roundedBox(width, height, depth, radius) {
    const x = width / 2 - radius;
    const y = height / 2 - radius;
    const shape = new T.Shape();
    shape.moveTo(-x,-y);
    shape.lineTo(x,-y);
    shape.lineTo(x,y);
    shape.lineTo(-x,y);
    shape.closePath();
    const geometry = new T.ExtrudeGeometry(shape,{
      depth:depth - 2 * radius, bevelEnabled:true, bevelSize:radius,
      bevelThickness:radius, bevelSegments:6, steps:1
    });
    geometry.center();
    return geometry;
  }

  const bottle = new T.Group();
  scene.add(bottle);
  function addPart(geometry, material, y, z = 0) {
    const part = new T.Mesh(geometry, material);
    part.position.set(0,y,z);
    bottle.add(part);
    return part;
  }

  addPart(roundedBox(1.57,2.12,.93,.075), new T.MeshPhysicalMaterial({
    color:'#fff2dc', transmission:1, roughness:.075, ior:1.51,
    thickness:.44, attenuationColor:'#ffcc86', attenuationDistance:2,
    clearcoat:1, clearcoatRoughness:.06, envMapIntensity:1.28
  }), -.31).renderOrder = 2;
  addPart(roundedBox(1.35,1.54,.72,.068), new T.MeshPhysicalMaterial({
    color:'#a34d0c', emissive:'#421807', emissiveIntensity:.15, roughness:.15,
    clearcoat:.84, clearcoatRoughness:.14, envMapIntensity:1.1
  }), -.43);
  addPart(roundedBox(1.5,.14,.89,.04), new T.MeshPhysicalMaterial({
    color:'#ffe3b0', transmission:.75, ior:1.5, roughness:.12, thickness:.24
  }), -1.29);
  addPart(new T.CylinderGeometry(.34,.37,.15,64), new T.MeshStandardMaterial({
    color:'#94653b', metalness:.7, roughness:.24
  }), .79);

  function makeTexture(width, height, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d'),width,height);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return texture;
  }

  const walnut = makeTexture(512,256,(ctx,w,h) => {
    ctx.fillStyle = '#4b2819';
    ctx.fillRect(0,0,w,h);
    for (let x = 0; x < w; x++) {
      const grain = Math.sin(x * .11) * .45 + Math.sin(x * .73) * .2;
      ctx.strokeStyle = grain > 0 ? 'rgba(196,121,64,.28)' : 'rgba(19,7,3,.28)';
      ctx.beginPath();
      ctx.moveTo(x,0);
      ctx.bezierCurveTo(x + grain * 9,h * .34,x - grain * 7,h * .62,x + grain * 6,h);
      ctx.stroke();
    }
  });
  const capProfile = [[0,-.33],[.44,-.33],[.47,-.3],[.47,.29],[.45,.32],[0,.32]];
  addPart(new T.LatheGeometry(capProfile.map(([r,y]) => new T.Vector2(r,y)),72),
    new T.MeshStandardMaterial({ map:walnut, roughness:.49, bumpMap:walnut, bumpScale:.027 }), 1.16);

  const paper = makeTexture(512,400,(ctx,w,h) => {
    ctx.fillStyle = '#e1c69e';
    ctx.fillRect(0,0,w,h);
    for (let i = 0; i < 6500; i++) {
      ctx.fillStyle = i % 2 ? '#fff5de39' : '#78593528';
      ctx.fillRect((i * 79.67) % w,(i * 47.43) % h,2,1);
    }
    ctx.fillStyle = '#2d2019';
    ctx.textAlign = 'center';
    ctx.font = '52px Georgia';
    ctx.fillText('S T I L L  A I R',w / 2,211);
    ctx.font = '18px Georgia';
    ctx.fillText('EAU DE PARFUM',w / 2,266);
  });
  addPart(new T.PlaneGeometry(.85,.665), new T.MeshStandardMaterial({
    map:paper, roughness:.82, bumpMap:paper, bumpScale:.008
  }), -.19,.472);

  const shadow = makeTexture(128,128,(ctx,w,h) => {
    const gradient = ctx.createRadialGradient(w/2,h/2,2,w/2,h/2,w/2);
    gradient.addColorStop(0,'#180d08b0');
    gradient.addColorStop(1,'#180d0800');
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,w,h);
  });
  const ground = new T.Mesh(new T.PlaneGeometry(2.75,1.9),new T.MeshBasicMaterial({
    map:shadow, transparent:true, depthWrite:false
  }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.37;
  scene.add(ground);

  let currentAngle = -.24;
  let goalAngle = currentAngle;
  let frame = 0;
  let lastWidth = 0;
  let lastHeight = 0;
  function draw() {
    frame = 0;
    const width = view.clientWidth;
    const height = view.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    if (width !== lastWidth || height !== lastHeight) {
      lastWidth = width;
      lastHeight = height;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(width,height,false);
    }
    currentAngle += (goalAngle - currentAngle) * .19;
    if (Math.abs(goalAngle - currentAngle) < .002) currentAngle = goalAngle;
    bottle.rotation.y = currentAngle;
    const progress = (currentAngle + .24) / (Math.PI * 2);
    const shift = Math.sin(progress * Math.PI) * (aspect < 1 ? .22 : .43);
    bottle.position.x = shift;
    ground.position.x = shift;
    onTurn(progress);
    renderer.render(scene,camera);
    if (currentAngle !== goalAngle) queueDraw();
  }

  function queueDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  view.append(renderer.domElement);
  new ResizeObserver(queueDraw).observe(view);
  draw();
  return progress => {
    goalAngle = -.24 + progress * Math.PI * 2;
    queueDraw();
  };
}
