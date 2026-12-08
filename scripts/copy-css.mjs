import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const dist = resolve(root, 'dist');

mkdirSync(dist, { recursive: true });
copyFileSync(resolve(root, 'src/styles/styles.css'), resolve(dist, 'styles.css'));

for (const file of ['react.js', 'react.cjs']) {
  const filePath = resolve(dist, file);
  const content = readFileSync(filePath, 'utf8');
  if (!content.startsWith('"use client";')) {
    writeFileSync(filePath, `"use client";\n${content}`, 'utf8');
  }
}
