// The home page scene: a city of systems inside a lit perimeter, driven by scrolling.
// Seen from above, the perimeter and its core form the RAKSENT mark. Without WebGL 2 or
// with reduced motion the page keeps its static layout and poster image.
const journey = document.querySelector('.journey');
const canvas = journey?.querySelector('canvas');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const gl = canvas && !calm.matches
  ? canvas.getContext('webgl2', { alpha: false, antialias: true, failIfMajorPerformanceCaveat: true, powerPreference: 'high-performance' })
  : null;

const PERIMETER = 13;
const PITCH = 1.7;
const FINDINGS = [
  { x: -5, z: 3, height: 3.4 },
  { x: 3, z: 5, height: 2.8 },
  { x: 5, z: -3, height: 4.2 },
  { x: -3, z: -5, height: 3 },
  { x: 6, z: 2, height: 2.4 },
];
// One view per chapter: the hero, then scope, assess and remediate.
const VIEWS = [
  { yaw: .5, pitch: .4, distance: 47, lift: 1.5 },
  { yaw: .785, pitch: 1.2, distance: 58, lift: 0 },
  { yaw: 1.5, pitch: .46, distance: 35, lift: 1.5 },
  { yaw: 2.36, pitch: .56, distance: 50, lift: .5 },
];

const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const mix = (from, to, amount) => from + (to - from) * amount;
const ramp = (from, to, value) => {
  const amount = clamp((value - from) / (to - from));
  return amount * amount * (3 - 2 * amount);
};

const SHARED = `#version 300 es
precision highp float;
uniform mat4 uView;
uniform float uTime, uGrow, uScan, uScanPower, uScope, uPixel;
uniform vec3 uRight;
uniform float uHeat[5], uFixed[5];
const vec3 NIGHT = vec3(.043, .051, .063);
const vec3 MINT = vec3(.65, .94, .8);
const vec3 AMBER = vec3(1., .56, .3);
float square(vec2 p) { return max(abs(p.x), abs(p.y)); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float sweep(vec2 p) {
  float behind = uScan - square(p);
  float age = max(behind, 0.);
  return step(0., behind) * (exp(-age * 2.2) + .28 * exp(-age * .4)) * uScanPower;
}
float haze(vec2 p) { return exp(-pow(length(p) / 25., 2.6)); }
`;

