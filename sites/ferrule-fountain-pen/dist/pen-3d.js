function createPenRenderer(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
  if (!gl) return null;

  const vertex = `
    attribute vec2 corner;
    varying vec2 screen;
    void main() {
      screen = corner;
      gl_Position = vec4(corner, 0., 1.);
    }
  `;
  const fragment = `
    precision highp float;
    varying vec2 screen;
    uniform vec2 origin;
    uniform vec3 angles;
    uniform vec4 assembly;

    mat2 rotate(float a) {
      float c = cos(a), s = sin(a);
      return mat2(c, s, -s, c);
    }

    float tube(vec3 p, float lengthX, float radius, float bevel) {
      vec2 q = vec2(abs(p.x) - lengthX + bevel, length(p.yz) - radius + bevel);
      return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - bevel;
    }

    float capsule(vec3 p, vec3 a, vec3 b, float radius) {
      vec3 ab = b - a, ap = p - a;
      return length(ap - ab * clamp(dot(ap, ab) / dot(ab, ab), 0., 1.)) - radius;
    }

    vec2 nearer(vec2 left, vec2 right) {
      return left.x < right.x ? left : right;
    }

    vec2 model(vec3 p) {
      float capLift = assembly.x, nibSpread = assembly.y, barrelSpread = assembly.z;
      vec3 barrel = p - vec3(1.04 + .78 * barrelSpread, 0., 0.);
      float body = tube(barrel, 1.87, .232, .16);
      body = max(body, -tube(barrel + vec3(1.87, 0., 0.), .23, .181, .019));
      vec2 hit = vec2(body, 1.);
      hit = nearer(hit, vec2(tube(barrel - vec3(1.63, 0., 0.), .024, .221, .012), 2.));
      hit = nearer(hit, vec2(tube(barrel + vec3(1.70, 0., 0.), .028, .237, .012), 2.));

      vec3 grip = p - vec3(-1.29, 0., 0.);
      float gripRadius = mix(.127, .222, smoothstep(-.68, .30, grip.x));
      hit = nearer(hit, vec2(tube(grip, .70, gripRadius, .036), 3.));
      hit = nearer(hit, vec2(tube(grip - vec3(.47,0.,0.), .026,.222,.008), 2.));
      vec3 threads = grip - vec3(.61,0.,0.);
      float thread = max(abs(threads.x) - .105, length(threads.yz) - .195 - .016 * cos(threads.x * 145. + atan(threads.z,threads.y)));
      hit = nearer(hit, vec2(thread, 4.));

      vec3 nib = p - vec3(-2.66 - .58 * nibSpread, 0., 0.);
      float width = mix(.013, .196, smoothstep(0., .64, nib.x));
      width *= 1. - .43 * smoothstep(.77,1.24,nib.x);
      float curve = -.033 + nib.z * nib.z * 2.0;
      float blade = max(max(-nib.x, nib.x - 1.18), max(abs(nib.z) - width, abs(nib.y - curve) - .025));
      float slit = max(abs(nib.z) - .009, nib.x - .55);
      blade = max(blade, -slit);
      hit = nearer(hit, vec2(blade, 2.));
      hit = nearer(hit, vec2(length(nib - vec3(.021,-.028,0.)) - .031, 4.));

      vec3 feed = nib - vec3(.69 + .08 * nibSpread, .049 + .45 * nibSpread, 0.);
      float fins = .014 * cos(feed.x * 105.) * smoothstep(-.37,-.20,feed.x);
      hit = nearer(hit, vec2(tube(feed, .62, .091 + fins, .071), 3.));

      if (barrelSpread > .025) {
        vec3 ink = p - vec3(.16, -.78 * barrelSpread, 0.);
        hit = nearer(hit, vec2(tube(ink, 1.04, .105, .038), 5.));
        hit = nearer(hit, vec2(tube(ink - vec3(.88,0.,0.), .27,.106,.021), 3.));
        hit = nearer(hit, vec2(tube(ink + vec3(.96,0.,0.), .09,.109,.023), 2.));
      }

      if (assembly.w < .55) {
        vec3 cap = p - vec3(-1.74 - .78 * capLift, -1.14 * capLift - 1.5 * assembly.w, 0.);
        float shell = tube(cap, 1.16, .285, .172);
        shell = max(shell, -tube(cap - vec3(.99, 0., 0.), .44, .236, .018));
        hit = nearer(hit, vec2(shell, 1.));
        float ring = max(tube(cap - vec3(.97,0.,0.), .075,.289,.018), .239 - length(cap.yz));
        hit = nearer(hit, vec2(ring, 2.));
        hit = nearer(hit, vec2(tube(cap - vec3(.84,0.,0.), .016,.289,.007), 2.));
        float clip = capsule(cap, vec3(-.93,-.235,-.097), vec3(-.70,-.376,-.092), .054);
        clip = min(clip, capsule(cap, vec3(-.70,-.376,-.092), vec3(.46,-.31,-.092), .045));
        hit = nearer(hit, vec2(clip, 2.));
      }
      return hit;
    }

    vec3 metal(vec3 normal, vec3 ray, float id) {
      vec3 reflection = reflect(ray, normal);
      float stripe = exp(-pow((reflection.y+.54)*8.5, 2.)) * smoothstep(-.65,.65,-reflection.z);
      float box = pow(max(0.,dot(reflection,normalize(vec3(-.5,-.65,-.6)))), 18.);
      float rim = pow(max(0.,dot(reflection,normalize(vec3(.3,.73,-.44)))), 9.);
      float diffuse = .26 + .74 * max(0.,dot(normal,normalize(vec3(-.45,-.8,-.55))));
      if (id == 2.) return vec3(.55,.34,.16)*diffuse + vec3(.80,.64,.40)*(stripe*.61+box*.84+rim*.29);
      if (id == 4.) return vec3(.46,.52,.60)*diffuse + vec3(.85)*box;
      if (id == 5.) return vec3(.035,.22,.27)*diffuse + vec3(.55,.73,.78)*(stripe*.70+box*.9+rim*.39);
      vec3 color = id == 1. ? vec3(.047,.088,.168) : vec3(.027,.037,.055);
      return color*diffuse + vec3(.44,.58,.81)*(stripe*.64+box*.58+rim*.30);
    }

    vec3 pose(vec3 p) {
      p.xy = rotate(-angles.x) * p.xy;
      p.xz = rotate(-angles.y) * p.xz;
      p.yz = rotate(-angles.z) * p.yz;
      return p;
    }

    void main() {
      vec2 pixel = screen * vec2(4.8,-2.95) - origin;
      float pivot = mix(0., 2.66, assembly.w);
      if (length(pixel / vec2(5.4, 3.5)) > 1.15) { gl_FragColor=vec4(0.); return; }
      vec3 start = pose(vec3(pixel, -5.)) + vec3(-pivot,0.,0.);
      vec3 ray = pose(vec3(0.,0.,1.));
      vec3 bounds = vec3(4., 2.5, .55);
      vec3 divisor = sign(ray + vec3(.000001)) * max(abs(ray), vec3(.000001));
      vec3 lower = (-bounds - start) / divisor;
      vec3 upper = (bounds - start) / divisor;
      vec3 enter = min(lower, upper);
      vec3 leave = max(lower, upper);
      float t = max(0., max(enter.x, max(enter.y, enter.z)));
      float end = min(leave.x, min(leave.y, leave.z));
      vec2 hit = vec2(1.,0.);
      for (int i=0;i<90;i++) {
        hit = model(start + t*ray);
        if(hit.x < .002 || t > end) break;
        t += max(.001, hit.x * .67);
      }
      if (hit.x >= .002 || t > end) { gl_FragColor=vec4(0.); return; }
      vec3 p = start + t*ray;
      vec2 e = vec2(.002,0.);
      vec3 normal = normalize(vec3(
        model(p+e.xyy).x-model(p-e.xyy).x,
        model(p+e.yxy).x-model(p-e.yxy).x,
        model(p+e.yyx).x-model(p-e.yyx).x
      ));
      gl_FragColor = vec4(pow(clamp(metal(normal,ray,hit.y),0.,1.),vec3(.65)),1.);
    }
  `;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }

  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const origin = gl.getUniformLocation(program, 'origin');
  const angles = gl.getUniformLocation(program, 'angles');
  const assembly = gl.getUniformLocation(program, 'assembly');
  let lost = false;
  canvas.addEventListener('webglcontextlost', () => { lost = true; });

  return (value, paper, writingX, writingY) => {
    if (lost) return false;
    const ratio = Math.min(1.2, devicePixelRatio * Math.min(canvas.clientWidth / 960, canvas.clientHeight / 590));
    const width = Math.max(1, Math.round(ratio * 960));
    const height = Math.max(1, Math.round(ratio * 590));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    const separated = 1 - paper;
    const cap = Math.min(1, value);
    const nib = Math.max(0, Math.min(1, value - 1)) * separated;
    const barrel = Math.max(0, Math.min(1, value - 2)) * separated;
    const roll = (.23 + Math.sin(value * 1.43) * .73 + value * .54) * separated;
    const yaw = (.09 + Math.sin(value * 1.7) * .37) * separated;
    gl.uniform2f(origin, (writingX - 480) / 100 * paper, (.20 * separated) + (writingY - 295) / 100 * paper);
    gl.uniform3f(angles, -.27 - .29 * paper, yaw, roll);
    gl.uniform4f(assembly, cap, nib, barrel, paper);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  };
}
