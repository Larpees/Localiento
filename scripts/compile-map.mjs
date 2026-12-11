import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { rename, rm } from 'node:fs/promises';
import { validateMap } from '../public/map-data.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = fileURLToPath(new URL('../public/map.json', import.meta.url));
const temporary = output + '.tmp';

export async function compileMap() {
  try {
    const result = spawnSync(process.execPath, [
      'vendor/campus-map-builder/viewer/build-map.cjs',
      'data/sarmiento.scene.json', temporary
    ], { cwd: root, encoding: 'utf8' });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(result.stderr || 'Map compilation failed.');
    validateMap(await Bun.file(temporary).json());
    await rename(temporary, output);
    console.log(result.stdout.trim());
  } finally {
    await rm(temporary, { force: true });
  }
}

if (import.meta.main) await compileMap();