const PROGRAMS = {
  ground: [`
in vec2 aPosition;
out vec2 vPoint;
void main() { vPoint = aPosition; gl_Position = uView * vec4(aPosition.x, 0., aPosition.y, 1.); }`, `
in vec2 vPoint;
out vec4 color;
float lines(vec2 p, float size) {
  vec2 cell = p / size;
  vec2 width = fwidth(cell);
  vec2 near = abs(fract(cell - .5) - .5) / max(width, vec2(1e-4));
  return (1. - min(min(near.x, near.y), 1.)) * (1. - smoothstep(.15, .6, max(width.x, width.y)));
}
void main() {
  float edge = abs(square(vPoint) - ${PERIMETER.toFixed(1)});
  float inside = step(square(vPoint), ${PERIMETER.toFixed(1)});
  float grid = lines(vPoint, ${PITCH.toFixed(1)}) * .07 + lines(vPoint, ${(PITCH * 4).toFixed(1)}) * .16;
  float glow = sweep(vPoint);
  vec3 light = NIGHT * .75 + MINT * grid * mix(mix(1., .3, uScope), 1.3, inside);
  light += MINT * (glow * (.16 + grid * 5.) + exp(-edge * .75) * .15 * uGrow + exp(-edge * 7.) * .2 * uGrow);
  color = vec4(mix(NIGHT, light, haze(vPoint)), 1.);
}`],

  blocks: [`
in vec3 aPosition;
in vec3 aNormal;
in vec4 aPlot;
in vec3 aBuild;
out vec3 vWorld;
out vec3 vNormal;
out vec2 vFace;
out vec2 vExtent;
flat out float vSeed;
flat out float vKind;
void main() {
  float rise = clamp(uGrow * 2.2 - length(aPlot.xy) * .055, 0., 1.);
  rise = 1. - pow(1. - rise, 3.);
  vec3 size = vec3(aPlot.z, max(aBuild.x * rise, .001), aPlot.w);
  vec3 local = aPosition * size;
  vWorld = vec3(local.x + aPlot.x, local.y, local.z + aPlot.y);
  vNormal = aNormal;
  vec3 corner = (aPosition + vec3(.5, 0., .5)) * size;
  vFace = aNormal.y > .5 ? corner.xz : abs(aNormal.x) > .5 ? corner.zy : corner.xy;
  vExtent = aNormal.y > .5 ? size.xz : abs(aNormal.x) > .5 ? size.zy : size.xy;
  vSeed = aBuild.y;
  vKind = aBuild.z;
  gl_Position = uView * vec4(vWorld, 1.);
}`, `
in vec3 vWorld;
in vec3 vNormal;
in vec2 vFace;
in vec2 vExtent;
flat in float vSeed;
flat in float vKind;
out vec4 color;
void main() {
  float top = step(.5, vNormal.y);
  float inside = step(square(vWorld.xz), ${PERIMETER.toFixed(1)});
  float shade = top > .5 ? 1. : abs(vNormal.x) > .5 ? .62 : .36;
  vec3 light = vec3(.092, .122, .131) * shade * mix(mix(.35, 1., clamp(vFace.y / 3., 0., 1.)), 1., top);

  vec2 pane = vFace / vec2(.2, .27);
  vec2 spread = fwidth(pane);
  vec2 inPane = smoothstep(vec2(.22), vec2(.3), fract(pane)) * smoothstep(vec2(.22), vec2(.3), 1. - fract(pane));
  float lit = step(.8, hash(floor(pane) + vSeed * 91.));
  float flicker = .75 + .25 * sin(uTime * (.4 + vSeed) + hash(floor(pane)) * 40.);
  light += vec3(.62, .82, .78) * lit * flicker * inPane.x * inPane.y * (1. - top) * .5 * (1. - smoothstep(.35, .9, max(spread.x, spread.y)));

  vec2 toEdge = min(vFace, vExtent - vFace) / max(fwidth(vFace), vec2(1e-4));
  float edge = 1. - smoothstep(.4, 1.5, min(toEdge.x, toEdge.y));
  float glow = sweep(vWorld.xz);
  light += MINT * edge * (mix(.05, .17, inside) + glow * .9) + MINT * glow * (.07 + top * .2);

  if (vKind > 5.5) {
    light += MINT * (edge * .75 + top * .2 + .05 * exp(-vFace.y * .5) * (1. - top));
  } else if (vKind > -.5) {
    int id = int(vKind + .5);
    vec3 tint = mix(AMBER, MINT, uFixed[id]);
    float heat = uHeat[id] * mix(1., .6, uFixed[id]);
    light = mix(light, tint * (.16 + top * .62 + edge * .8 + .2 * vFace.y / max(vExtent.y, .1) * (1. - top)), heat);
  }
  light *= mix(1., mix(.3, 1., inside), uScope);
  color = vec4(mix(NIGHT, light, haze(vWorld.xz)), 1.);
}`],

  wall: [`
in vec4 aCorner;
uniform float uWall;
out vec2 vFace;
out float vAlong;
void main() {
  vFace = vec2(aCorner.w * ${(PERIMETER * 8).toFixed(1)}, aCorner.y);
  vAlong = aCorner.w;
  gl_Position = uView * vec4(aCorner.x, aCorner.y * uWall, aCorner.z, 1.);
}`, `
in vec2 vFace;
in float vAlong;
uniform float uDraw;
out vec4 color;
void main() {
  if (vAlong > uDraw) discard;
  float head = exp(-(uDraw - vAlong) * 60.) * step(uDraw, .999);
  float post = 1. - smoothstep(.0, 1.4, abs(fract(vFace.x / 1.3 - .5) - .5) * 1.3 / fwidth(vFace.x));
  float rim = 1. - smoothstep(0., 1.6, (1. - vFace.y) / fwidth(vFace.y));
  float pulse = pow(.5 + .5 * sin(vAlong * 25.13 - uTime * 1.1), 10.);
  float light = pow(1. - vFace.y, 2.4) * (.3 + pulse * .3) + post * .11 * (1. - vFace.y) + rim * (.5 + pulse * .5) + head * .9;
  color = vec4(MINT * light, 1.);
}`],

  beams: [`
in vec3 aBase;
in vec3 aCorner;
out vec2 vFace;
flat out int vId;
void main() {
  vId = int(aCorner.z + .5);
  vFace = aCorner.xy;
  float heat = uHeat[vId];
  vec3 point = aBase + vec3(0., aCorner.y * 7.5 * heat * mix(1., .55, uFixed[vId]), 0.) + uRight * aCorner.x * .5;
  gl_Position = uView * vec4(point, 1.);
}`, `
in vec2 vFace;
flat in int vId;
out vec4 color;
void main() {
  float core = exp(-vFace.x * vFace.x * 90.) + .24 * exp(-vFace.x * vFace.x * 9.);
  color = vec4(mix(AMBER, MINT, uFixed[vId]) * core * pow(1. - vFace.y, 1.6) * uHeat[vId] * .9, 1.);
}`],

  traffic: [`
in vec4 aRoute;
out float vFade;
void main() {
  float along = mix(-22., 22., fract(aRoute.z + uTime * aRoute.w));
  vec2 point = aRoute.x < .5 ? vec2(along, aRoute.y) : vec2(aRoute.y, along);
  float inside = step(square(point), ${PERIMETER.toFixed(1)});
  vFade = haze(point) * mix(mix(.55, .1, uScope), 1., inside) * uGrow;
  gl_Position = uView * vec4(point.x, .08, point.y, 1.);
  gl_PointSize = clamp(150. * uPixel / gl_Position.w, 2., 14. * uPixel);
}`, `
in float vFade;
out vec4 color;
void main() {
  float away = length(gl_PointCoord - .5) * 2.;
  color = vec4(MINT * (exp(-away * away * 14.) + .2 * exp(-away * away * 3.5) * (1. - away)) * vFade, 1.);
}`],
};

