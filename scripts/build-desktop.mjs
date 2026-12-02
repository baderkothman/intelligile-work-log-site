// Builds the static Next.js export that Tauri bundles. Run by `tauri build` (beforeBuildCommand).
import { spawnSync } from 'node:child_process';
import { rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
await rm(join(root, '.next-desktop'), { recursive: true, force: true });
const result = spawnSync(process.execPath, [join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'build'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, INTELLIGILE_DESKTOP_BUILD: '1' }
});
process.exit(result.status ?? 1);
