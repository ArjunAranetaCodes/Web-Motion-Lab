const canvas = document.querySelector("canvas");
const gl = canvas?.getContext("webgl", { alpha: false, antialias: false });

if ("IntersectionObserver" in window) {
  const story = document.querySelector(".story");
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    story.classList.add("is-revealed");
    observer.disconnect();
  }, { threshold: .15 });
  observer.observe(story);
}

if (gl) {
  try {
    runScene(gl, canvas);
  } catch (error) {
    console.warn("STILL plate model unavailable", error);
  }
}

function runScene(gl, canvas) {
  const vertex = `
    attribute vec2 position;
    void main() { gl_Position = vec4(position, 0., 1.); }
  `;
  const fragment = `
    precision highp float;
    uniform vec2 resolution;
    uniform float yaw, pitch, distanceToObject, macro, lightSweep, cutlery, serving, changeCourse;
    uniform sampler2D meal, scallops;
    const vec3 center = vec3(0., 0., 0.);
    float surface(vec3 p) {
      float r = length(p.xz);
      float ridge = .135 * smoothstep(.61, 1., r);
      float midline = -.016 + ridge;
      vec2 edge = vec2(r - .983, abs(p.y - midline) - .012);
      float dish = length(max(edge, 0.)) + min(max(edge.x, edge.y), 0.) - .015;
      vec2 foot = vec2(abs(r - .51) - .025, abs(p.y + .047) - .017);
      float footRing = length(max(foot, 0.)) + min(max(foot.x, foot.y), 0.) - .009;
      return min(dish, footRing);
    }
    vec3 normalAt(vec3 p) {
      vec2 e = vec2(.0015, 0.);
      return normalize(vec3(
        surface(p + e.xyy) - surface(p - e.xyy),
        surface(p + e.yxy) - surface(p - e.yxy),
        surface(p + e.yyx) - surface(p - e.yyx)
      ));
    }
    float noise(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }
    float lightPanel(vec3 reflection, vec3 direction, float sharpness) {
      return pow(max(dot(reflection, normalize(direction)), 0.), sharpness);
    }
    vec3 shade(vec3 p, vec3 n, vec3 ray) {
      float radius = length(p.xz);
      vec3 reflected = reflect(ray, n);
      vec2 clay = (p.xz + vec2(p.y * .41, p.y * .66)) * 78.;
      vec2 cell = floor(clay);
      vec2 fleckCenter = mix(vec2(.2), vec2(.8), vec2(noise(cell), noise(cell + 21.)));
      float flecks = step(.75, noise(cell + 54.)) *
        (1. - smoothstep(.065, .17, length(fract(clay) - fleckCenter)));
      float band = smoothstep(.979, .992, radius);
      vec3 glaze = mix(vec3(.88,.735,.53), vec3(.48,.205,.085), band);
      glaze = mix(glaze, vec3(.29,.13,.066), flecks * .83);
      glaze *= .98 + .028 * noise(floor(clay * 3.4));
      float diffuse = max(dot(n, normalize(vec3(-.72,.95,.44))), 0.);
      float softbox = lightPanel(reflected, vec3(-.95 + lightSweep,.8,.5), 12.);
      float rimLight = lightPanel(reflected, vec3(.8,.5,-.6), 22.);
      return glaze * (.58 + diffuse * .42) + vec3(.98,.86,.66) * (softbox * .13 + rimLight * .11);
    }
    float taperedCapsule(vec2 p, vec2 a, vec2 b, float base, float tip) {
      vec2 line = b - a;
      float t = clamp(dot(p - a, line) / dot(line, line), 0., 1.);
      return length(p - a - line * t) - mix(base, tip, t);
    }
    float utensil(vec2 p, bool spoon) {
      float handle = taperedCapsule(p, vec2(0., -.17), vec2(0., .555), .020, .043);
      float neck = taperedCapsule(p, vec2(0., -.37), vec2(0., -.16), .032, .020);
      if (spoon) {
        float width = mix(.127, .106, smoothstep(-.49, -.32, p.y));
        vec2 bowl = (p - vec2(0., -.465)) / vec2(width, .196);
        return min(min(handle, neck), (length(bowl) - 1.) * width);
      }
      vec2 shoulder = (p - vec2(0., -.348)) / vec2(.101, .091);
      float head = max((length(shoulder) - 1.) * .091, -.365 - p.y);
      for (int tine = 0; tine < 4; tine++) {
        float x = (float(tine) - 1.5) * .057;
        float tip = -.642 + .015 * abs(float(tine) - 1.5);
        head = min(head, taperedCapsule(p, vec2(x, -.345), vec2(x * 1.05, tip), .016, .009));
      }
      return min(min(handle, neck), head);
    }
    float steelSurface(vec3 p, bool spoon) {
      float tip = smoothstep(.10, .39, -p.z);
      float arch = .022 * sin(clamp((p.z + .18) / .76, 0., 1.) * 3.14159);
      vec2 bowl = (p.xz - vec2(0., -.465)) / vec2(.127, .196);
      float well = max(0., 1. - dot(bowl, bowl));
      float centerHeight = .023 + arch + (spoon ? tip * .041 - well * .050 : tip * .027);
      float thickness = mix(.018, .010, tip);
      vec2 edge = vec2(utensil(p.xz, spoon) + .005, abs(p.y - centerHeight) - thickness + .005);
      return length(max(edge, 0.)) + min(max(edge.x, edge.y), 0.) - .005;
    }
    vec3 setUtensil(vec3 table, vec2 p, vec3 view, bool spoon) {
      if (abs(p.x) > .29 || abs(p.y) > .83 || view.y >= -.22) return table;
      float contact = 1. - smoothstep(0., .013, utensil(p - vec2(.009,.007), spoon));
      float castShadow = 1. - smoothstep(-.007, .043, utensil(p - vec2(.027,.021), spoon));
      table *= 1. - cutlery * (.22 * contact + .24 * castShadow);
      vec3 point = vec3(p.x, 0., p.y);
      float t = .10 / view.y;
      float distanceToSteel = 1.;
      for (int step = 0; step < 35; step++) {
        distanceToSteel = steelSurface(point + t * view, spoon);
        if (distanceToSteel < .00065 || t >= 0.) break;
        t += max(.0005, distanceToSteel * .60);
      }
      if (distanceToSteel >= .00065 || t >= 0.) return table;
      point += t * view;
      vec2 delta = vec2(.001, 0.);
      vec3 normal = normalize(vec3(
        steelSurface(point + delta.xyy, spoon) - steelSurface(point - delta.xyy, spoon),
        steelSurface(point + delta.yxy, spoon) - steelSurface(point - delta.yxy, spoon),
        steelSurface(point + delta.yyx, spoon) - steelSurface(point - delta.yyx, spoon)));
      vec3 reflection = reflect(view, normal);
      float window = lightPanel(reflection, vec3(-.58,.72,-.34), 10.);
      float strip = lightPanel(reflection, vec3(.44,.62,.68), 31.);
      float ceiling = smoothstep(.05,.94, reflection.y);
      float grain = (noise(vec2(floor(point.x * 2250.), floor(point.z * 85.))) - .5) * .035;
      vec3 silver = mix(vec3(.22,.18,.15), vec3(.69,.70,.68), ceiling);
      silver += vec3(.92,.89,.81) * (window * .44 + strip * .37) + grain;
      return mix(table, silver, cutlery);
    }
    void main() {
      vec2 uv = (gl_FragCoord.xy - .5 * resolution) / min(resolution.x, resolution.y);
      vec3 eye = center + distanceToObject * vec3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch));
      vec3 target = center + macro * vec3(.54, .043, .21);
      vec3 front = normalize(target - eye);
      vec3 right = normalize(cross(front, vec3(0.,1.,0.)));
      vec3 up = cross(right, front);
      vec3 ray = normalize(front * 1.52 + right * uv.x + up * uv.y);
      vec3 col = mix(vec3(.145,.085,.063), vec3(.46,.265,.16), exp(-2.8 * length(uv + vec2(.27,-.13))));
      float floorT = (-.075 - eye.y) / ray.y;
      if (ray.y < 0. && floorT > 0.) {
        vec3 floorPoint = eye + floorT * ray;
        float footprint = length(floorPoint.xz - vec2(.13,-.12));
        float shadow = smoothstep(.72,1.49,footprint);
        float floorBlend = exp(-.20 * length(floorPoint.xz));
        float pool = exp(-.48 * length(floorPoint.xz + vec2(1.15,-.1)));
        vec3 table = mix(vec3(.22,.115,.072), vec3(.50,.31,.19), pool);
        col = mix(col, table * mix(.56, 1., shadow), floorBlend);
        if (cutlery > .001) {
          vec2 setting = vec2(dot(floorPoint, right), dot(floorPoint.xz, vec2(sin(yaw), cos(yaw))));
          float separation = 1.26 + (1. - cutlery) * .33;
          vec3 view = vec3(dot(ray, right), ray.y, dot(ray.xz, vec2(sin(yaw), cos(yaw))));
          col = setUtensil(col, setting + vec2(separation, 0.), view, false);
          col = setUtensil(col, setting - vec2(separation, 0.), view, true);
        }
      }
      vec3 fromCenter = eye - center;
      float b = dot(fromCenter, ray);
      float discriminant = b*b - dot(fromCenter, fromCenter) + 1.055*1.055;
      if (discriminant > 0.) {
        float t = max(0., -b - sqrt(discriminant));
        float farT = -b + sqrt(discriminant);
        for (int i = 0; i < 70; i++) {
          vec3 p = eye + ray * t;
          float d = surface(p);
          if (d < .0011) {
            col = shade(p, normalAt(p), ray);
            break;
          }
          t += d * .77;
          if (t > farT || (ray.y < 0. && t > floorT)) break;
        }
      }
      if (serving > .001 && ray.y < -.03) {
        bool second = changeCourse >= .5;
        float swap = second ? smoothstep(.5, 1., changeCourse) : 1. - smoothstep(0., .5, changeCourse);
        float visibility = serving * swap;
        float lift = .044 + (1. - visibility) * .16;
        vec3 foodPoint = eye + ray * ((lift - eye.y) / ray.y);
        vec2 heading = vec2(sin(yaw), cos(yaw));
        vec2 size = second ? vec2(1.54, 1.03) : vec2(1.29, 1.25);
        float drift = (1. - swap) * (second ? .14 : -.14);
        vec2 offset = vec2(.5 - drift, .49);
        vec2 foodUV = vec2(dot(foodPoint, right), dot(foodPoint.xz, heading)) / size + offset;
        if (all(greaterThan(foodUV, vec2(0.))) && all(lessThan(foodUV, vec2(1.)))) {
          vec4 food = second ? texture2D(scallops, foodUV) : texture2D(meal, foodUV);
          vec3 shadowPoint = eye + ray * ((.014 - eye.y) / ray.y);
          vec2 shadowUV = vec2(dot(shadowPoint, right), dot(shadowPoint.xz, heading)) / size + offset - vec2(.02,.01);
          float shadow = second ? texture2D(scallops, shadowUV).a : texture2D(meal, shadowUV).a;
          col *= 1. - shadow * visibility * .26;
          col = mix(col, food.rgb, food.a * visibility);
        }
      }
      col += (noise(gl_FragCoord.xy) - .5) * .021;
      gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
    }
  `;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader));
    }
    return shader;
  }

  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
  }
  gl.useProgram(program);

  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniforms = Object.fromEntries(
    ["resolution", "yaw", "pitch", "distanceToObject", "macro", "lightSweep", "cutlery", "serving", "changeCourse"].map(name =>
      [name, gl.getUniformLocation(program, name)])
  );

  const page = document.body.dataset.page;
  const visual = canvas.closest("figure");
  const track = canvas.closest(".film-track");
  const hero = canvas.closest(".hero");
  const intro = hero.querySelector(".intro");
  const caption = visual.querySelector("figcaption");
  const controls = document.querySelector(".controls");
  const angle = controls?.querySelector("input");
  const presets = [...(controls?.querySelectorAll("button") ?? [])];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fullDistance = page === "material" ? 3.2 : 4.35;
  const macro = page === "material" ? 1 : 0;
  let targetYaw = page === "index" ? -.65 : page === "form" ? -.55 : 25 * Math.PI / 180;
  let targetPitch = page === "form" ? .34 : page === "material" ? .92 : .65;
  const camera = {
    yaw: { value: targetYaw - (reduced.matches ? 0 : .32), velocity: 0 },
    pitch: { value: targetPitch, velocity: 0 },
    distance: { value: fullDistance + (reduced.matches ? 0 : 1.3), velocity: 0 },
    light: { value: 0, velocity: 0 },
    stage: { value: 0, velocity: 0 },
    serving: { value: 0, velocity: 0 },
    course: { value: 0, velocity: 0 }
  };
  let lastTime, frame, drag;
  let mealReady = false;
  let scallopsReady = false;
  function loadCourse(unit, uniform, file, onReady) {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(gl.getUniformLocation(program, uniform), unit);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (page !== "index") return;
    const image = new Image();
    image.onload = () => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      onReady();
      schedule();
    };
    image.src = file;
  }
  loadCourse(0, "meal", "salmon.png", () => { mealReady = true; });
  loadCourse(1, "scallops", "scallops.png", () => { scallopsReady = true; });

  function scrollPhase(position, start, end) {
    const progress = Math.max(0, Math.min(1, (position - start) / (end - start)));
    return progress * progress * (3 - 2 * progress);
  }

  // Critically damped motion retains momentum through a change of direction.
  function settle(axis, target, dt) {
    const stiffness = 11;
    const offset = axis.value - target;
    const drift = axis.velocity + stiffness * offset;
    const decay = Math.exp(-stiffness * dt);
    axis.value = reduced.matches ? target : target + (offset + drift * dt) * decay;
    axis.velocity = reduced.matches ? 0 : (axis.velocity - stiffness * drift * dt) * decay;
    return Math.abs(axis.value - target) + Math.abs(axis.velocity) > .001;
  }

  function render(time) {
    frame = undefined;
    const dt = Math.min(50, time - (lastTime ?? time - 16));
    lastTime = time;
    const stickyTravel = track.clientHeight - hero.clientHeight;
    const travel = stickyTravel || Math.max(180, visual.clientHeight * .8);
    const scroll = Math.max(0, -track.getBoundingClientRect().top);
    const position = reduced.matches ? 0 : scroll / travel;
    const eased = scrollPhase(position, 0, page === "index" ? .29 : 1);
    const stageMoving = page === "index" && settle(camera.stage, eased, dt / 1000);
    const servingMoving = mealReady && settle(camera.serving, scrollPhase(position, .38, .54), dt / 1000);
    const courseMoving = scallopsReady && settle(camera.course, scrollPhase(position, .66, .88), dt / 1000);
    if (page === "index") {
      const stage = Math.max(0, Math.min(1, camera.stage.value));
      document.body.style.setProperty("--plate-stage", stage.toFixed(4));
      track.style.setProperty("--plate-span", `${intro.offsetWidth + 12}px`);
    }
    const ratio = Math.min(devicePixelRatio || 1, 1.35, 1000 / visual.clientWidth);
    const width = Math.max(1, Math.round(visual.clientWidth * ratio));
    const height = Math.max(1, Math.round(visual.clientHeight * ratio));
    if (width !== canvas.width || height !== canvas.height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    const orbit = page === "inspect" ? 0 : page === "index" ? 1.65 : 1.2;
    const sweep = macro ? eased * 1.45 : eased * .5;
    const reveal = page === "index" ? Math.max(0, Math.min(1, (camera.stage.value - .84) / .15)) : 0;
    const cutlery = reveal * reveal * (3 - 2 * reveal);
    const compactFraming = Math.max(0, 1.55 - width / height) * 2.8 * cutlery;
    const moving = [
      settle(camera.yaw, targetYaw + eased * orbit, dt / 1000),
      settle(camera.pitch, targetPitch + (page === "inspect" ? 0 : eased * .24), dt / 1000),
      settle(camera.distance, fullDistance - eased * (macro ? 1.05 : 1.2) + compactFraming, dt / 1000),
      settle(camera.light, sweep, dt / 1000)
    ].some(Boolean);
    gl.uniform2f(uniforms.resolution, width, height);
    gl.uniform1f(uniforms.yaw, camera.yaw.value);
    gl.uniform1f(uniforms.pitch, camera.pitch.value);
    gl.uniform1f(uniforms.distanceToObject, camera.distance.value);
    gl.uniform1f(uniforms.macro, macro);
    gl.uniform1f(uniforms.lightSweep, camera.light.value);
    gl.uniform1f(uniforms.cutlery, cutlery);
    gl.uniform1f(uniforms.serving, Math.min(camera.serving.value, cutlery));
    gl.uniform1f(uniforms.changeCourse, camera.course.value);
    if (page === "index") {
      const label = camera.serving.value < .55 ? "STILL / LIVE MODEL" :
        camera.course.value < .5 ? "SEARED SALMON" : "SCALLOPS & PEA PURÉE";
      if (caption.textContent !== label) caption.textContent = label;
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (moving || stageMoving || servingMoving || courseMoving) schedule();
  }

  function schedule() {
    frame ??= requestAnimationFrame(render);
  }

  function setYaw(degrees) {
    angle.value = Math.min(180, Math.max(-180, degrees));
    targetYaw = Number(angle.value) * Math.PI / 180;
    schedule();
  }

  function setView(button) {
    targetPitch = Number(button.dataset.pitch);
    presets.forEach(preset => preset.setAttribute("aria-pressed", String(preset === button)));
    schedule();
  }

  if (controls) {
    controls.hidden = false;
    angle.addEventListener("input", () => setYaw(angle.value));
    presets.forEach(button => button.addEventListener("click", () => setView(button)));
    setView(presets[2]);
    canvas.addEventListener("pointerdown", event => {
      if (drag || event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    canvas.addEventListener("pointermove", event => {
      if (event.pointerId !== drag?.id) return;
      setYaw(Number(angle.value) + (drag.x - event.clientX) * .55);
      targetPitch = Math.max(.13, Math.min(1.48, targetPitch + (event.clientY - drag.y) * .009));
      presets.forEach(button => button.setAttribute("aria-pressed", "false"));
      drag.x = event.clientX;
      drag.y = event.clientY;
    });
    canvas.addEventListener("lostpointercapture", () => { drag = undefined; });
  }

  render(performance.now());
  visual.classList.add("live");
  caption.textContent = "STILL / LIVE MODEL";
  new ResizeObserver(schedule).observe(visual);
  window.addEventListener("scroll", schedule, { passive: true });
  reduced.addEventListener("change", schedule);
  canvas.addEventListener("webglcontextlost", () => {
    cancelAnimationFrame(frame);
    visual.classList.remove("live");
    document.body.style.removeProperty("--plate-stage");
    caption.textContent = "STILL / OAT GLAZE";
    if (controls) controls.hidden = true;
  });
}
