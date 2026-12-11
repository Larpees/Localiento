// Adapted from Campus Map Builder. See toolkit-license.txt in the built site.
const finite = (value) => typeof value === 'number' && Number.isFinite(value);
const pair = (value) => Array.isArray(value) && value.length === 2 && value.every(finite);

export function validateMap(data) {
  const require = (valid) => { if (!valid) throw new Error('The campus map data is invalid.'); };
  require(data?.version === 1 && Array.isArray(data.objects) && Array.isArray(data.buildings));
  require(Array.isArray(data.frames) && data.frames.length === 4);
  const owner = (value) => Number.isInteger(value) && value >= 0 && value < data.objects.length;
  const geometry = (value) => typeof value === 'string' ? value.length > 0
    : Array.isArray(value) && value.length >= 6 && value.length % 2 === 0 && value.every(finite);
  const color = (value) => typeof value === 'string' && /^(#[\da-f]{3,8}|none)$/i.test(value);
  const ids = new Set();
  for (const item of data.objects) {
    require(item && ['id', 'name', 'detail', 'kind'].every((key) => typeof item[key] === 'string'));
    const key = item.kind + '/' + item.id;
    require(item.id.length > 0 && !ids.has(key));
    ids.add(key);
  }
  const buildings = new Set();
  for (const building of data.buildings) {
    require(owner(building.owner) && data.objects[building.owner].kind === 'building');
    require(!buildings.has(building.owner));
    buildings.add(building.owner);
    require(Array.isArray(building.floors) && building.floors.every((level) => Number.isInteger(level) && level !== 0));
    require(Array.isArray(building.rooms));
    const rooms = new Set();
    for (const room of building.rooms) {
      require(room && typeof room.id === 'string' && room.id.length > 0 && !rooms.has(room.id));
      rooms.add(room.id);
      require(typeof room.name === 'string' && typeof room.detail === 'string');
      require(['room', 'bathroom', 'stall'].includes(room.kind) && building.floors.includes(room.level));
    }
  }
  for (const frame of data.frames) {
    require(typeof frame.name === 'string');
    require(Array.isArray(frame.bounds) && frame.bounds.length === 4 && frame.bounds.every(finite));
    require(frame.bounds[2] > 0 && frame.bounds[3] > 0);
    require(Array.isArray(frame.marks) && frame.marks.length === data.objects.length && frame.marks.every(pair));
    require(Array.isArray(frame.labels) && frame.labels.every((entry) => Array.isArray(entry) && owner(entry[0]) && typeof entry[1] === 'string'));
    require(Array.isArray(frame.shapes));
    for (const shape of frame.shapes) {
      require(Array.isArray(shape) && (shape[0] === -1 || owner(shape[0])) && color(shape[1]) && geometry(shape[2]));
      require(shape[3] === undefined || finite(shape[3]) && shape[3] >= 0 && shape[3] <= 1);
      require(shape[4] === undefined || shape[4] === null || color(shape[4]));
      require(shape[5] === undefined || finite(shape[5]) && shape[5] >= 0);
    }
    require(frame.floor && typeof frame.floor === 'object' && frame.hulls && typeof frame.hulls === 'object');
    for (const [key, floors] of Object.entries(frame.floor)) {
      require(owner(Number(key)) && floors && typeof floors === 'object');
      for (const shapes of Object.values(floors)) require(Array.isArray(shapes) && shapes.every(geometry));
    }
    for (const [key, hull] of Object.entries(frame.hulls)) require(owner(Number(key)) && geometry(hull));
    require(frame.stalls && typeof frame.stalls === 'object' && Object.values(frame.stalls).every(pair));
    if (frame.floorMarks) require(Object.values(frame.floorMarks).every(pair));
  }
  return data;
}

export const normalize = (text) => text.toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/\b([a-z])-(?=\d)/g, '$1').trim();

export function floorLabel(level) {
  return level < 0 ? 'Basement ' + -level : level === 1 ? 'Ground floor' : 'Floor ' + level;
}

export function roomLabel(room) {
  return room.kind === 'room' && /^\d+$/.test(room.name) ? 'Room ' + room.name : room.name;
}

export function placeLabel(item) {
  return item.kind === 'building' && /^[A-Z]$/.test(item.name) ? 'Building ' + item.name : item.name;
}

export function placeDetail(data, owner) {
  const item = data.objects[owner];
  const building = data.buildings.find((entry) => entry.owner === owner);
  if (!building) return item.detail;
  return building.floors.length + (building.floors.length === 1 ? ' floor' : ' floors')
    + (building.rooms.length ? ' · ' + building.rooms.length + (building.rooms.length === 1 ? ' destination' : ' destinations') : '');
}

export function createDirectory(data) {
  const entries = [];
  for (const [owner, item] of data.objects.entries()) {
    if (['building', 'structure', 'area', 'gate'].includes(item.kind)
      || item.kind === 'prop' && /bathroom|stall/i.test(item.detail)) {
      entries.push({ owner, name: placeLabel(item), detail: placeDetail(data, owner), searchDetail: item.detail, id: item.id, kind: item.kind });
    }
  }
  for (const building of data.buildings) {
    for (const room of building.rooms) {
      entries.push({ owner: building.owner, room, name: roomLabel(room), kind: room.kind,
        id: data.objects[building.owner].id + '/' + room.id,
        detail: placeLabel(data.objects[building.owner]) + ' · ' + floorLabel(room.level) + ' · ' + room.detail });
    }
  }
  return entries;
}

export function searchDirectory(entries, query = '', category = 'all') {
  const text = normalize(query);
  const terms = text.split(/\s+/).filter(Boolean);
  return entries.filter((entry) => {
    if (category === 'buildings' && entry.kind !== 'building') return false;
    if (category === 'bathrooms' && !/bathroom/i.test(entry.detail)) return false;
    if (!text && category === 'all' && entry.room) return false;
    const haystack = normalize(entry.name + ' ' + entry.detail + ' ' + (entry.searchDetail || '') + ' ' + entry.id);
    return terms.every((term) => /^(male|female|both)$/.test(term) && haystack.includes('bathroom')
      ? haystack.split(/\W+/).includes(term) : haystack.includes(term));
  }).sort((a, b) => {
    const rank = (entry) => normalize(entry.name) === text ? 0 : normalize(entry.name).startsWith(text) ? 1 : 2;
    return rank(a) - rank(b) || a.name.localeCompare(b.name, undefined, { numeric: true });
  });
}
