import { cpSync, existsSync, mkdirSync } from 'node:fs';
if (!existsSync('public/monaco/vs/loader.js')) {
  mkdirSync('public/monaco', { recursive: true });
  cpSync('node_modules/monaco-editor/min/vs', 'public/monaco/vs', { recursive: true });
}
