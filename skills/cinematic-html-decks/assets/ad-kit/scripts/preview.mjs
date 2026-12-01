import path from 'node:path';
import { serveLocalFile, PACKAGE_ROOT } from './local-page.mjs';
const html = process.argv[2] || path.join(PACKAGE_ROOT, 'examples/index.html');
if (/^[a-z][a-z\d+.-]*:/i.test(html)) throw new Error('Preview accepts a local HTML file, not a URL.');
const server = await serveLocalFile(html);
console.log(`Preview: ${server.url}?preset=x-square`);
console.log(`Held frame: ${server.url}?preset=meta-vertical&t=6`);
console.log('Local files only. Press Ctrl+C to stop.');
process.on('SIGINT', async () => { await server.close(); process.exit(0); });
