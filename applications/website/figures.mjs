// Isometric line figures, one per page. Each tells the same short story: something is found, then it is fixed.
// The markup is the finished state; site.css adds the motion, so a figure also reads without it.

const COS = Math.sqrt(3) / 2;
const round = value => Math.round(value * 10) / 10;

function space(originX, originY, unit) {
  const at = (x, y, z = 0) => [round(originX + (x - y) * COS * unit), round(originY + ((x + y) / 2 - z) * unit)];
  const path = points => `M${points.map(point => at(...point).join(' ')).join('L')}`;
  const face = (name, points) => `<path class="${name}" d="${path(points)}Z"/>`;
  const line = (points, name = 'wire') => `<path class="${name}" pathLength="1" d="${path(points)}"/>`;
  const area = (x, y, w, d, name = 'wire', z = 0) => `<path class="${name}" pathLength="1" d="${path([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]])}Z"/>`;
  const box = (x, y, z, w, d, h, tone = '') => `<g class="box${tone && ` ${tone}`}">${
    face('left', [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]])}${
    face('right', [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]])}${
    face('top', [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]])}</g>`;
  // A box that turns into a finding and then into a fixed one.
  const suspect = (...shape) => box(...shape) + box(...shape, 'alert alarm') + box(...shape, 'good fixed');
  const disc = (x, y, z, r, name) => {
    const [cx, cy] = at(x, y, z);
    return `<ellipse class="${name}" cx="${cx}" cy="${cy}" rx="${round(r * 1.2247 * unit)}" ry="${round(r * .7071 * unit)}"/>`;
  };
  const text = (x, y, z, label, dx = 0, dy = 0, anchor = 'start') => {
    const [left, top] = at(x, y, z);
    return `<text x="${round(left + dx)}" y="${round(top + dy)}" text-anchor="${anchor}">${label}</text>`;
  };
  // A note on a stem: the finding while it is open, the outcome once it is closed.
  const note = (x, y, z, height, found, fixed) => {
    const [left, foot] = at(x, y, z);
    const top = round(foot - height);
    const card = (label, name) => {
      const width = round(label.length * 7.5 + 24);
      return `<g class="note ${name}"><path d="M${left} ${foot}V${top}"/><rect x="${round(left - width / 2)}" y="${top - 26}" width="${width}" height="26" rx="6"/><text x="${left}" y="${top - 8.5}" text-anchor="middle">${label}</text></g>`;
    };
    return card(found, 'alert alarm') + card(fixed, 'good fixed');
  };
  return { at, line, area, box, suspect, disc, text, note };
}

const rise = (order, content) => `<g class="up t${order}">${content}</g>`;
const each = (count, draw) => Array.from({ length: count }, (_, index) => draw(index)).join('');

// A route through the perimeter to one building; the way in is then closed.
function penetrationTesting() {
  const { line, area, box, suspect, note } = space(300, 112, 31);
  const wall = (x, y, w, d) => box(x, y, 0, w, d, .5);
  return rise(0, box(0, 0, -.3, 10, 10, .3, 'ground') + each(4, i => line([[2 * i + 2, 0, 0], [2 * i + 2, 10, 0]], 'wire faint') + line([[0, 2 * i + 2, 0], [10, 2 * i + 2, 0]], 'wire faint'))) +
    rise(1, wall(1, 1, 8, .2) + wall(1, 1.2, .2, 7.6)) +
    rise(2, box(2, 2, 0, 1.5, 1.5, 2.4) + box(4.4, 2, 0, 1.4, 1.4, 1.2) + box(2, 4.4, 0, 1.4, 1.5, 1.5)) +
    rise(3, box(6.7, 2, 0, 1.5, 1.5, 1.9) + box(2, 6.8, 0, 1.6, 1.4, .8)) +
    line([[12, 5.3, 0], [6.1, 5.3, 0]], 'route') +
    rise(4, suspect(4.3, 4.4, 0, 1.8, 1.8, 2)) +
    rise(5, box(4.5, 7, 0, 1.4, 1.3, .9) + box(6.9, 6.9, 0, 1.4, 1.4, 1.3)) +
    rise(6, wall(8.8, 1.2, .2, 3.4) + wall(8.8, 6, .2, 2.8) + wall(1.2, 8.8, 7.8, .2)) +
    box(8.8, 4.6, 0, .2, 1.4, .5, 'good fixed') + area(8.8, 4.6, .2, 1.4, 'wire') +
    note(5.2, 5.3, 2, 62, 'Validated finding', 'Path closed');
}

