import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';

// One file for file://, with no module imports or development server.
const result = await build({
  mode: 'offline',
  build: {
    write: false,
    lib: { entry: 'src/client/main.ts', name: 'BrowserArena', formats: ['iife'] },
  },
});
const files = [result].flat().flatMap(bundle => bundle.output);
const js = files.find(file => file.type === 'chunk');
const css = files.find(file => file.fileName.endsWith('.css'));
if (files.length !== 2 || !js || !css || js.imports.length || js.dynamicImports.length) {
  throw new Error('Hay recursos que faltan en el paquete offline.');
}
const template = await readFile('index.html', 'utf8');
const page = template
  .replace('</head>', () => '<style>' + css.source + '</style></head>')
  .replace('<script type="module" src="/src/client/main.ts"></script>',
    () => '<script>' + js.code.replace(/<\/script/gi, '<\\/script') + '</script>');
if (/<script[^>]*\bsrc=|@import|<link[^>]*href=/i.test(page)) {
  throw new Error('El HTML offline contiene referencias externas.');
}
await writeFile('Browser-Arena-Offline.html', page);
console.log('Browser-Arena-Offline.html listo');

// Keep previously saved local shortcuts working.
await writeFile('Skybreak-Offline.html',page);