function build(context, [vertex, fragment]) {
  const program = context.createProgram();
  for (const [type, source] of [[context.VERTEX_SHADER, vertex], [context.FRAGMENT_SHADER, fragment]]) {
    const shader = context.createShader(type);
    context.shaderSource(shader, SHARED + source);
    context.compileShader(shader);
    context.attachShader(program, shader);
  }
  context.linkProgram(program);
  if (!context.getProgramParameter(program, context.LINK_STATUS)) {
    const reason = [...context.getAttachedShaders(program)].map(shader => context.getShaderInfoLog(shader)).join('\n');
    throw new Error(`Scene program failed: ${context.getProgramInfoLog(program)}\n${reason}`);
  }
  const uniforms = {};
  const count = context.getProgramParameter(program, context.ACTIVE_UNIFORMS);
  for (let index = 0; index < count; index++) {
    const name = context.getActiveUniform(program, index).name.replace('[0]', '');
    uniforms[name] = context.getUniformLocation(program, name);
  }
  return { program, uniforms };
}

// Each buffer lists its attributes as [name, size]; a divisor of 1 advances once per block.
function mesh(context, { program }, buffers) {
  const array = context.createVertexArray();
  context.bindVertexArray(array);
  for (const { data, attributes, divisor = 0 } of buffers) {
    context.bindBuffer(context.ARRAY_BUFFER, context.createBuffer());
    context.bufferData(context.ARRAY_BUFFER, new Float32Array(data), context.STATIC_DRAW);
    const stride = attributes.reduce((total, [, size]) => total + size, 0) * 4;
    let offset = 0;
    for (const [name, size] of attributes) {
      const location = context.getAttribLocation(program, name);
      if (location >= 0) {
        context.enableVertexAttribArray(location);
        context.vertexAttribPointer(location, size, context.FLOAT, false, stride, offset);
        context.vertexAttribDivisor(location, divisor);
      }
      offset += size * 4;
    }
  }
  context.bindVertexArray(null);
  return array;
}

function cube() {
  const data = [];
  const faces = [
    [[0, 1, 0], [-.5, 1, -.5], [0, 0, 1], [1, 0, 0]],
    [[1, 0, 0], [.5, 0, -.5], [0, 1, 0], [0, 0, 1]],
    [[-1, 0, 0], [-.5, 0, -.5], [0, 0, 1], [0, 1, 0]],
    [[0, 0, 1], [-.5, 0, .5], [1, 0, 0], [0, 1, 0]],
    [[0, 0, -1], [-.5, 0, -.5], [0, 1, 0], [1, 0, 0]],
  ];
  for (const [normal, origin, u, v] of faces) {
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      data.push(...origin.map((value, axis) => value + u[axis] * a + v[axis] * b), ...normal);
    }
  }
  return data;
}

