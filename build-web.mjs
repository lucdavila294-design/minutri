import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
rmSync('www', { recursive: true, force: true }); mkdirSync('www', { recursive: true });
for (const f of ['app.js', 'data.js', 'styles.css', 'index.html']) cpSync('src/' + f, 'www/' + f);
cpSync('src/fonts', 'www/fonts', { recursive: true });
await build({ entryPoints: ['src/claude-entry.js'], bundle: true, format: 'iife', outfile: 'www/claude.js', target: 'chrome100', minify: true });
await build({ entryPoints: ['src/native-entry.js'], bundle: true, format: 'iife', outfile: 'www/native.js', target: 'chrome100', minify: true });
console.log('web listo');
