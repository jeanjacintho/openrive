#!/usr/bin/env node
// Launcher for the TypeScript CLI (tools/cli.ts) via tsx, from any directory.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const root = path.resolve(__dirname, '..');
// Load .env.local then .env (existing process.env values win; .env.local wins over .env).
for (const name of ['.env.local', '.env']) {
  const file = path.join(root, name);
  if (fs.existsSync(file)) process.loadEnvFile(file);
}
const tsx = pathToFileURL(path.join(root, 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
const child = spawn(process.execPath, ['--import', tsx, path.join(root, 'tools', 'cli.ts'), ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, OPENRIVE_DATA_DIR: process.env.OPENRIVE_DATA_DIR || path.join(root, 'data') },
});
child.on('exit', (code) => process.exit(code ?? 1));
