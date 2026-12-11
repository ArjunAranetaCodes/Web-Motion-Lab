(() => {
  const banner = document.querySelector('.banner');
  const stage = document.querySelector('.stage');
  const sequence = document.querySelector('.sequence');
  const percent = document.querySelector('.percent');
  const action = document.querySelector('.action');
  const close = document.querySelector('.close-reveal');
  const label = document.querySelector('.action-label');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!window.THREE || motion.matches) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  camera.position.z = 30;
  const smooth = (start, end, value) => {
    const t = THREE.MathUtils.clamp((value - start) / (end - start), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function makePaper(seed, print) {
    const geometry = new THREE.PlaneGeometry(12, 8, 48, 32);
    const flat = geometry.attributes.position.array.slice();
    const folded = new Float32Array(flat.length);
    const folds = Array.from({ length: 13 }, (_, i) => ({
      angle: (i + 0.65 * Math.sin(i * 5.7 + seed)) * Math.PI * 2 / 13,
      height: 0.28 + 0.28 * Math.sin(i * 6.1 + seed)
    }));
    for (let i = 0; i < flat.length; i += 3) {
      const u = flat[i] / 6;
      const v = flat[i + 1] / 4;
      const edge = Math.max(Math.abs(u), Math.abs(v));
      const angle = Math.atan2(v, u) + 1.72 * (1 - edge) + 0.32 * Math.sin(edge * 12 + seed);
      const ridge = folds.reduce((sum, fold) => {
        const distance = Math.abs(Math.sin(angle - fold.angle));
        return sum + Math.max(0, 1 - distance * 7) * fold.height;
      }, 0);
      const buckling = Math.sin(u * 13 + v * 9 + seed) * Math.cos(v * 15 - u * 5);
      const radius = edge * (1.58 + 0.35 * Math.sin(angle * 6 + seed) + 0.25 * buckling) + edge * ridge * 0.5;
      folded[i] = radius * Math.cos(angle) + edge * 0.19 * Math.cos(v * 13);
      folded[i + 1] = radius * Math.sin(angle) * 0.86;
      folded[i + 2] = 1.1 * Math.sqrt(1 - edge * edge) + ridge * 1.35 + 0.43 * buckling + 0.23 * Math.cos(angle * 9 + edge * 18);
    }

    const material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      extensions: { derivatives: true },
      uniforms: { photo: { value: print }, ink: { value: 0 }, alpha: { value: 1 }, highlight: { value: 0 } },
      transparent: true,
      vertexShader: `
        varying vec2 paperUV;
        varying vec3 surface;
        void main() {
          paperUV = uv;
          vec4 point = modelViewMatrix * vec4(position, 1.0);
          surface = point.xyz;
          gl_Position = projectionMatrix * point;
        }
      `,
      fragmentShader: `
        uniform sampler2D photo;
        uniform float ink;
        uniform float alpha;
        uniform float highlight;
        varying vec2 paperUV;
        varying vec3 surface;
        void main() {
          vec3 normal = normalize(cross(dFdx(surface), dFdy(surface)));
          float light = max(0.0, dot(normal, normalize(vec3(-0.55, 0.7, 0.55))));
          float grain = fract(sin(dot(floor(paperUV * 1600.0), vec2(127.1, 311.7))) * 43758.5453);
          vec3 stock = vec3(0.98, 0.955, 0.87) * (0.35 + 0.65 * light) + (grain - 0.5) * 0.055;
          vec3 print = texture2D(photo, paperUV).rgb;
          gl_FragColor = vec4(mix(stock + highlight, print, ink), alpha);
        }
      `
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh, flat, folded };
  }

  const fallback = document.querySelector('.fallback');
  const layouts = [
    { src: fallback.src, description: fallback.alt, seed: 1.8, x: 0.18, y: -0.1 / 12, size: 1, spin: -0.3 },
    { src: 'house-desert.jpg', description: 'A pink adobe house in the New Mexico desert', seed: 3.9, x: 0.37, y: 0.24, size: 0.47, spin: 1.0 },
    { src: 'house-forest.jpg', description: 'A black timber cabin in an evergreen forest', seed: 8.1, x: 0.31, y: -0.30, size: 0.56, spin: -0.8 },
    { src: 'house-city.jpg', description: 'Gabled townhouses along an Amsterdam canal', seed: 2.8, x: -0.36, y: -0.34, size: 0.35, spin: 1.7 },
    { src: 'house-hills.jpg', description: 'A stone farmhouse among the Tuscan hills', seed: 6.3, x: 0.47, y: -0.13, size: 0.30, spin: 2.1 }
  ];
  const loader = new THREE.TextureLoader();
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  Promise.all(layouts.map(({ src }) => loader.loadAsync(src))).then((photos) => {
    const papers = layouts.map((layout, index) => {
      const photo = photos[index];
      photo.anisotropy = anisotropy;
      const paper = { ...layout, ...makePaper(layout.seed, photo), index };
      paper.button = document.createElement('button');
      paper.button.type = 'button';
      paper.button.className = 'paper-hit';
      paper.button.setAttribute('aria-label', 'Unfold paper ' + (index + 1));
      paper.button.addEventListener('click', () => {
        selected = paper;
        action.focus({ preventScroll: true });
        scrollTo({ top: sequence.offsetHeight - banner.offsetHeight, behavior: 'smooth' });
        schedule();
      });
      stage.append(paper.button);
      return paper;
    });
    let selected = papers[0];
    let photoHalfWidth = 0;
    let photoHalfHeight = 0;
    let restoreFocus = false;

    function closeReveal() {
      restoreFocus = true;
      scrollTo({ top: 0, behavior: 'smooth' });
    }

    function dismissFromBackdrop(event) {
      if (close.hidden || event.target.closest('button, a')) return;
      const bounds = stage.getBoundingClientRect();
      const x = event.clientX - bounds.left - bounds.width / 2;
      const y = event.clientY - bounds.top - bounds.height / 2;
      if (Math.abs(x) > photoHalfWidth || Math.abs(y) > photoHalfHeight) closeReveal();
    }

    function dismissWithEscape(event) {
      if (event.key !== 'Escape' || close.hidden) return;
      event.preventDefault();
      closeReveal();
    }

    function draw() {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (!width || !height) return;
      const mobile = width <= 700 && height > width;
      const aspect = width / height;
      const viewHeight = mobile ? 24 : 12;
      const viewWidth = viewHeight * aspect;
      camera.left = -viewWidth / 2;
      camera.right = viewWidth / 2;
      camera.top = viewHeight / 2;
      camera.bottom = -viewHeight / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);

      const distance = sequence.offsetHeight - banner.offsetHeight;
      const p = THREE.MathUtils.clamp(-sequence.getBoundingClientRect().top / Math.max(1, distance), 0, 1);
      const open = smooth(0.08, 0.91, p);
      const finishScale = Math.min(viewWidth * (mobile ? 0.90 : 0.78) / 12, 0.96);
      const drift = smooth(0.0, 0.63, p);
      const pixelsPerUnit = height / viewHeight;
      close.hidden = open < 1;
      photoHalfWidth = 6 * finishScale * pixelsPerUnit;
      photoHalfHeight = 4 * finishScale * pixelsPerUnit;
      for (const paper of papers) {
        const { mesh, button } = paper;
        const main = paper.index === 0;
        const unfolding = paper === selected;
        const morph = unfolding ? open : 0;
        const disperse = unfolding ? 0 : drift;
        const x = main && mobile ? 0.105 : paper.x;
        const y = main && mobile ? -4.1 / viewHeight : paper.y;
        const scale = main ? Math.min(1.52, viewWidth / 6.8) : paper.size * (mobile ? 1.3 : 1);
        const position = mesh.geometry.attributes.position;
        for (let i = 0; i < paper.flat.length; i++) {
          position.array[i] = THREE.MathUtils.lerp(paper.folded[i], paper.flat[i], morph);
        }
        position.needsUpdate = true;
        mesh.position.set(
          viewWidth * (x + Math.sign(x) * disperse * 0.22) * (1 - morph),
          viewHeight * (y + Math.sign(y) * disperse * 0.19) * (1 - morph),
          unfolding || main ? 3 : -0.5
        );
        mesh.scale.setScalar(THREE.MathUtils.lerp(scale, finishScale, morph));
        mesh.rotation.set(
          (main ? 0.16 : 0.25) * (1 - morph),
          (main ? -0.32 : 0.35) * (1 - morph),
          (paper.spin + disperse) * (1 - morph) + 0.15 * Math.sin(morph * Math.PI)
        );
        mesh.material.uniforms.ink.value = unfolding ? smooth(0.30, 0.88, p) : 0;
        mesh.material.uniforms.alpha.value = 1 - disperse;
        mesh.visible = disperse < 1;
        button.hidden = unfolding ? morph >= 0.35 : disperse >= 0.85;
        button.style.left = (width / 2 + mesh.position.x * pixelsPerUnit) + 'px';
        button.style.top = (height / 2 - mesh.position.y * pixelsPerUnit) + 'px';
        button.style.width = Math.max(44, scale * 3.7 * pixelsPerUnit) + 'px';
        button.style.height = Math.max(44, scale * 3.4 * pixelsPerUnit) + 'px';
        button.style.zIndex = unfolding || main ? '2' : '1';
        mesh.material.uniforms.highlight.value = !button.hidden && button.matches(':hover, :focus-visible') ? 0.14 : 0;
      }
      if (restoreFocus && p <= 0.01) {
        restoreFocus = false;
        selected.button.focus({ preventScroll: true });
      }
      const description = p >= 0.88 ? selected.description : layouts[0].description;
      if (fallback.alt !== description) fallback.alt = description;
      banner.style.setProperty('--reveal', p);
      banner.style.setProperty('--intro', 1 - smooth(0.11, 0.58, p));
      percent.textContent = Math.round(p * 100) + '%';
      label.textContent = p >= 0.98 ? 'Replay' : 'Unfold';
      action.hash = p >= 0.98 ? '#top' : '#reveal';
      renderer.render(scene, camera);
    }

    let frame = 0;
    function schedule() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        draw();
      });
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.domElement.setAttribute('aria-hidden', 'true');
    stage.prepend(renderer.domElement);
    stage.addEventListener('pointerover', schedule);
    stage.addEventListener('pointerout', schedule);
    stage.addEventListener('focusin', schedule);
    stage.addEventListener('focusout', schedule);
    document.body.classList.add('is-live');
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    close.addEventListener('click', closeReveal);
    banner.addEventListener('click', dismissFromBackdrop);
    addEventListener('keydown', dismissWithEscape);
    action.addEventListener('click', (event) => {
      event.preventDefault();
      if (action.hash === '#top') {
        closeReveal();
      } else {
        scrollTo({ top: sequence.offsetHeight - banner.offsetHeight, behavior: 'smooth' });
      }
    });
    const showFallback = () => {
      document.body.classList.remove('is-live');
      close.hidden = true;
      close.removeEventListener('click', closeReveal);
      banner.removeEventListener('click', dismissFromBackdrop);
      removeEventListener('keydown', dismissWithEscape);
      stage.replaceChildren();
      fallback.alt = layouts[0].description;
      stage.removeEventListener('pointerover', schedule);
      stage.removeEventListener('pointerout', schedule);
      stage.removeEventListener('focusin', schedule);
      stage.removeEventListener('focusout', schedule);
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
      motion.removeEventListener('change', showFallback);
      cancelAnimationFrame(frame);
    };
    motion.addEventListener('change', showFallback);
    renderer.domElement.addEventListener('webglcontextlost', showFallback, { once: true });
    draw();
  }, undefined, () => renderer.dispose());
})();
