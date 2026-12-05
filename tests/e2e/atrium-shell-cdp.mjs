#!/usr/bin/env node
// Compatibility entry point for the former ivory/glass atrium shell harness.
// The integrated midnight control-atrium redesign is covered by the durable
// cinematic-redesign harness; run that suite when this historical name is used.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(here, '../..');
const harness = path.join(here, 'cinematic-redesign-cdp.mjs');

console.log('tests/e2e/atrium-shell-cdp.mjs now delegates to tests/e2e/cinematic-redesign-cdp.mjs');
const result = spawnSync(process.execPath, [harness], {
  cwd: rootDir,
  env: process.env,
  stdio: 'inherit',
});

if (result.error) {
  console.error(result.error);
  process.exit(2);
}
process.exit(result.status ?? 1);
