import { cp, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { compileMap } from './compile-map.mjs';

const root = new URL('../', import.meta.url);
await compileMap();
const destination = new URL('dist/', root);
await rm(destination, { recursive: true, force: true });
await mkdir(destination, { recursive: true });
await cp(new URL('public/', root), destination, { recursive: true });
await cp(new URL('vendor/campus-map-builder/LICENSE', root), new URL('toolkit-license.txt', destination));
console.log('Built ' + fileURLToPath(destination));