function city() {
  let state = 20261;
  const random = () => (state = state * 16807 % 2147483647) / 2147483647;
  const plots = [0, 0, 3.4, 3.4, 5.6, .5, 6];
  for (let column = -14; column <= 14; column++) {
    for (let row = -14; row <= 14; row++) {
      const finding = FINDINGS.findIndex(({ x, z }) => x === column && z === row);
      const [chance, tall, seed, width, depth] = [random(), random(), random(), random(), random()];
      const ring = Math.max(Math.abs(column), Math.abs(row));
      const avenue = column % 4 === 0 || row % 4 === 0;
      const onWall = Math.abs(ring * PITCH - PERIMETER) < 1.2;
      if (finding < 0 && (ring < 2 || avenue || onWall || chance > (ring * PITCH < PERIMETER ? .93 : .6))) continue;
      const downtown = Math.max(0, 1 - Math.hypot(column, row) / 9);
      const height = finding < 0 ? .35 + tall ** 2.4 * mix(1.5, 4.8, downtown) + downtown * .9 : FINDINGS[finding].height;
      plots.push(column * PITCH, row * PITCH, mix(.95, 1.4, width), mix(.95, 1.4, depth), height, seed, finding);
    }
  }
  const traffic = [];
  for (let index = 0; index < 150; index++) {
    const lane = (Math.floor(random() * 7) - 3) * 4 * PITCH + (random() > .5 ? .3 : -.3);
    traffic.push(random() > .5 ? 1 : 0, lane, random(), (random() > .5 ? 1 : -1) * mix(.012, .04, random()));
  }
  return { plots, traffic };
}