// A sweep over every asset; the ones that matter most stand out the furthest.
function vulnerabilityAssessment() {
  const { line, box } = space(300, 128, 31);
  const priority = { '1,4': 1, '2,2': 3, '3,5': 1, '4,1': 2, '5,3': 3, '5,5': 2 };
  const size = 7;
  const tiles = each(size, x => each(size, y => {
    const level = priority[`${x},${y}`];
    const shape = [x * 1.42, y * 1.42, 0, 1.12, 1.12, .28];
    if (!level) return box(...shape);
    return `<g class="lift lift-${level}">${box(...shape)}${box(...shape, 'alert alarm')}${box(...shape, 'good fixed')}</g>`;
  }));
  return rise(0, tiles) + `<g class="scan">${line([[0, 0, 0], [0, 9.7, 0], [0, 9.7, 1.7], [0, 0, 1.7]], 'sheet')}${line([[0, 0, 0], [0, 9.7, 0]], 'beam')}</g>`;
}

// Identity, network and workloads as layers; one access path is wider than it should be.
function cloudSecurity() {
  const { line, area, box, suspect, disc, text, note } = space(272, 214, 33);
  const plate = z => box(0, 0, z - .22, 6.6, 6.6, .22, 'plate');
  const drop = (x, y, from, to, name) => line([[x, y, from], [x, y, to]], name);
  return rise(0, plate(0) + box(1, 1, 0, 1.5, 1.5, 1) + box(4, 1, 0, 1.5, 1.5, .7) + box(1, 4, 0, 1.5, 1.5, .6) + suspect(4, 4, 0, 1.5, 1.5, .9) + text(6.6, 0, 0, 'Workloads', 14, 5)) +
    drop(1.75, 1.75, 2.5, 1, 'wire') + drop(4.75, 1.75, 2.5, .7, 'wire') + drop(4.75, 4.75, 2.5, .9, 'route') +
    rise(3, plate(2.6) + area(.7, .7, 2.2, 5.2, 'wire strong', 2.6) + area(3.7, .7, 2.2, 2.2, 'wire strong', 2.6) + area(3.7, 3.7, 2.2, 2.2, 'wire strong', 2.6) + line([[2.9, 4.8, 2.6], [3.7, 4.8, 2.6]], 'wire strong') + line([[4.8, 2.9, 2.6], [4.8, 3.7, 2.6]], 'wire strong') + text(6.6, 0, 2.6, 'Network', 14, 5)) +
    drop(1.75, 1.75, 5.1, 2.6, 'wire') + drop(4.75, 4.75, 5.1, 2.6, 'route') +
    rise(6, plate(5.2) + disc(1.75, 1.75, 5.2, .7, 'wire strong') + disc(4.75, 1.75, 5.2, .7, 'wire strong') + disc(1.75, 4.75, 5.2, .7, 'wire strong') + disc(4.75, 4.75, 5.2, .7, 'dot alert alarm') + disc(4.75, 4.75, 5.2, .7, 'dot good fixed') + text(6.6, 0, 5.2, 'Identity', 14, 5)) +
    note(4.75, 4.75, 5.2, 44, 'Excess access', 'Least privilege');
}

// A build moves through three gates, is held at the second, and leaves once it is fixed.
function devsecops() {
  const { line, box, text, note } = space(160, 112, 31);
  const gates = [[2.6, 'Build'], [6, 'Test'], [9.4, 'Release']];
  const post = (x, y) => box(x, y, 0, .3, .3, 2.7);
  const beam = (x, tone) => box(x, 3.1 - 3, 2.7, .3, 2.8, .3, tone);
  const cube = [.2, .9, 0, 1.2, 1.2, 1.2];
  return rise(0, box(-.4, -.3, -.3, 12.8, 3.6, .3, 'ground') + line([[-.4, .8, 0], [12.4, .8, 0]], 'wire') + line([[-.4, 2.2, 0], [12.4, 2.2, 0]], 'wire')) +
    each(3, i => rise(i + 1, post(gates[i][0], .1))) +
    `<g class="parcel">${box(...cube)}${box(...cube, 'alert alarm')}${box(...cube, 'good fixed')}</g>` +
    each(3, i => rise(i + 1, post(gates[i][0], 2.6) + beam(gates[i][0]) + (i === 1 ? beam(gates[i][0], 'alert alarm') + beam(gates[i][0], 'good fixed') : '') + text(gates[i][0], 3.3, 0, gates[i][1], -12, 34, 'middle'))) +
    note(6.15, 1.5, 3, 34, 'Build blocked', 'Build passed');
}

