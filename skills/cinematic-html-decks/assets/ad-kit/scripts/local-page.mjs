import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { PRESETS } from './presets.mjs';

export const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.woff2':'font/woff2', '.json':'application/json' };
const within = (root, target) => target === root || target.startsWith(root + path.sep);

export async function serveLocalFile(html) {
  const entry = await fs.realpath(path.resolve(html));
  const root = path.dirname(entry);
  if (!(await fs.stat(entry)).isFile()) throw new Error(`Not a regular HTML file: ${entry}`);
  const server = http.createServer(async (request, response) => {
    try {
      const requestPath = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      const target = await fs.realpath(path.resolve(root, '.' + requestPath));
      if (!within(root, target) || !(await fs.stat(target)).isFile()) throw new Error('Forbidden path');
      response.writeHead(200, { 'Content-Type': MIME[path.extname(target)] || 'application/octet-stream', 'Cache-Control':'no-store' });
      response.end(await fs.readFile(target));
    } catch {
      response.writeHead(404, { 'Content-Type':'text/plain' });
      response.end('Local asset not found.');
    }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  return { root, entry, origin, url: `${origin}/${encodeURIComponent(path.basename(entry))}`, close: () => new Promise(resolve => server.close(resolve)) };
}

export async function openAd(html, preset, { browser: existingBrowser } = {}) {
  const spec = PRESETS[preset];
  if (!spec) throw new Error(`Unknown preset: ${preset}`);
  const server = await serveLocalFile(html);
  let browser = existingBrowser;
  let context;
  try {
    browser ||= await chromium.launch({ headless: true });
    context = await browser.newContext({ viewport: { width:spec.width, height:spec.height }, deviceScaleFactor:1, colorScheme:'light', reducedMotion:'no-preference', serviceWorkers:'block' });
    const errors = [], blocked = [];
    await context.route('**/*', route => {
      const url = route.request().url();
      if (url.startsWith(server.origin + '/') || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
      blocked.push(url);
      return route.abort('blockedbyclient');
    });
    await context.routeWebSocket('**/*', socket => { blocked.push(socket.url()); socket.close(); });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(`HTTP ${response.status()}: ${response.url()}`); });
    await page.goto(`${server.url}?preset=${encodeURIComponent(preset)}&t=0&export=1`, { waitUntil:'load' });
    await page.waitForFunction(() => typeof window.CinematicAd?.render === 'function', undefined, { timeout: 10000 });
    const definition = await page.evaluate(async () => {
      await window.CinematicAd.ready;
      await document.fonts.ready;
      await Promise.all([...document.images].map(img => img.decode()));
      return {duration:window.CinematicAd.duration,name:window.CinematicAd.name};
    }).catch(error=>{checkErrors();throw error});
    const {duration}=definition;
    if (!Number.isFinite(duration) || duration <= 0 || duration > 180) throw new Error('CinematicAd.duration must be finite, >0 and <=180 seconds.');
    function checkErrors() {
      if (blocked.length) throw new Error(`Remote network is blocked. Bundle assets locally: ${[...new Set(blocked)].join(', ')}`);
      if (errors.length) throw new Error(`Page errors: ${[...new Set(errors)].join('; ')}`);
    }
    async function render(time) {
      if (!Number.isFinite(time) || time < 0 || time > duration) throw new Error(`Frame time must be between 0 and ${duration}.`);
      await page.evaluate(async ({ time, spec, preset }) => {
        await window.CinematicAd.render(time, { width:spec.width, height:spec.height, preset });
        await document.fonts.ready;
        // Flush the compositor after transforms/masks; no animation clock is advanced.
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      }, { time, spec, preset });
      checkErrors();
      return page.screenshot({ type:'png', animations:'allow', caret:'hide', scale:'css' });
    }
    checkErrors();
    return { page, duration, name:definition.name, spec, render, checkErrors, close: async () => { await context.close(); if (!existingBrowser) await browser.close(); await server.close(); } };
  } catch (error) {
    await context?.close();
    if (!existingBrowser) await browser?.close();
    await server.close();
    throw error;
  }
}