function wallCorners() {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(pair => pair.map(value => value * PERIMETER));
  const data = [];
  for (let side = 0; side < 4; side++) {
    for (const [end, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      const [x, z] = corners[side + end];
      data.push(x, y, z, (side + end) / 4);
    }
  }
  return data;
}

function beamCorners() {
  return FINDINGS.flatMap(({ x, z, height }, id) => [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]
    .flatMap(([side, y]) => [x * PITCH, height, z * PITCH, side, y, id]));
}

// A perspective camera orbiting the core. The shift moves the picture off-centre to leave room for the copy.
function camera({ yaw, pitch, distance, lift }, aspect, [shiftX, shiftY]) {
  const back = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const up = [
    back[1] * right[2] - back[2] * right[1],
    back[2] * right[0] - back[0] * right[2],
    back[0] * right[1] - back[1] * right[0],
  ];
  const eye = back.map((value, axis) => value * distance + (axis === 1 ? lift : 0));
  const dot = axis => -(axis[0] * eye[0] + axis[1] * eye[1] + axis[2] * eye[2]);
  const focal = 1 / Math.tan(.3);
  const [near, far] = [1, 160];
  const rows = [[...right, dot(right)], [...up, dot(up)], [...back, dot(back)]];
  const matrix = new Float32Array(16);
  for (let column = 0; column < 4; column++) {
    const [x, y, z] = rows.map(row => row[column]);
    matrix[column * 4] = x * focal / aspect - z * shiftX;
    matrix[column * 4 + 1] = y * focal - z * shiftY;
    matrix[column * 4 + 2] = z * (far + near) / (near - far) + (column === 3 ? 2 * far * near / (near - far) : 0);
    matrix[column * 4 + 3] = -z;
  }
  return { matrix, right };
}

function start() {
  const programs = Object.fromEntries(Object.entries(PROGRAMS).map(([name, sources]) => [name, build(gl, sources)]));
  const { plots, traffic } = city();
  const meshes = {
    ground: mesh(gl, programs.ground, [{ data: [-60, -60, 60, -60, 60, 60, -60, -60, 60, 60, -60, 60], attributes: [['aPosition', 2]] }]),
    blocks: mesh(gl, programs.blocks, [
      { data: cube(), attributes: [['aPosition', 3], ['aNormal', 3]] },
      { data: plots, attributes: [['aPlot', 4], ['aBuild', 3]], divisor: 1 },
    ]),
    wall: mesh(gl, programs.wall, [{ data: wallCorners(), attributes: [['aCorner', 4]] }]),
    beams: mesh(gl, programs.beams, [{ data: beamCorners(), attributes: [['aBase', 3], ['aCorner', 3]] }]),
    traffic: mesh(gl, programs.traffic, [{ data: traffic, attributes: [['aRoute', 4]] }]),
  };
  gl.clearColor(.043, .051, .063, 1);
  gl.blendFunc(gl.ONE, gl.ONE);

  const stage = journey.querySelector('.stage');
  const toggle = journey.querySelector('.motion-toggle');
  const tags = [...journey.querySelectorAll('.tag')];
  const steps = [...journey.querySelectorAll('.steps > li')];
  const chapters = [journey.querySelector('.hero'), ...steps];
  const pointer = { x: 0, y: 0, easedX: 0, easedY: 0 };
  const size = { width: 1, height: 1, pixel: 1 };
  let quality = 1;
  let chapter = null;
  let clock = 0;
  let previous = 0;
  let frame = 0;
  let paused = false;
  let visible = true;
  let slow = 0;
  let frames = 0;

  function resize() {
    size.width = stage.clientWidth;
    size.height = stage.clientHeight;
    size.pixel = Math.min(window.devicePixelRatio || 1, size.width < 700 ? 2 : 1.75) * quality;
    canvas.width = Math.round(size.width * size.pixel);
    canvas.height = Math.round(size.height * size.pixel);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  // How far the reader is through the chapters: 0 at the hero, 3 at the last step.
  function reading() {
    const middle = window.innerHeight / 2;
    const centers = chapters.map(item => {
      const box = item.getBoundingClientRect();
      return box.top + box.height / 2 - middle;
    });
    const next = centers.findIndex(center => center > 0);
    if (next < 0) return chapters.length - 1;
    if (next === 0) return 0;
    return next - 1 + centers[next - 1] / (centers[next - 1] - centers[next]);
  }

  function view(position) {
    const from = Math.min(Math.floor(position), VIEWS.length - 1);
    const to = Math.min(from + 1, VIEWS.length - 1);
    const amount = ramp(0, 1, position - from);
    const result = {};
    for (const key of Object.keys(VIEWS[0])) result[key] = mix(VIEWS[from][key], VIEWS[to][key], amount);
    return result;
  }

  function draw() {
    const narrow = size.width < 800;
    const aspect = size.width / size.height;
    const opening = 1 - (1 - clamp(clock / 2.6)) ** 3;
    const scope = ramp(.35, 1, chapter);
    const assess = ramp(1.2, 1.7, chapter);
    const sweepAge = Math.max(0, clock - 1.6) % 6.5;
    const scan = sweepAge * 5.4;

    const shot = view(chapter);
    shot.yaw += Math.sin(clock * .11) * .09 + pointer.easedX * .07 + (1 - opening) * -.5;
    shot.pitch += pointer.easedY * .035;
    shot.distance *= (narrow ? mix(1.55, 1.2, clamp(aspect)) : clamp(1.75 / aspect, 1, 1.35)) * mix(1.25, 1, opening);
    const shift = narrow ? [0, chapter < 1 ? mix(-.62, -.3, chapter) : -.3] : [mix(.36, .34, clamp(chapter)), -.04];
    const { matrix, right } = camera(shot, aspect, shift);

    const heat = FINDINGS.map(({ x, z }, id) => {
      const since = scan - Math.max(Math.abs(x), Math.abs(z)) * PITCH;
      const flash = clock > 1.6 && since > 0 ? Math.exp(-since * .085) : 0;
      return clamp(Math.max(flash * .95 * (1 - scope), ramp(1.25 + id * .1, 1.5 + id * .1, chapter), .12 * opening * (1 - scope)));
    });
    const fixed = FINDINGS.map((_, id) => ramp(2.25 + id * .12, 2.42 + id * .12, chapter));

    const shared = { uTime: clock, uGrow: opening, uScan: scan, uScanPower: 1 - ramp(16, 30, scan), uScope: scope, uPixel: size.pixel };
    const use = name => {
      const { program, uniforms } = programs[name];
      gl.useProgram(program);
      gl.bindVertexArray(meshes[name]);
      gl.uniformMatrix4fv(uniforms.uView, false, matrix);
      for (const [key, value] of Object.entries(shared)) if (uniforms[key]) gl.uniform1f(uniforms[key], value);
      if (uniforms.uRight) gl.uniform3fv(uniforms.uRight, right);
      if (uniforms.uHeat) gl.uniform1fv(uniforms.uHeat, heat);
      if (uniforms.uFixed) gl.uniform1fv(uniforms.uFixed, fixed);
      return uniforms;
    };

    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    use('blocks');
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, plots.length / 7);
    use('ground');
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    gl.enable(gl.BLEND);
    gl.depthMask(false);
    use('traffic');
    gl.drawArrays(gl.POINTS, 0, traffic.length / 4);
    const wall = use('wall');
    gl.uniform1f(wall.uDraw, ramp(0, 1, clamp((clock - .5) / 2.4)));
    gl.uniform1f(wall.uWall, mix(1.5, 2.6, scope));
    gl.drawArrays(gl.TRIANGLES, 0, 24);
    use('beams');
    gl.drawArrays(gl.TRIANGLES, 0, FINDINGS.length * 6);

    tags.forEach((tag, id) => {
      const { x, z, height } = FINDINGS[id];
      const point = [x * PITCH, height + 7.5 * mix(.5, .3, fixed[id]) * heat[id], z * PITCH, 1];
      const [clipX, clipY, , clipW] = [0, 1, 2, 3].map(row => point.reduce((sum, value, column) => sum + value * matrix[column * 4 + row], 0));
      const left = (clipX / clipW + 1) / 2 * size.width;
      const top = (1 - clipY / clipW) / 2 * size.height;
      const wanted = narrow ? assess : Math.max(assess, 1 - scope);
      const room = left > size.width * (narrow ? .02 : mix(.53, .42, scope)) && left + tag.offsetWidth + 24 < size.width;
      tag.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
      tag.style.opacity = room ? (ramp(.45, .75, heat[id]) * wanted).toFixed(3) : '0';
      tag.classList.toggle('is-fixed', fixed[id] > .5);
    });
    steps.forEach((step, index) => step.classList.toggle('is-current', Math.abs(chapter - index - 1) < .5));
  }

  function tick(now) {
    frame = 0;
    const elapsed = Math.min((now - previous) / 1000, .1);
    previous = now;
    clock += paused ? 0 : elapsed;
    const target = reading();
    chapter = chapter === null ? target : mix(target, chapter, Math.exp(-elapsed * 5.5));
    pointer.easedX = mix(pointer.x, pointer.easedX, Math.exp(-elapsed * 3));
    pointer.easedY = mix(pointer.y, pointer.easedY, Math.exp(-elapsed * 3));
    draw();
    // Trade resolution for smoothness on slow graphics hardware.
    frames++;
    if (elapsed > .024) slow++;
    if (frames === 60) {
      if (slow > 30 && quality > .5) {
        quality *= .8;
        resize();
      }
      frames = slow = 0;
    }
    if (visible && (!paused || Math.abs(target - chapter) > .001)) request();
  }

  function request() {
    if (frame) return;
    frame = window.requestAnimationFrame(tick);
  }

  function wake() {
    if (frame || !visible) return;
    previous = window.performance.now();
    request();
  }

  function pause(state) {
    paused = state;
    toggle.setAttribute('aria-label', state ? 'Play animation' : 'Pause animation');
    journey.classList.toggle('is-paused', state);
    wake();
  }

  journey.classList.add('is-live');
  toggle.hidden = false;
  toggle.addEventListener('click', () => pause(!paused));
  calm.addEventListener('change', event => pause(event.matches));
  resize();
  new window.ResizeObserver(() => {
    resize();
    if (chapter !== null) draw();
  }).observe(stage);
  new window.IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  }).observe(stage);
  window.addEventListener('scroll', wake, { passive: true });
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener('pointermove', event => {
      pointer.x = event.clientX / window.innerWidth * 2 - 1;
      pointer.y = event.clientY / window.innerHeight * 2 - 1;
    }, { passive: true });
  }
  canvas.addEventListener('webglcontextlost', () => {
    visible = false;
    window.cancelAnimationFrame(frame);
    canvas.hidden = true;
    for (const tag of tags) tag.style.opacity = '0';
  });
  wake();
}

if (gl) start();
