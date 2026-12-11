const chapters = [
  { eyebrow:'A journey into the dark', title:'The Hollow<br><em>Passage</em>', story:'The observatory fell silent long ago. Deep beneath it, a light still burns.', action:'Begin the descent', camera:[12,5,18], look:[-3,4,-12] },
  { eyebrow:'Beneath the observatory', title:'A Sky of<br><em>Stone</em>', story:'The arches once held a map of the sky. The stars have slipped through its cracks.', action:'Follow the light', camera:[7,4,3], look:[-2,6,-18] },
  { eyebrow:'Beyond the doorway', title:'The First<br><em>Light</em>', story:'A still sea stretches before you. The sun is rising over a world you’ve never seen.', action:'Look toward the beacon' },
  { eyebrow:'Along the coast', title:'The Last<br><em>Beacon</em>', story:'On a rocky headland, a lighthouse still keeps watch over the sea.', action:'Enter the light' }
];
const select = (id) => document.getElementById(id);
const chapterButtons = [...document.querySelectorAll('[data-chapter]')];
let active = 0;
let crossDoor;
let loopThroughBeacon;
let crossing = false;
function requestChapter(index) {
  if (crossing || index === active) return;
  if (index === 2 && active < 2 && crossDoor && !reduced.matches) crossDoor();
  else if (index === 0 && active === chapters.length - 1 && loopThroughBeacon && !reduced.matches) loopThroughBeacon();
  else showChapter(index);
}
function showChapter(index) {
  active = index;
  document.body.classList.toggle('beyond', index >= 2);
  const chapter = chapters[active];
  select('eyebrow').textContent = chapter.eyebrow;
  select('title').innerHTML = chapter.title;
  select('story').textContent = chapter.story;
  select('advance').textContent = chapter.action;
  chapterButtons.forEach((button, i) => {
    if (i === index) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
}
function move(direction) {
  requestChapter(Math.max(0, (active + direction) % chapters.length));
}
showChapter(0);
chapterButtons.forEach((button, i) => button.onclick = () => requestChapter(i));
select('advance').onclick = () => requestChapter((active + 1) % chapters.length);
addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (['ArrowDown','ArrowRight','PageDown'].includes(event.key)) move(1);
  if (['ArrowUp','ArrowLeft','PageUp'].includes(event.key)) move(-1);
});
let wheelAt = 0;
addEventListener('wheel', (event) => {
  const now = performance.now();
  if (!event.ctrlKey && Math.abs(event.deltaY) >= 4 && now - wheelAt > 450) move(Math.sign(event.deltaY));
  if (!event.ctrlKey && Math.abs(event.deltaY) >= 4) wheelAt = now;
}, { passive:true });
let touchStart = 0;
addEventListener('touchstart', (event) => { touchStart = event.changedTouches[0].clientY; }, { passive:true });
addEventListener('touchend', (event) => {
  const distance = touchStart - event.changedTouches[0].clientY;
  if (Math.abs(distance) > 65) move(Math.sign(distance));
}, { passive:true });

let audio, volume, playing = false;
const sound = select('sound');
sound.onclick = async () => {
  sound.disabled = true;
  try {
    if (!audio) {
      audio = new AudioContext();
      volume = audio.createGain();
      volume.gain.value = 0;
      volume.connect(audio.destination);
      for (const [frequency, level] of [[44,.7],[65.8,.23],[87.6,.14],[131.7,.05]]) {
        const tone = audio.createOscillator();
        const mix = audio.createGain();
        tone.frequency.value = frequency;
        mix.gain.value = level;
        tone.connect(mix).connect(volume);
        tone.start();
      }
    }
    if (!playing) await audio.resume();
    playing = !playing;
    volume.gain.setTargetAtTime(playing ? .2 : 0, audio.currentTime, .17);
    sound.setAttribute('aria-pressed', String(playing));
    sound.querySelector('span').textContent = playing ? 'on' : 'off';
  } catch {
    sound.querySelector('span').textContent = 'unavailable';
  } finally {
    sound.disabled = false;
  }
};

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = select('world');
import('./three.module.min.js').then(buildWorld).catch(() => {
  canvas.hidden = true;
});

