// Small, entirely synthetic explanations for the research atlas.
// No medical data, model inference, network requests, or saved user data.

let instanceNumber = 0;
const SVG_NS = 'http://www.w3.org/2000/svg';
const ink = '#dceaf0';
const muted = '#9db0bc';
const cyan = '#7edfd8';
const coral = '#f6a595';

function element(tag, attributes = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attributes)) {
    if (key === 'text') node.textContent = value;
    else if (key === 'style') Object.assign(node.style, value);
    else node.setAttribute(key, String(value));
  }
  for (const child of children) node.append(child);
  return node;
}

function svgElement(tag, attributes = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

function button(text, attributes = {}) {
  return element('button', {
    type: 'button', class: 'demo-button', text,
    style: { touchAction: 'manipulation', cursor: 'pointer' },
    ...attributes,
  });
}

function caption(text, id) {
  return element('p', {
    class: 'demo-caption', id, text,
    style: { margin: '9px 0 0', color: muted, fontSize: '14px', lineHeight: '1.45' },
  });
}

function row(children, extraStyle = {}) {
  return element('div', {
    class: 'demo-controls',
    style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', ...extraStyle },
  }, children);
}

function svgFrame(label, height = 144) {
  const svg = svgElement('svg', {
    viewBox: `0 0 400 ${height}`, role: 'img', 'aria-label': label,
    preserveAspectRatio: 'xMidYMid meet',
  });
  Object.assign(svg.style, {
    width: '100%', height: `${height}px`, display: 'block', borderRadius: '14px',
    background: '#091922', border: '1px solid rgba(151,198,210,.12)',
  });
  return svg;
}

function textNode(svg, x, y, text, fill = muted, size = 12) {
  const node = svgElement('text', { x, y, fill, 'font-size': size, 'font-family': 'inherit' });
  node.textContent = text;
  svg.append(node);
  return node;
}

function closedContour(cx, cy, radius, phase = 0, stretch = 1) {
  const points = [];
  const count = 44;
  for (let i = 0; i < count; i++) {
    const angle = i * Math.PI * 2 / count;
    const r = radius * (1 + .085 * Math.sin(3 * angle + phase) + .06 * Math.cos(5 * angle - phase));
    points.push([cx + Math.cos(angle) * r * stretch, cy + Math.sin(angle) * r]);
  }
  const midpoint = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let start = midpoint(points[count - 1], points[0]);
  let path = `M ${start[0].toFixed(2)} ${start[1].toFixed(2)}`;
  for (let i = 0; i < count; i++) {
    const end = midpoint(points[i], points[(i + 1) % count]);
    path += ` Q ${points[i][0].toFixed(2)} ${points[i][1].toFixed(2)} ${end[0].toFixed(2)} ${end[1].toFixed(2)}`;
  }
  return path + ' Z';
}

function mountCapsule(root, prefix, on) {
  const bookmarks = new Set();
  let frame = 1;
  const visual = svgFrame('An abstract generated image sequence. No clinical images are used.', 148);
  const defs = svgElement('defs');
  const gradient = svgElement('radialGradient', { id: `${prefix}-capsule-glow` });
  gradient.append(
    svgElement('stop', { offset: '0', 'stop-color': '#170f1b' }),
    svgElement('stop', { offset: '.42', 'stop-color': '#573148' }),
    svgElement('stop', { offset: '.78', 'stop-color': '#ce8a78' }),
    svgElement('stop', { offset: '1', 'stop-color': '#3d293b' }),
  );
  defs.append(gradient);
  visual.append(defs);
  const scene = svgElement('g');
  visual.append(scene);
  const frameLabel = textNode(visual, 18, 25, 'FRAME 01 / 24', ink);
  textNode(visual, 18, 44, 'Generated sequence');
  const bookmarkLabel = textNode(visual, 382, 25, '', coral);
  bookmarkLabel.setAttribute('text-anchor', 'end');
  const ticks = svgElement('g');
  visual.append(ticks);
  const scrubId = `${prefix}-frame`;
  const scrub = element('input', {
    id: scrubId, class: 'demo-range', type: 'range', min: 1, max: 24, step: 1, value: 1,
    'aria-label': 'Generated sequence frame',
    style: { width: '100%', accentColor: cyan, cursor: 'pointer' },
  });
  const bookmark = button('Bookmark frame', { 'aria-pressed': 'false' });
  const count = element('span', {
    class: 'demo-readout', role: 'status', 'aria-live': 'polite',
    style: { color: muted, fontSize: '14px', marginLeft: 'auto' },
  });

  function render() {
    const phase = frame * .23;
    scene.replaceChildren();
    scene.append(svgElement('path', {
      d: closedContour(213, 70, 52, phase, 1.05),
      fill: `url(#${prefix}-capsule-glow)`, stroke: '#a87373', 'stroke-width': '.6',
    }));
    for (let layer = 0; layer < 8; layer++) {
      const radius = 15 + layer * 4.5;
      scene.append(svgElement('path', {
        d: closedContour(213 + Math.sin(phase) * 3, 70 + Math.cos(phase) * 2, radius, phase + layer * .27, 1.05),
        fill: 'none', stroke: layer % 2 ? '#e7ad8b' : '#633549',
        'stroke-width': layer % 2 ? '1.5' : '2.2', opacity: '.36',
      }));
    }
    scene.append(svgElement('ellipse', {
      cx: 213 + Math.sin(phase) * 4, cy: 69, rx: 13, ry: 11,
      fill: '#201825', opacity: '.83',
    }));
    scene.append(svgElement('ellipse', {
      cx: 232, cy: 41 + Math.sin(phase) * 3, rx: 7, ry: 2.5,
      fill: '#fae4cc', opacity: '.42', transform: 'rotate(25 232 41)',
    }));
    ticks.replaceChildren();
    for (let i = 1; i <= 24; i++) {
      ticks.append(svgElement('rect', {
        x: 20 + (i - 1) * 15.1, y: i === frame ? 130 : 133,
        width: 10.4, height: i === frame ? 7 : 4, rx: 2,
        fill: i === frame ? cyan : bookmarks.has(i) ? coral : '#29414d',
      }));
    }
    frameLabel.textContent = `FRAME ${String(frame).padStart(2, '0')} / 24`;
    bookmarkLabel.textContent = bookmarks.has(frame) ? 'BOOKMARKED' : '';
    scrub.setAttribute('aria-valuetext', `Frame ${frame} of 24${bookmarks.has(frame) ? ', bookmarked' : ''}`);
    bookmark.textContent = bookmarks.has(frame) ? 'Remove bookmark' : 'Bookmark frame';
    bookmark.setAttribute('aria-pressed', String(bookmarks.has(frame)));
    bookmark.setAttribute('aria-label', `${bookmarks.has(frame) ? 'Remove bookmark from' : 'Bookmark'} frame ${frame}`);
    count.textContent = `${bookmarks.size} bookmarked`;
  }
  on(scrub, 'input', () => { frame = Number(scrub.value); render(); });
  on(bookmark, 'click', () => {
    if (bookmarks.has(frame)) bookmarks.delete(frame);
    else bookmarks.add(frame);
    render();
  });
  root.append(visual, scrub, row([bookmark, count]), caption(
    'Scrub and bookmark 24 synthetic illustrations. Bookmarks last only while this example is open.',
    `${prefix}-caption`,
  ));
  render();
}

function mountTrueMargin(root, prefix, on) {
  const visual = svgFrame('Two synthetic contours. Move the coral contour to align it with the cyan contour.');
  for (let x = 20; x < 400; x += 20) visual.append(svgElement('line', {
    x1: x, x2: x, y1: 0, y2: 144, stroke: '#20343f', 'stroke-width': '.5',
  }));
  for (let y = 12; y < 144; y += 20) visual.append(svgElement('line', {
    x1: 0, x2: 400, y1: y, y2: y, stroke: '#20343f', 'stroke-width': '.5',
  }));
  const path = closedContour(185, 73, 45, .8, 1.12);
  const reference = svgElement('path', {
    d: path, fill: cyan, 'fill-opacity': '.12', stroke: cyan, 'stroke-width': '1.8',
  });
  const moving = svgElement('path', {
    d: path, fill: coral, 'fill-opacity': '.16', stroke: coral, 'stroke-width': '1.8',
    'stroke-dasharray': '5 3',
  });
  visual.append(reference, moving);
  textNode(visual, 17, 23, 'REFERENCE', cyan);
  const key = textNode(visual, 383, 23, 'MOVING', coral);
  key.setAttribute('text-anchor', 'end');
  const offset = textNode(visual, 383, 129, '+22 px', ink, 14);
  offset.setAttribute('text-anchor', 'end');
  const id = `${prefix}-offset`;
  const label = element('label', { for: id, text: 'Horizontal shift', style: { color: muted, fontSize: '14px' } });
  const slider = element('input', {
    id, class: 'demo-range', type: 'range', min: -45, max: 45, step: 1, value: 22,
    style: { flex: '1', minWidth: '100px', accentColor: coral },
  });
  const reset = button('Align contours');
  function render() {
    const value = Number(slider.value);
    moving.setAttribute('transform', `translate(${value} 0)`);
    offset.textContent = `${value > 0 ? '+' : ''}${value} px`;
    slider.setAttribute('aria-valuetext', `${value} pixels from the reference`);
  }
  on(slider, 'input', render);
  on(reset, 'click', () => { slider.value = '0'; render(); });
  root.append(visual, row([label, slider, reset], { marginTop: '10px' }), caption(
    'A synthetic geometric overlay. Move the contours into alignment; this is not a registration result or an accuracy measurement.',
    `${prefix}-caption`,
  ));
  render();
}

function mountMRF(root, prefix, on) {
  const truth = ['A', 'B', 'C', 'A', 'B', 'C', 'A', 'B'];
  const before = ['A', 'C', 'C', 'A', 'A', 'C', 'A', 'B'];
  const after = ['B', 'B', 'C', 'C', 'B', 'C', 'A', 'B'];
  const cases = truth.map((reference, index) => ({
    number: index + 1, reference, before: before[index], after: after[index],
    changed: before[index] !== after[index],
    outcome: before[index] === after[index] ? 'same' : after[index] === reference ? 'corrected' : 'new error',
  }));
  let changedOnly = false;
  const all = button('All 8 cases', { 'aria-pressed': 'true' });
  const changedCount = cases.filter(item => item.changed).length;
  const changed = button(`Changed ${changedCount}`, { 'aria-pressed': 'false' });
  const summary = element('p', {
    class: 'demo-readout',
    text: `${before.filter((v, i) => v === truth[i]).length}/8 correct before · ${after.filter((v, i) => v === truth[i]).length}/8 after`,
    style: { margin: '10px 0', color: ink, fontSize: '14px' },
  });
  const grid = element('ul', {
    class: 'demo-grid', 'aria-label': 'Synthetic classifier cases: before and after labels',
    style: {
      listStyle: 'none', margin: '0', padding: '0', display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(85px, 1fr))', gap: '7px', minHeight: '145px', alignContent: 'start',
    },
  });
  const status = element('span', {
    role: 'status', 'aria-live': 'polite', class: 'demo-readout',
    style: { fontSize: '14px', color: muted, marginLeft: 'auto' },
  });
  function render() {
    grid.replaceChildren();
    const visible = cases.filter(item => !changedOnly || item.changed);
    for (const item of visible) {
      const color = item.outcome === 'corrected' ? cyan : item.outcome === 'new error' ? coral : muted;
      const tile = element('li', {
        class: 'demo-tile',
        'aria-label': `Case ${item.number}, reference ${item.reference}, before ${item.before}, after ${item.after}, ${item.outcome}`,
        style: {
          border: `1px solid ${item.changed ? color + '65' : '#29414d'}`, borderRadius: '9px',
          padding: '7px 8px', background: item.changed ? color + '0b' : '#0b1c25',
          minWidth: '0',
        },
      }, [
        element('div', { text: `${String(item.number).padStart(2, '0')} · ref ${item.reference}`, style: { color: muted, fontSize: '14px' } }),
        element('div', { text: `${item.before} / ${item.after}`, style: { color: ink, fontSize: '19px', lineHeight: '1.3', fontVariantNumeric: 'tabular-nums' } }),
        element('div', { text: item.outcome === 'corrected' ? 'fixed' : item.outcome, style: { color, fontSize: '14px' } }),
      ]);
      grid.append(tile);
    }
    all.setAttribute('aria-pressed', String(!changedOnly));
    changed.setAttribute('aria-pressed', String(changedOnly));
    for (const [control, selected] of [[all, !changedOnly], [changed, changedOnly]]) {
      control.style.borderColor = selected ? cyan : '#29414d';
      control.style.background = selected ? '#173b42' : '#10232e';
      control.style.color = selected ? cyan : ink;
    }
    status.textContent = `${visible.length} shown`;
  }
  on(all, 'click', () => { changedOnly = false; render(); });
  on(changed, 'click', () => { changedOnly = true; render(); });
  root.append(row([all, changed, status]), summary, grid, caption(
    'Synthetic saved labels, shown before / after. Two new errors and two corrections leave overall accuracy unchanged. No model runs here.',
    `${prefix}-caption`,
  ));
  render();
}

