// Adapted from Campus Map Builder, MIT copyright 2026 biiviid.
import { placeLabel } from './map-data.js';

const namespace = 'http://www.w3.org/2000/svg';
function vector(tag, attributes = {}) {
  const element = document.createElementNS(namespace, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}
function shape(geometry, attributes) {
  return Array.isArray(geometry)
    ? vector('polygon', { points: geometry.join(' '), ...attributes })
    : vector('path', { d: geometry, ...attributes });
}

export function createMap(svg, { onSelect, onViewChange }) {
  const drawing = svg.querySelector('#drawing');
  const overlays = svg.querySelector('#overlays');
  const floorLayer = vector('g', { class: 'floor-highlight' });
  let data, frame, home, lens;
  let angle = 0, selected = -1, floor = null, currentRoom = null;
  let labels = [], first = new Map(), tail = new Map();
  const pointers = new Map();
  let gesture;

  function displayFrame() {
    frame = data.frames[angle];
    const fragment = document.createDocumentFragment();
    first = new Map();
    tail = new Map();
    for (const [owner, fill, geometry, opacity, stroke, width] of frame.shapes) {
      const element = shape(geometry, { fill });
      if (opacity !== undefined) element.setAttribute('opacity', opacity);
      if (stroke) {
        element.setAttribute('stroke', stroke);
        element.setAttribute('stroke-width', width);
        element.setAttribute('stroke-linejoin', 'round');
        element.setAttribute('vector-effect', 'non-scaling-stroke');
      }
      if (owner >= 0) {
        if (!['tree', 'road'].includes(data.objects[owner].kind)) element.dataset.owner = owner;
        if (!first.has(owner)) first.set(owner, element);
        tail.set(owner, element);
      }
      fragment.append(element);
    }
    drawing.replaceChildren(fragment);
    labels = frame.labels.map(([owner]) => {
      const label = vector('text', { class: 'map-label', 'text-anchor': 'middle',
        'dominant-baseline': 'central', 'data-owner': owner });
      label.textContent = placeLabel(data.objects[owner]);
      const leader = vector('line', { class: 'label-leader', 'vector-effect': 'non-scaling-stroke' });
      return { owner, label, leader };
    });
    fit();
    highlight();
    onViewChange(frame.name);
  }

  function fit(preserveView = false) {
    if (!frame || !svg.clientWidth || !svg.clientHeight) return;
    const zoom = preserveView && home && lens ? home.w / lens.w : 1;
    const center = preserveView && lens ? [lens.x + lens.w / 2, lens.y + lens.h / 2] : null;
    const [x, y, w, h] = frame.bounds;
    const verticalPadding = Math.min(140, svg.clientHeight * .28);
    const scale = Math.max(w / Math.max(1, svg.clientWidth - 52), h / Math.max(1, svg.clientHeight - verticalPadding));
    const width = scale * svg.clientWidth;
    const height = scale * svg.clientHeight;
    home = { x: x + (w - width) / 2, y: y + (h - height) / 2, w: width, h: height };
    setLens(center ? {
      x: center[0] - width / zoom / 2, y: center[1] - height / zoom / 2,
      w: width / zoom, h: height / zoom
    } : { ...home });
  }

  function setLens(next) {
    lens = next;
    svg.setAttribute('viewBox', [lens.x, lens.y, lens.w, lens.h].join(' '));
    const scale = lens.w / Math.max(1, svg.clientWidth);
    const boxes = [];
    const lineHeight = 18 * scale;
    for (const { owner, label, leader } of labels) {
      const item = data.objects[owner];
      label.textContent = svg.clientWidth < 500 && /^[A-Z]$/.test(item.name) ? item.name : placeLabel(item);
      const [anchorX, anchorY] = frame.marks[owner];
      const visible = anchorX >= lens.x && anchorX <= lens.x + lens.w && anchorY >= lens.y && anchorY <= lens.y + lens.h;
      label.setAttribute('visibility', visible ? 'visible' : 'hidden');
      const halfWidth = (label.textContent.length * 3.6 + 4) * scale;
      const x = Math.max(lens.x + halfWidth + 8 * scale, Math.min(anchorX, lens.x + lens.w - halfWidth - 8 * scale));
      const left = x - halfWidth, right = x + halfWidth;
      const preferred = anchorY - 9 * scale;
      let y = preferred;
      for (let step = 1; boxes.some((box) => left < box.right && right > box.left && Math.abs(y - box.y) < lineHeight); step++) {
        y = preferred + (step % 2 ? -1 : 1) * Math.ceil(step / 2) * lineHeight;
      }
      boxes.push({ left, right, y });
      leader.setAttribute('visibility', !visible || y === preferred && x === anchorX ? 'hidden' : 'visible');
      leader.setAttribute('x1', anchorX);
      leader.setAttribute('x2', x);
      leader.setAttribute('y1', anchorY);
      leader.setAttribute('y2', y + Math.sign(anchorY - y) * 8 * scale);
      label.setAttribute('x', x);
      label.setAttribute('y', y);
      label.setAttribute('font-size', 12 * scale);
      label.setAttribute('stroke-width', 4 * scale);
    }
    overlays.querySelector('.destination-pin')?.setAttribute('r', 5 * scale);
    onViewChange(frame.name, Math.round(home.w / lens.w * 100));
  }

  function zoom(factor, x = svg.clientWidth / 2, y = svg.clientHeight / 2) {
    if (!lens) return;
    const w = Math.min(home.w * 2, Math.max(home.w / 9, lens.w / factor));
    const h = w / lens.w * lens.h;
    setLens({ x: lens.x + (lens.w - w) * x / svg.clientWidth,
      y: lens.y + (lens.h - h) * y / svg.clientHeight, w, h });
  }

  function highlight() {
    if (!frame) return;
    floorLayer.remove();
    floorLayer.replaceChildren();
    overlays.replaceChildren(...labels.map(({ leader }) => leader), ...labels.map(({ label }) => label));
    for (const { owner, label } of labels) label.classList.toggle('selected-label', owner === selected);
    if (selected < 0) return;
    const geometry = frame.floor[selected]?.[floor];
    const indoorStall = currentRoom?.kind === 'stall' && floor > 0;
    if (geometry && !indoorStall) {
      floorLayer.append(...geometry.map((item) => shape(item, { fill: '#8c1420', opacity: '.48' })));
      if (floor < 0) first.get(selected)?.before(floorLayer);
      else tail.get(selected)?.after(floorLayer);
    } else if (!indoorStall && frame.hulls[selected]) {
      const building = data.objects[selected].kind === 'building';
      overlays.prepend(shape(frame.hulls[selected], { class: building ? 'building-highlight' : 'place-highlight',
        fill: building ? '#8c1420' : 'none', 'fill-opacity': '.18', stroke: '#8c1420',
        'stroke-width': 2, 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' }));
    }
    if (indoorStall) {
      const [x, y] = frame.stalls[selected + '/' + currentRoom.id] || frame.marks[selected];
      overlays.append(vector('circle', { class: 'destination-pin', cx: x, cy: y,
        r: 5 * lens.w / svg.clientWidth, fill: '#8c1420', stroke: '#fff',
        'stroke-width': 1.5, 'vector-effect': 'non-scaling-stroke' }));
    }
  }

  function ensureVisible() {
    if (!lens || selected < 0) return;
    const anchor = floor < 0 ? frame.floorMarks?.[selected + '/' + floor]
      : currentRoom?.kind === 'stall' ? frame.stalls[selected + '/' + currentRoom.id] : null;
    const [x, y] = anchor || frame.marks[selected];
    if (x < lens.x + lens.w * .16 || x > lens.x + lens.w * .84
      || y < lens.y + lens.h * .2 || y > lens.y + lens.h * .8) {
      setLens({ ...lens, x: x - lens.w / 2, y: y - lens.h / 2 });
    }
  }

  function rotate() {
    if (!data) return;
    angle = (angle + 1) % data.frames.length;
    displayFrame();
    ensureVisible();
  }

  svg.addEventListener('wheel', (event) => {
    event.preventDefault();
    const rect = svg.getBoundingClientRect();
    zoom(Math.exp(-event.deltaY * .002), event.clientX - rect.left, event.clientY - rect.top);
  }, { passive: false });
  svg.addEventListener('pointerdown', (event) => {
    if (!lens || event.button > 0) return;
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    if (pointers.size === 1) gesture = { owner: event.target.closest('[data-owner]')?.dataset.owner,
      moved: false, x: event.clientX, y: event.clientY };
    else if (gesture) gesture.moved = true;
    svg.setPointerCapture(event.pointerId);
  });
  svg.addEventListener('pointermove', (event) => {
    if (!pointers.has(event.pointerId)) return;
    const previous = pointers.get(event.pointerId);
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    if (pointers.size >= 2) {
      const other = [...pointers].find(([id]) => id !== event.pointerId)[1];
      const oldDistance = Math.hypot(previous[0] - other[0], previous[1] - other[1]);
      const distance = Math.hypot(event.clientX - other[0], event.clientY - other[1]);
      const rect = svg.getBoundingClientRect();
      if (oldDistance > 1) zoom(distance / oldDistance,
        (event.clientX + other[0]) / 2 - rect.left, (event.clientY + other[1]) / 2 - rect.top);
    } else if (gesture && (gesture.moved || Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 4)) {
      gesture.moved = true;
      svg.classList.add('is-panning');
      const scale = lens.w / svg.clientWidth;
      setLens({ ...lens, x: lens.x - (event.clientX - previous[0]) * scale,
        y: lens.y - (event.clientY - previous[1]) * scale });
    }
  });
  function endPointer(event) {
    pointers.delete(event.pointerId);
    if (pointers.size) return;
    if (event.type === 'pointerup' && gesture && !gesture.moved && gesture.owner !== undefined) onSelect(Number(gesture.owner));
    gesture = null;
    svg.classList.remove('is-panning');
  }
  svg.addEventListener('pointerup', endPointer);
  svg.addEventListener('pointercancel', endPointer);
  svg.addEventListener('lostpointercapture', endPointer);
  svg.addEventListener('keydown', (event) => {
    if (!lens) return;
    const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (keys[event.key]) {
      event.preventDefault();
      const [x, y] = keys[event.key];
      setLens({ ...lens, x: lens.x + x * lens.w * .08, y: lens.y + y * lens.h * .08 });
    } else if (['+', '=', '-', 'Home', 'r', 'R'].includes(event.key)) {
      event.preventDefault();
      if (event.key === 'Home') reset();
      else if (event.key.toLowerCase() === 'r') rotate();
      else zoom(event.key === '-' ? 1 / 1.3 : 1.3);
    }
  });
  new ResizeObserver(() => { fit(true); ensureVisible(); }).observe(svg);

  function reset() {
    if (!data) return;
    angle = 0;
    displayFrame();
  }

  return {
    load(scene) { data = scene; displayFrame(); },
    setSelection(owner, level = null, room = null) {
      selected = owner; floor = level; currentRoom = room;
      highlight(); ensureVisible();
    },
    zoom, rotate, reset
  };
}
