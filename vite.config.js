import { defineConfig } from 'vite';
// The board for students may not send anything anywhere. The dev server needs a connection to reload the page, so this is for the finished site.
const boardStaysLocal = { name: 'board-stays-local', apply: 'build', transformIndexHtml: { order: 'pre', handler: (html) => html.replace("connect-src 'self' ws:", "connect-src 'none'") } };
// Relative base: the same build works at any GitHub Pages subpath.
export default defineConfig({ base: './', worker: { format: 'es' }, plugins: [boardStaysLocal], build: { chunkSizeWarningLimit: 1500, modulePreload: { polyfill: false }, rolldownOptions: { input: { main: 'index.html', board: 'board/index.html' } } } });
