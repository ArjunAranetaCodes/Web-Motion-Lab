const ns = 'http://www.w3.org/2000/svg';
const details = document.querySelector('#details');
const walls = document.querySelector('#walls');
const labels = document.querySelector('#labels');
const pale = '#b7cddd';
const soft = '#7998ad';
const ground = '#102233';
function draw(parent, tag, attributes, content) {
  const node = document.createElementNS(ns, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  if (content) node.textContent = content;
  parent.append(node);
}
function path(parent, d, stroke, width = 1) {
  draw(parent, 'path', { d, stroke, 'stroke-width': width, fill: 'none' });
}
function box(x, y, width, height, fill = 'none', stroke = soft, radius = 0) {
  draw(details, 'rect', { x, y, width, height, fill, stroke, rx: radius });
}
function label(x, y, value, color = pale, size = 11) {
  draw(labels, 'text', { x, y, fill: color, 'text-anchor': 'middle', 'font-family': 'Consolas, monospace', 'font-size': size, 'letter-spacing': 1 }, value);
}
function windowLine(d) {
  path(walls, d, ground, 7);
  path(walls, d, '#8cb4d0', 2);
}
function bed(x, y, width) {
  box(x, y, width, 48, '#23394a', soft, 3);
  box(x + 3, y + 4, 13, 40, '#32495b', soft, 2);
  path(details, `M${x + 22} ${y}v48`, soft);
}
box(254, 116, 192, 195, '#213d3c', 'none');
box(254, 116, 192, 195, 'url(#courtyard-fill)', 'none');
for (const [cx, cy, r] of [[312, 175, 27], [390, 261, 24], [291, 269, 13]]) {
  for (const radius of [r, r * .78]) {
    draw(details, 'circle', { cx, cy, r: radius, fill: '#75a79518', stroke: '#84a998' });
  }
  path(details, `M${cx - 4} ${cy}h8m-4 -4v8`, '#84a998');
}
bed(92, 128, 63);
bed(92, 239, 63);
bed(540, 133, 66);
box(521, 231, 80, 25, '#23394a', soft, 4);
box(580, 269, 20, 27, '#23394a', soft, 6);
box(97, 350, 27, 75, '#23394a', soft, 4);
box(124, 396, 67, 29, '#23394a', soft, 4);
box(148, 349, 42, 27, 'none', soft, 8);
box(566, 356, 45, 68, '#23394a');
box(496, 388, 46, 25, '#23394a', soft, 4);
for (const x of [501, 523]) {
  box(x, 377, 14, 10, 'none', soft, 3);
  box(x, 414, 14, 10, 'none', soft, 3);
}
path(walls, 'M315 441H78V101H622V441H385 M78 211H207V193 M207 170V101 M207 211V243 M207 267V311H78 M622 211H499V194 M499 170V101 M499 211V242 M499 265V311H622 M254 311V116H446V311H385 M315 311H254 M315 441V401 M385 441V401', pale, 5);
for (const d of ['M103 101h85','M78 229v54','M522 101h77','M622 228v49','M109 441h101','M483 441h89','M254 146v137','M446 146v137','M264 311h44','M392 311h45']) windowLine(d);
for (const d of ['M207 170h-23a23 23 0 0 0 23 23','M207 243h-24a24 24 0 0 0 24 24','M499 170h24a24 24 0 0 1-24 24','M499 242h24a23 23 0 0 1-24 23','M315 441h35a35 35 0 0 0-35-35','M385 441h-35a35 35 0 0 1 35-35']) path(details, d, soft);
path(details, 'M78 91V57 M622 91V57 M78 64H622 M72 70l12-12 M616 70l12-12 M67 101H36 M67 441H36 M44 101V441 M38 107l12-12 M38 447l12-12 M315 441v29h70v-29 M322 461h56 M651 126V91l-7 12m7-12 7 12', soft);
label(350, 55, '18.0 m', pale, 12);
label(44, 276, '12 m', pale, 12);
label(651, 82, 'N', pale, 12);
label(145, 195, 'BEDROOM 02');
label(145, 296, 'BEDROOM 03');
label(560, 195, 'PRIMARY BED');
label(551, 291, 'BATH');
label(350, 223, 'COURTYARD', '#d1ebdb', 14);
label(230, 228, 'HALL', soft, 9);
label(473, 228, 'HALL', soft, 9);
label(209, 371, 'LIVING');
label(547, 345, 'KITCHEN / DINING');
label(350, 387, 'ENTRY');
label(350, 491, 'COVERED PORCH', soft, 11);
path(details, 'M490 481h102m-102 -4v8m51 -8v8m51 -8v8', soft);
label(541, 499, 'SCHEMATIC', soft, 9);