// Many signals side by side; one rises above the rest and is routed to someone.
function managedSecurityMonitoring() {
  const { line, box, at, note } = space(292, 118, 30);
  const samples = 45;
  const height = (row, i) => {
    const x = i / (samples - 1);
    const calm = .22 + .16 * Math.sin(i * .55 + row * 2.1) + .13 * Math.sin(i * 1.27 + row * 4.7) + .08 * Math.sin(i * 2.3 + row);
    return Math.max(.04, calm * Math.sin(Math.PI * x) ** .5 + (row === 5 ? 2.5 * Math.exp(-(((x - .56) / .045) ** 2)) : 0));
  };
  const ridge = row => Array.from({ length: samples }, (_, i) => [i / (samples - 1) * 10.4, row * 1.15 + .4, height(row, i)]);
  return rise(0, box(-.2, 0, -.3, 10.8, 10, .3, 'ground')) + each(9, row => {
    const points = ridge(row);
    const outline = [[0, points[0][1], 0], ...points, [10.4, points[0][1], 0]].map(point => at(...point).join(' ')).join('L');
    const peak = points.slice(21, 30);
    return rise(row, `<path class="ridge" d="M${outline}Z"/>${line(points, 'wire strong')}${line(points, `signal s${row % 5}`)}`) +
      (row === 5 ? line(peak, 'trace alert alarm') + line(peak, 'trace good fixed') + note(.56 * 10.4, points[0][1], 2.85, 44, 'Critical alert', 'Routed to on-call') : '');
  });
}

// Controls ticked off one by one; the gap gets its evidence.
function complianceConsulting() {
  const { line, area, box, disc, text, note } = space(300, 128, 35);
  const sheet = z => box(0, 0, z, 6.8, 8.2, .1, 'plate');
  const top = 1.9;
  const tick = (y, name) => line([[.95, y + .45, top], [1.25, y + .72, top], [1.62, y + .1, top]], name);
  return rise(0, sheet(0)) + rise(2, sheet(.9)) + rise(4, sheet(1.8) + line([[.8, .8, top], [3.6, .8, top]], 'wire bold')) + each(5, row => {
    const y = 1.7 + row * 1.2;
    const gap = row === 3;
    return rise(row + 5, area(.8, y, .85, .85, 'wire strong', top) + line([[2.3, y + .25, top], [6, y + .25, top]], 'wire strong') + line([[2.3, y + .65, top], [4.6 + (row % 3) * .5, y + .65, top]], 'wire')) +
      (gap ? area(.8, y, .85, .85, 'cell alert alarm', top) + area(.8, y, .85, .85, 'cell good fixed', top) + tick(y, 'tick fixed') : tick(y, `tick draw t${row + 7}`));
  }) + note(1.22, 5.7, top, 52, 'Evidence gap', 'Evidence on file');
}

// Scope, assess, remediate: the same four systems on three steps.
function methodology() {
  const { line, area, box, suspect, text } = space(300, 268, 29);
  const spots = [[.5, .5, 1.3], [2.1, .5, .8], [.5, 2.1, .7], [2.1, 2.1, 1]];
  const step = (index, label, last) => {
    const x = index * 4.1 - 6;
    const y = 2.4 - index * 4.1;
    const z = index * 1.3;
    const [a, b, h] = spots[3];
    return rise(index * 3, box(x, y, z - .3 - index * 1.3, 3.6, 3.6, .3 + index * 1.3, 'ground') +
      spots.slice(0, 3).map(([sx, sy, sh]) => box(x + sx, y + sy, z, 1, 1, sh)).join('') + last(x + a, y + b, z, 1, 1, h) +
      text(x + 3.6, y + 3.6, z - .3 - index * 1.3, label, 0, 26, 'middle')) +
      (index ? '' : area(x + .2, y + .2, 3.2, 3.2, 'route', z));
  };
  // From the right corner of one step up to the left corner of the next.
  const link = index => {
    const [x, y, z] = [index * 4.1 - 2.4, 2.4 - index * 4.1, index * 1.3];
    return line([[x, y, z], [x + .5, y - .5, z], [x + .5, y - .5, z + 1.3]], 'route');
  };
  return step(0, 'Scope', box) + link(0) + step(1, 'Assess', (...shape) => box(...shape) + box(...shape, 'alert alarm-on')) + link(1) + step(2, 'Remediate', suspect);
}