function shortestPath(start, goal, walls) {
  const queue = [start];
  const previous = new Map([[start, null]]);
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];
    if (current === goal) {
      const path = [];
      for (let node = goal; node !== null; node = previous.get(node)) path.push(node);
      return path.reverse();
    }
    const r = Math.floor(current / 8);
    const c = current % 8;
    // Fixed neighbor order makes equal-length route choices deterministic.
    const candidates = [[r, c + 1], [r + 1, c], [r, c - 1], [r - 1, c]];
    for (const [nr, nc] of candidates) {
      if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
      const next = nr * 8 + nc;
      if (walls.has(next) || previous.has(next)) continue;
      previous.set(next, current);
      queue.push(next);
    }
  }
  return null;
}

function mountSpatial(root, prefix, on) {
  const walls = new Set([10, 11, 18, 19, 20, 26, 28, 34, 35, 36, 42, 43, 44, 50]);
  let target = 63;
  const grid = element('div', {
    class: 'demo-grid', role: 'grid', 'aria-label': 'Eight by eight synthetic route grid',
    'aria-describedby': `${prefix}-grid-help`,
    style: {
      display: 'grid', gridTemplateColumns: 'repeat(8, 28px)', gridTemplateRows: 'repeat(8, 28px)',
      gap: '2px', flex: '0 0 238px', width: '238px',
    },
  });
  const cells = [];
  const readout = element('p', {
    class: 'demo-readout', role: 'status', 'aria-live': 'polite',
    style: { color: ink, fontSize: '16px', lineHeight: '1.4', margin: '0 0 10px' },
  });
  const detail = element('p', { style: { color: muted, fontSize: '14px', lineHeight: '1.4', margin: '0 0 12px' } });
  const help = element('p', {
    id: `${prefix}-grid-help`, text: 'Choose a cell. Arrow keys move; Enter selects.',
    style: { color: muted, fontSize: '14px', lineHeight: '1.45', margin: '12px 0 0' },
  });
  const reset = button('Reset route');
  const side = element('div', { style: { flex: '1', minWidth: '120px' } }, [
    readout, detail, reset, help,
  ]);

  function select(index) {
    if (walls.has(index)) return;
    target = index;
    render();
  }
  function focusCell(index) {
    cells.forEach((cell, i) => { cell.tabIndex = i === index ? 0 : -1; });
    cells[index].focus();
  }
  for (let r = 0; r < 8; r++) {
    const gridRow = element('div', { role: 'row', style: { display: 'contents' } });
    grid.append(gridRow);
    for (let c = 0; c < 8; c++) {
      const index = r * 8 + c;
      const cell = element('button', {
        type: 'button', role: 'gridcell', class: 'demo-tile', tabindex: index === 63 ? '0' : '-1',
        style: {
          width: '28px', height: '28px', padding: '0', border: '1px solid #29414d', borderRadius: '5px',
          display: 'grid', placeItems: 'center', fontSize: '12px', lineHeight: '1',
          cursor: walls.has(index) ? 'not-allowed' : 'pointer', touchAction: 'manipulation',
          background: '#10232e', color: ink,
        },
      });
      if (walls.has(index)) cell.setAttribute('aria-disabled', 'true');
      on(cell, 'click', () => { focusCell(index); select(index); });
      on(cell, 'keydown', event => {
        let next = index;
        if (event.key === 'ArrowRight') next = r * 8 + Math.min(c + 1, 7);
        else if (event.key === 'ArrowLeft') next = r * 8 + Math.max(c - 1, 0);
        else if (event.key === 'ArrowDown') next = Math.min(r + 1, 7) * 8 + c;
        else if (event.key === 'ArrowUp') next = Math.max(r - 1, 0) * 8 + c;
        else if (event.key === 'Home') next = event.ctrlKey ? 0 : r * 8;
        else if (event.key === 'End') next = event.ctrlKey ? 63 : r * 8 + 7;
        else return;
        event.preventDefault();
        focusCell(next);
      });
      cells.push(cell);
      gridRow.append(cell);
    }
  }
  function render() {
    const path = shortestPath(0, target, walls);
    const pathCells = new Set(path || []);
    cells.forEach((cell, index) => {
      const start = index === 0;
      const goal = index === target;
      const wall = walls.has(index);
      cell.style.background = start ? cyan : goal ? coral : wall ? '#4c5865' : pathCells.has(index) ? '#24545a' : '#10232e';
      cell.style.borderColor = goal ? coral : start ? cyan : '#29414d';
      cell.style.color = start || goal ? '#0b1c25' : ink;
      cell.textContent = start ? 'S' : goal ? 'D' : wall ? '·' : pathCells.has(index) ? '•' : '';
      const state = [start ? 'start' : '', goal ? 'destination' : '', wall ? 'blocked' : '', pathCells.has(index) && !start && !goal ? 'route' : ''].filter(Boolean).join(', ');
      cell.setAttribute('aria-label', `Row ${Math.floor(index / 8) + 1}, column ${index % 8 + 1}${state ? `, ${state}` : ''}`);
      cell.setAttribute('aria-selected', String(goal));
    });
    readout.textContent = path ? `${path.length - 1} ${path.length === 2 ? 'step' : 'steps'}` : 'No route';
    detail.textContent = `S: start · D: destination. ${path ? 'Highlighted cells form a shortest route.' : 'This destination is enclosed by blocked cells.'}`;
  }
  on(reset, 'click', () => {
    target = 63;
    cells.forEach((cell, index) => { cell.tabIndex = index === 63 ? 0 : -1; });
    render();
  });
  root.append(row([grid, side], { alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px' }), caption(
    'Synthetic, equal-cost grid using breadth-first search. A local planning illustration, not a navigation or clinical system.',
    `${prefix}-caption`,
  ));
  render();
}

/** Mount an isolated interaction and return a function that removes its listeners and DOM. */
export function mountDemo(id, container) {
  if (!(container instanceof Element)) throw new TypeError('mountDemo requires a container element.');
  const prefix = `atlas-demo-${++instanceNumber}`;
  const listeners = [];
  const root = element('div', {
    class: 'demo-widget', 'data-demo': id,
    style: { width: '100%', color: ink, boxSizing: 'border-box' },
  });
  const on = (node, event, handler) => {
    node.addEventListener(event, handler);
    listeners.push(() => node.removeEventListener(event, handler));
  };
  const mounts = { capsule: mountCapsule, truemargin: mountTrueMargin, mrf: mountMRF, spatial: mountSpatial };
  if (mounts[id]) mounts[id](root, prefix, on);
  else root.append(caption('This interaction is unavailable.', `${prefix}-caption`));
  container.replaceChildren(root);
  let cleaned = false;
  return () => {
    if (cleaned) return;
    cleaned = true;
    for (const remove of listeners) remove();
    root.remove();
  };
}
