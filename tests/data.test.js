import { test, expect } from 'bun:test';
import { validateMap, createDirectory, searchDirectory } from '../public/map-data.js';

const data = await Bun.file(new URL('../public/map.json', import.meta.url)).json();
const scene = await Bun.file(new URL('../data/sarmiento.scene.json', import.meta.url)).json();
const entries = createDirectory(data);

test('compiled map preserves every supplied building and indoor destination', () => {
  expect(validateMap(data)).toBe(data);
  expect(data.buildings).toHaveLength(scene.buildings.length);
  for (const original of scene.buildings) {
    const owner = data.objects.findIndex((item) => item.kind === 'building' && item.id === original.id);
    expect(data.objects[owner].name).toBe(original.name);
    const compiled = data.buildings.find((item) => item.owner === owner);
    const fields = ({ id, name, level, kind }) => ({ id, name, level, kind });
    expect(compiled.rooms.map(fields)).toEqual(original.destinations.map(fields));
  }
});

test('every camera retains floor geometry for the published directory', () => {
  for (const frame of data.frames) {
    for (const building of data.buildings) {
      for (const room of building.rooms) {
        expect(frame.floor[building.owner][room.level]).toBeArray();
      }
    }
  }
});

test('search finds destinations inside a building, including room aliases', () => {
  expect(searchDirectory(entries, 'library').some((item) => item.room?.name === 'Library')).toBe(true);
  const hyphenated = searchDirectory(entries, 'D-201').map((item) => item.id);
  expect(hyphenated.length).toBeGreaterThan(0);
  expect(searchDirectory(entries, 'D201').map((item) => item.id)).toEqual(hyphenated);
  expect(searchDirectory(entries, 'library building b')).toHaveLength(1);
});

test('bathroom searches distinguish male from female', () => {
  const matches = searchDirectory(entries, 'male bathroom');
  expect(matches.length).toBeGreaterThan(0);
  expect(matches.every((entry) => !entry.name.toLowerCase().includes('female'))).toBe(true);
});

test('browse excludes scenery and filters buildings and bathrooms', () => {
  expect(searchDirectory(entries, '', 'buildings')).toHaveLength(scene.buildings.length);
  expect(searchDirectory(entries).some((item) => ['tree', 'road'].includes(item.kind))).toBe(false);
  expect(searchDirectory(entries, '', 'bathrooms').every((item) => /bathroom/i.test(item.detail))).toBe(true);
  expect(searchDirectory(entries, 'no-such-campus-place')).toHaveLength(0);
});

test('invalid map versions and broken shapes fail before rendering', () => {
  for (const mutate of [
    (map) => { map.version = 2; },
    (map) => { map.frames[0].bounds[2] = 0; },
    (map) => { map.frames[0].marks[0] = [NaN, 0]; },
    (map) => { map.frames[0].shapes[0][0] = 100000; },
    (map) => { map.frames[0].shapes[0][1] = 'url(https://example.com)'; },
    (map) => { map.buildings[0].rooms.push({ id: 'invalid', name: 'Invalid', level: 100, kind: 'room', detail: 'Room' }); }
  ]) {
    const invalid = structuredClone(data);
    mutate(invalid);
    expect(() => validateMap(invalid)).toThrow('The campus map data is invalid.');
  }
});