// Scattered findings go in, a short ranked list comes out.
function about() {
  const { line, box, text } = space(272, 156, 25);
  const rows = [0, 1.1, 2, 3.2, 4, 5.1, 6.2, 7.1, 8];
  const inlet = (y, i) => [[-4.2 + (i % 3) * .9, y, 0], [.4, y, 0], [2.2, 2.7 + i * .32, 0], [3, 2.7 + i * .32, 0]];
  return rise(0, rows.map((y, i) => line(inlet(y, i), 'wire strong')).join('')) +
    rows.map((y, i) => line(inlet(y, i), `signal s${i % 5}`) + rise(i % 4, box(-4.5 + (i % 3) * .9, y - .2, 0, .4, .4, .4 + (i % 3) * .25))).join('') +
    rise(4, box(3, 2.4, 0, 3.2, 3.2, 3.2) + box(3.9, 3.3, 3.2, 1.4, 1.4, .25, 'good')) +
    each(3, i => line([[6.2, 2.9 + i * 1.1, 0], [7.2, 2.9 + i * 1.1, 0], [8, 1.4 + i * 2.6, 0], [9.4, 1.4 + i * 2.6, 0]], 'route')) +
    each(3, i => rise(5 + i, box(9.4, .7 + i * 2.6, 0, 1.4, 1.4, 2.6 - i * .9) + box(9.4, .7 + i * 2.6, 0, 1.4, 1.4, 2.6 - i * .9, 'good fixed'))) +
    text(-4.2, 8, 0, 'Findings', -6, 66) + text(10.8, 7.3, 0, 'Priorities', 0, 30, 'middle');
}

// A message goes over and an answer comes back.
function contact() {
  const { line, box, text } = space(300, 236, 27);
  const letter = name => `<g class="${name}">${box(-4.1, 3.3, 1.05, 1.5, 1.1, .12, name === 'reply' ? 'good' : '')}${line([[-4.1, 3.3, 1.17], [-3.35, 3.95, 1.17], [-2.6, 3.3, 1.17]], 'wire flap')}</g>`;
  return line([[-2.2, 1.6, 0], [1.6, -2.2, 0]], 'wire strong') + line([[-1.6, 2.2, 0], [2.2, -1.6, 0]], 'wire strong') +
    rise(0, box(-6.6, 1.6, -.3, 4.4, 4.4, .3, 'ground') + box(-6, 2.2, 0, 1.3, 1.3, 2) + box(-4.2, 2, 0, 1.2, 1, 1) + box(-6, 4.2, 0, 1.2, 1.2, 1.1) + box(-4.1, 4.1, 0, 1.3, 1.3, .6) + text(-2.2, 6, -.3, 'Your team', 0, 28, 'middle')) +
    rise(3, box(1.6, -6.6, -.3, 4.4, 4.4, .3, 'ground') + box(2.5, -5.7, 0, 2.6, 2.6, 2.4) + box(3.1, -5.1, 2.4, 1.4, 1.4, .25, 'good') + text(6, -2.2, -.3, 'RAKSENT', 0, 28, 'middle')) +
    letter('letter') + letter('reply');
}

// One tile per service; the chosen group rises out of the others.
function catalog(groups) {
  const unit = 36;
  const { at, box, text } = space(272, 122, unit);
  return groups.map(({ slug, name, icons }, column) => rise(column * 2, `<g class="group group-${slug}">${icons.map((paths, row) => {
    const shape = [column * 3.1, row * 3.1, 0, 2.8, 2.8, .4];
    const [left, top] = at(column * 3.1 + .55, row * 3.1 + .55, .4);
    const scale = 1.7 / 24 * unit;
    return `${box(...shape)}${box(...shape, 'good chosen')}<g class="stamp" transform="matrix(${[COS * scale, scale / 2, -COS * scale, scale / 2].map(value => value.toFixed(4)).join(' ')} ${left} ${top})">${paths}</g>`;
  }).join('')}${text(column * 3.1 + 1.4, 5.9, 0, name, -14, 36, 'middle')}</g>`)).join('');
}

// Every place on the map is there except this one.
function missing() {
  const { area, box } = space(300, 150, 34);
  const tiles = each(5, x => each(5, y => (x === 2 && y === 2
    ? area(x * 1.7, y * 1.7, 1.4, 1.4, 'wire dashed') : box(x * 1.7, y * 1.7, 0, 1.4, 1.4, .3 + ((x * 3 + y * 5) % 4) * .22))));
  return rise(0, tiles) + rise(5, `<g class="adrift">${box(3.4, 3.4, 2.6, 1.4, 1.4, .3, 'alert')}</g>`);
}

const drawings = {
  'penetration-testing': penetrationTesting,
  'vulnerability-assessment': vulnerabilityAssessment,
  'cloud-security': cloudSecurity,
  devsecops,
  'managed-security-monitoring': managedSecurityMonitoring,
  'compliance-consulting': complianceConsulting,
  methodology, about, contact, catalog, missing,
};

export function figure(name, { data, chosen } = {}) {
  return `<div class="figure figure-${name}"${chosen === undefined ? '' : ` data-group="${chosen}"`}>
    <svg viewBox="0 0 600 480" aria-hidden="true" focusable="false">${drawings[name](data)}</svg>
    <button class="motion-toggle" type="button" aria-label="Pause animation" hidden></button></div>`;
}