function buildWorld(T) {
  const renderer = new T.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
  renderer.setClearColor(0x10111d);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0x151626,.023);
  const camera = new T.PerspectiveCamera(47,1,.1,140);
  const look = new T.Vector3(...chapters[0].look);
  const target = new T.Vector3();
  camera.position.set(...chapters[0].camera);
  scene.add(new T.HemisphereLight(0xa3add8,0x36243a,1.8));
  const moonlight = new T.DirectionalLight(0xa2acff,2.1);
  moonlight.position.set(5,10,-24);
  scene.add(moonlight);
  const fill = new T.DirectionalLight(0x777699,.8);
  fill.position.set(10,2,8);
  scene.add(fill);

  let seed = 4527;
  const random = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const surface = document.createElement('canvas');
  surface.width = surface.height = 128;
  const ctx = surface.getContext('2d');
  ctx.fillStyle = '#b8b6bc';
  ctx.fillRect(0,0,128,128);
  for (let i=0; i<3600; i++) {
    const shade = 50 + Math.floor(random()*160);
    ctx.fillStyle = 'rgba('+shade+','+shade+','+shade+',.42)';
    ctx.fillRect(random()*128,random()*128,1+random()*4,1+random()*3);
  }
  const texture = new T.CanvasTexture(surface);
  texture.colorSpace = T.SRGBColorSpace;
  const stone = new T.MeshStandardMaterial({color:0x676976,map:texture,bumpMap:texture,bumpScale:.13,roughness:.97});
  const unit = new T.BoxGeometry(1,1,1);
  const blocks = [];
  const object = new T.Object3D();
  const tint = new T.Color();
  function block(x,y,z,width,height,depth,angle=0) {
    blocks.push([x,y,z,width,height,depth,angle,.45+random()*.55]);
  }
  function pier(x,z,base,height,width,depth) {
    const count = Math.round(height/.67);
    const course = height/count;
    for (let i=0; i<count; i++) {
      const y = base+(i+.5)*course;
      block(x+(random()-.5)*.13,y,z,width*(.92+random()*.13),course*.96,depth*(.94+random()*.12));
    }
    block(x,base+height-.3,z,width*1.3,.3,depth*1.28);
    block(x,base+.3,z,width*1.38,.55,depth*1.32);
  }
  function arcade(x,z,spring,radius,depth,base,broken=false) {
    pier(x-radius,z,base,spring-base,1.06,depth);
    pier(x+radius,z,base,spring-base,1.06,depth);
    const count = 24;
    for (let i=0; i<count; i++) {
      if (broken && i>8 && i<13) continue;
      const angle = (i+.5)*Math.PI/count;
      for (const [r, width, d] of [[radius,.88,depth],[radius+.59,.27,depth*1.16]]) {
        block(x+Math.cos(angle)*r,spring+Math.sin(angle)*r,z,width,r*Math.PI/count*.99,d,angle);
      }
    }
  }

  // A narrow causeway runs through repeated, partially collapsed stone bays.
  for (let row=0; row<111; row++) {
    const z=15-row*.48;
    for (let col=0; col<7; col++) {
      block((col-3)*.55+(random()-.5)*.05,-.16+random()*.055,z,.526,.26,.462,(random()-.5)*.045);
    }
    for (const side of [-1,1]) {
      block(side*2.05,.012,z,.26,.25,.47);
      block(side*1.92,-.44,z,.39,.3,.46);
      if (row%7===0) {
        block(side*2.03,.27,z,.43,.32,.47);
        block(side*2.03,.62,z,.33,.43+random()*.15,.35);
        block(side*2.03,.92,z,.38,.17,.39);
      }
    }
  }
  block(0,-.87,-11.4,3.95,1.03,53.4);
  for (let z=12;z>-36;z-=6.7) {
    pier(-1.45,z,-13,12.15,1.06,1.55);
    pier(1.45,z,-13,12.15,1.06,1.55);
  }
  for (let i=0;i<8;i++) arcade(-7,10-i*6.2,6.9+i*.1,4.1,1.36,-11,i%3===1);
  for (let i=0;i<6;i++) arcade(-18,6-i*8.2,10,5.7,1.85,-16,i%2===0);
  for (let i=0;i<4;i++) arcade(14,-18-i*7,3.8,4.5,1.1,-16,i%2===0);
  for (let i=0;i<3;i++) arcade(0,-33-i*1.05,3.7,2.2,.93,-9);
  for (let i=0;i<95;i++) {
    block(-15+random()*37,-9-random()*8,12-random()*65,1+random()*3,1+random()*6,1+random()*4,random());
  }

  const masonry = new T.InstancedMesh(unit,stone,blocks.length);
  blocks.forEach(([x,y,z,w,h,d,angle,shade],i) => {
    object.position.set(x,y,z);
    object.scale.set(w,h,d);
    object.rotation.z = angle;
    object.updateMatrix();
    masonry.setMatrixAt(i,object.matrix);
    masonry.setColorAt(i,tint.setRGB(shade*.91,shade*.94,shade));
  });
  scene.add(masonry);

  function glowTexture() {
    const image = document.createElement('canvas');
    image.width = image.height = 128;
    const context = image.getContext('2d');
    const gradient = context.createRadialGradient(64,64,0,64,64,64);
    gradient.addColorStop(0,'rgba(255,255,255,1)');
    gradient.addColorStop(.28,'rgba(255,255,255,.28)');
    gradient.addColorStop(1,'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0,0,128,128);
    return new T.CanvasTexture(image);
  }
  const glowMap = glowTexture();
  function haze(x,y,z,w,h,color,opacity) {
    const material = new T.SpriteMaterial({map:glowMap,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false});
    const sprite = new T.Sprite(material);
    sprite.position.set(x,y,z);
    sprite.scale.set(w,h,1);
    scene.add(sprite);
    return sprite;
  }
  haze(0,3,-32.6,17,18,0x6648fc,.49);
  haze(0,3,-32.4,7,12,0xa79bff,.8);
  haze(-8,2,-12,22,25,0x555892,.18);
  haze(7,-5,-22,28,9,0x7472ce,.24);
  haze(-4,-5,-8,31,8,0x4e50a2,.18);

  const opening = new T.Shape();
  opening.moveTo(-1.74,.04);
  opening.lineTo(1.74,.04);
  opening.lineTo(1.74,3.7);
  opening.absarc(0,3.7,1.74,0,Math.PI,false);
  opening.lineTo(-1.74,.04);
  const lightMaterial = new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{time:{value:0}},
    vertexShader:'varying vec2 p; void main(){p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      uniform float time;
      varying vec2 p;
      void main(){
        float streak=sin(p.x*47.+sin(p.y*2.+time)*1.7)*.046;
        float core=exp(-abs(p.x)*.75);
        float lower=exp(-p.y*.6);
        vec3 color=mix(vec3(.32,.24,.65),vec3(.94,.87,1.),core*.56+lower*.34+streak);
        gl_FragColor=vec4(color,1.);
      }`
  });
  const portal = new T.Mesh(new T.ShapeGeometry(opening,32),lightMaterial);
  portal.position.z = -35.6;
  scene.add(portal);
  const lamp = new T.PointLight(0x9271ff,180,22);
  lamp.position.set(0,3,-33);
  scene.add(lamp);

  // A suspended armillary sphere identifies the ruined observatory.
  const armillary = new T.Group();
  armillary.position.set(0,11,-29);
  const bronze = new T.MeshStandardMaterial({color:0x767081,metalness:.5,roughness:.5});
  for (const angles of [[.1,0,.1],[.66,.5,0],[-.9,.9,.4],[0,1.52,-.35]]) {
    const ring = new T.Mesh(new T.TorusGeometry(2.65,.072,8,72),bronze);
    ring.rotation.set(...angles);
    armillary.add(ring);
  }
  const star = new T.Mesh(new T.IcosahedronGeometry(.29,0),new T.MeshBasicMaterial({color:0xc1aeff}));
  armillary.add(star);
  scene.add(armillary);
  haze(0,11,-29,4,4,0x8574ff,.4);

  const traveler = new T.Group();
  traveler.position.set(.25,0,-1.2);
  const cloth = new T.MeshStandardMaterial({color:0x241e34,roughness:1});
  const cloak = new T.Mesh(new T.CylinderGeometry(.17,.45,1.18,9,1),cloth);
  cloak.position.y= .72;
  traveler.add(cloak);
  const hood = new T.Mesh(new T.SphereGeometry(.21,12,9),cloth);
  hood.scale.set(.85,1.12,1);
  hood.position.y=1.43;
  traveler.add(hood);
  const lantern = new T.Mesh(new T.OctahedronGeometry(.09),new T.MeshBasicMaterial({color:0xffd6a8}));
  lantern.position.set(.38,.69,-.13);
  traveler.add(lantern);
  const amber = new T.PointLight(0xffa45b,11,4);
  amber.position.copy(lantern.position);
  traveler.add(amber);
  scene.add(traveler);
  const lanternGlow = haze(.63,.69,-1.33,.8,.8,0xffb17c,.56);

  const dustPositions = new Float32Array(1350*3);
  for(let i=0;i<dustPositions.length;i+=3) {
    dustPositions.set([(random()-.5)*75,random()*28-8,14-random()*83],i);
  }
  const dustGeometry = new T.BufferGeometry();
  dustGeometry.setAttribute('position',new T.BufferAttribute(dustPositions,3));
  const dust = new T.Points(dustGeometry,new T.PointsMaterial({
    color:0xc4bcf1,map:glowMap,size:.17,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending
  }));
  scene.add(dust);

  const coast = new T.Scene();
  coast.background = new T.Color(0xe2ac9d);
  coast.fog = new T.FogExp2(0xd8a5a1,.009);
  const coastCamera = new T.PerspectiveCamera(49,1,.1,300);
  coastCamera.position.set(1,3.4,9);
  const sea = new T.Mesh(new T.PlaneGeometry(540,540),new T.ShaderMaterial({
    uniforms:{time:{value:0}},
    vertexShader:`
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform float time;
      varying vec3 world;
      void main(){
        float depth=max(0.,9.-world.z);
        float waves=sin(world.z*3.8+sin(world.x*.42)*1.6+time);
        waves+=sin(world.z*7.1+world.x*.8-time*.6)*.35;
        float shimmer=pow(max(0.,waves*.73),4.);
        float path=exp(-abs(world.x-depth*.14)*.095);
        vec3 water=mix(vec3(.14,.23,.32),vec3(.67,.47,.50),1.-exp(-depth*.021));
        water+=vec3(1.,.66,.44)*shimmer*path*.38;
        gl_FragColor=vec4(water,1.);
      }`
  }));
  sea.rotation.x = -Math.PI/2;
  sea.position.z = -65;
  coast.add(sea);

  const sky = new T.Mesh(new T.SphereGeometry(210,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 direction;
      void main(){
        vec3 ray=normalize(direction);
        float altitude=clamp(ray.y,0.,1.);
        vec3 sky=mix(vec3(.98,.63,.46),vec3(.25,.29,.49),pow(altitude,.52));
        float sun=distance(ray,normalize(vec3(.14,.10,-1.)));
        float disc=1.-smoothstep(.051,.054,sun);
        sky=mix(sky,vec3(1.,.94,.79),min(1.,exp(-sun*10.)*.55+disc*.9));
        gl_FragColor=vec4(sky,1.);
      }`
  }));
  sky.renderOrder = -1;
  coast.add(sky);
  coast.add(new T.HemisphereLight(0xffd4be,0x464064,2.1));
  const sunrise = new T.DirectionalLight(0xffb68d,2.7);
  sunrise.position.set(4,5,-12);
  coast.add(sunrise);
  const basalt = new T.MeshStandardMaterial({color:0x443e55,roughness:1,flatShading:true});
  const islandShape = new T.DodecahedronGeometry(1,0);
  for (let i=0;i<25;i++) {
    const island = new T.Mesh(islandShape,basalt);
    const side = i%2 ? -1 : 1;
    island.position.set(side*(6+random()*39),-1.5,-8-random()*85);
    island.scale.set(2+random()*7,1+random()*6,2+random()*7);
    island.rotation.y = random()*Math.PI;
    coast.add(island);
  }

  // The beacon sits outside the first view, on a headland to the right.
  const headland = new T.Group();
  headland.position.set(41,0,-28);
  coast.add(headland);
  const rock = new T.Mesh(islandShape,basalt);
  rock.scale.set(14,6,10);
  rock.position.y = -2.4;
  rock.rotation.y = .4;
  headland.add(rock);

  const limestone = new T.MeshStandardMaterial({color:0xc7a391,roughness:.94});
  const metal = new T.MeshStandardMaterial({color:0x534252,roughness:.8});
  const glass = new T.MeshBasicMaterial({color:0xffd69d});
  function beaconSection(top,bottom,height,y,material) {
    const section = new T.Mesh(new T.CylinderGeometry(top,bottom,height,12),material);
    section.position.y = y;
    headland.add(section);
  }
  beaconSection(2.1,2.4,1.4,3.2,metal);
  beaconSection(1.22,1.77,8.2,7.9,limestone);
  for (let i=0;i<3;i++) {
    const y = 5.4+i*2.3;
    const radius = 1.77-(y-3.8)*.55/8.2;
    beaconSection(radius+.035,radius+.07,.22,y,metal);
  }
  beaconSection(1.68,1.39,.4,12.15,metal);
  beaconSection(1.05,1.05,1.25,12.91,glass);
  beaconSection(.2,1.53,1.05,14.05,metal);
  const mullionGeometry = new T.CylinderGeometry(.042,.042,1.25,6);
  for (let i=0;i<8;i++) {
    const angle = i*Math.PI/4;
    const mullion = new T.Mesh(mullionGeometry,metal);
    mullion.position.set(Math.cos(angle)*1.07,12.91,Math.sin(angle)*1.07);
    headland.add(mullion);
  }
  const beaconGlow = new T.Sprite(new T.SpriteMaterial({
    map:glowMap,color:0xffbb70,transparent:true,opacity:.62,depthWrite:false,blending:T.AdditiveBlending
  }));
  beaconGlow.position.set(0,12.9,0);
  beaconGlow.scale.set(9,9,1);
  headland.add(beaconGlow);

  const whiteout = select('whiteout');
  const startPosition = new T.Vector3();
  const startLook = new T.Vector3();
  const doorCenter = new T.Vector3(0,2.65,-35.6);
  const doorway = new T.Vector3(0,2.65,-34.7);
  let crossingAt;
  crossDoor = () => {
    startPosition.copy(camera.position);
    startLook.copy(look);
    crossingAt = performance.now();
    crossing = true;
    document.body.classList.add('crossing');
  };
  const ease = (amount) => amount*amount*(3-2*amount);
  const pointer = new T.Vector2();
  addEventListener('pointermove',(event) => pointer.set(event.clientX/innerWidth-.5,event.clientY/innerHeight-.5),{passive:true});
  function resize() {
    camera.aspect = innerWidth/innerHeight;
    camera.fov = camera.aspect < .9 ? 62 : 47;
    camera.updateProjectionMatrix();
    coastCamera.aspect = camera.aspect;
    coastCamera.updateProjectionMatrix();
    renderer.setSize(innerWidth,innerHeight,false);
  }
  addEventListener('resize',resize);
  resize();
  let previous = performance.now();
  let coastYaw = -.021;
  let coastPitch = -.009;
  const coastLook = new T.Vector3();
  const coastOrigin = coastCamera.position.clone();
  const lanternCenter = beaconGlow.getWorldPosition(new T.Vector3());
  const lanternApproach = coastOrigin.clone().sub(lanternCenter).setLength(1.8).add(lanternCenter);
  const startingView = new T.Vector3();
  const openingPosition = new T.Vector3(...chapters[0].camera);
  const openingLook = new T.Vector3();
  let loopingAt = null;
  loopThroughBeacon = () => {
    coastCamera.getWorldDirection(startingView).multiplyScalar(34).add(coastOrigin);
    loopingAt = performance.now();
    crossing = true;
    document.body.classList.add('crossing');
  };

  renderer.setAnimationLoop((now) => {
    const time = now*.001;
    const blend = reduced.matches ? 1 : 1-Math.exp(-Math.min(now-previous,100)*.002);
    const chapter = chapters[active];
    const mobile = camera.aspect < .9;
    previous = now;
    if (loopingAt !== null) {
      const elapsed = reduced.matches ? 4100 : now-loopingAt;
      if (elapsed < 1950) {
        const approach = Math.min(1,elapsed/1750);
        coastCamera.position.lerpVectors(coastOrigin,lanternApproach,ease(approach));
        coastLook.lerpVectors(startingView,lanternCenter,ease(Math.min(1,approach*2.1)));
        coastCamera.lookAt(coastLook);
        sea.material.uniforms.time.value = time*.7;
        whiteout.style.opacity = ease(Math.max(0,(approach-.76)/.24));
        renderer.render(coast,coastCamera);
        return;
      }
      if (active !== 0) showChapter(0);
      const retreat = Math.min(1,(elapsed-1950)/2150);
      openingLook.set(...chapters[0].look);
      if (mobile) openingLook.set(0,3.8,chapters[0].look[2]);
      camera.position.lerpVectors(doorway,openingPosition,ease(retreat));
      look.lerpVectors(doorCenter,openingLook,ease(retreat));
      camera.lookAt(look);
      whiteout.style.opacity = 1-ease(Math.min(1,retreat/.42));
      renderer.render(scene,camera);
      if (retreat === 1) {
        loopingAt = null;
        crossing = false;
        coastCamera.position.copy(coastOrigin);
        coastYaw = -.021;
        coastPitch = -.009;
        document.body.classList.remove('crossing');
      }
      return;
    }
    if (crossing) {
      const elapsed = reduced.matches ? 2700 : now-crossingAt;
      if (elapsed < 1700) {
        const approach = Math.min(1,elapsed/1700);
        camera.position.lerpVectors(startPosition,doorway,ease(approach));
        look.lerpVectors(startLook,doorCenter,ease(Math.min(1,approach*2.8)));
        camera.lookAt(look);
        whiteout.style.opacity = ease(Math.max(0,(approach-.78)/.22));
        renderer.render(scene,camera);
        return;
      }
      if (active !== 2) showChapter(2);
      const reveal = Math.min(1,Math.max(0,(elapsed-1880)/820));
      whiteout.style.opacity = 1-ease(reveal);
      if (reveal === 1) {
        crossing = false;
        document.body.classList.remove('crossing');
      }
    }
    if (active >= 2) {
      if (!reduced.matches) sea.material.uniforms.time.value = time*.7;
      const yaw = active === 3 ? (mobile ? .79 : .63) : -.021;
      const pitch = active === 3 ? .095 : -.009;
      coastYaw = T.MathUtils.lerp(coastYaw,yaw,blend);
      coastPitch = T.MathUtils.lerp(coastPitch,pitch,blend);
      const parallax = reduced.matches ? 0 : pointer.x*.012;
      coastLook.set(Math.sin(coastYaw+parallax),coastPitch,-Math.cos(coastYaw+parallax));
      coastCamera.lookAt(coastLook.add(coastCamera.position));
      renderer.render(coast,coastCamera);
      return;
    }
    coastYaw = -.021;
    coastPitch = -.009;
    target.set(...chapter.camera);
    if (!reduced.matches) {
      target.x += pointer.x*.72;
      target.y -= pointer.y*.43;
    }
    camera.position.lerp(target,blend);
    target.set(...chapter.look);
    if (mobile) target.set(0,3.8,chapter.look[2]);
    look.lerp(target,blend);
    camera.lookAt(look);
    if (!reduced.matches) {
      armillary.rotation.y = time*.13;
      armillary.rotation.z = Math.sin(time*.2)*.13;
      dust.position.y = Math.sin(time*.2)*.7;
      dust.position.x = Math.cos(time*.14)*.5;
      lightMaterial.uniforms.time.value = time;
      amber.intensity = 10+Math.sin(time*5)*1.8;
      lanternGlow.material.opacity = .54+Math.sin(time*5)*.12;
    }
    renderer.render(scene,camera);
  });
}

