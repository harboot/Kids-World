import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, devices } from 'playwright';

const [baseURL, outputDir, backend = 'default'] = process.argv.slice(2);
if (!baseURL || !outputDir || !['default', 'software'].includes(backend)) {
  throw new Error('Usage: node scripts/benchmark-browser.mjs BASE_URL OUTPUT_DIR [default|software]');
}
const target = new URL(baseURL);
target.searchParams.set('area', 'flower-garden');
target.searchParams.set('view', 'benchmark');
target.searchParams.delete('benchmarkDevice');
await mkdir(outputDir, { recursive: true });

const viewport = { width: 1280, height: 720 };
const { defaultBrowserType, ...mobile } = devices['Pixel 7 landscape'];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  headless: true,
  args: backend === 'software' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [],
});

// Device descriptors ship with Playwright's browser version, which can differ
// from a system Chromium selected by CHROMIUM_PATH.
mobile.userAgent = mobile.userAgent.replace(/Chrome\/[\d.]+/, 'Chrome/' + browser.version());
const failures = [];
try {
  for (const [name, options] of [['desktop', { viewport }], ['mobile-emulation', mobile]]) {
    const url = new URL(target);
    if (name === 'mobile-emulation') url.searchParams.set('benchmarkDevice', 'emulated');
    const context = await browser.newContext({ ...options, reducedMotion: 'no-preference' });
    try {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      console.log(`Running ${name} on Chromium ${browser.version()}`);
      await page.goto(url.href);
      await page.getByRole('combobox', { name: 'Test' }).selectOption('full');
      await page.getByRole('button', { name: 'Start', exact: true }).click();
      await page.locator('#game:is([data-benchmark="complete"], [data-benchmark="interrupted"])')
        .waitFor({ timeout: 150_000 });
      const paths = {};
      for (const ext of ['json', 'csv']) {
        const download = page.waitForEvent('download', { timeout: 10_000 });
        await page.getByRole('link', { name: 'Export ' + ext.toUpperCase(), exact: true }).click();
        paths[ext] = resolve(outputDir, `${name}-${backend}.${ext}`);
        await (await download).saveAs(paths[ext]);
      }
      const report = JSON.parse(await readFile(paths.json, 'utf8'));
      const failed = report.scenarios.flatMap(phase => phase.actions.filter(action => !action.accepted));
      const csv = await readFile(paths.csv, 'utf8');
      if (report.mode !== 'full' || !Number.isFinite(report.score) || report.status !== 'complete' || report.measuredMs < 60_000 || report.webglContextLosses ||
          report.scenarios.length !== 7 || report.scenarios.some(phase => !phase.frames) ||
          report.lifecycle.resetMs.length !== 5 || failed.length || errors.length ||
          (backend === 'software' && report.environment?.gpu.backend !== 'software') ||
          (name === 'mobile-emulation' && !report.environment?.touch) ||
          !csv.includes('"fps.onePercentLow"')) {
        throw new Error(JSON.stringify({ name, interruption: report.interruption, failed, errors, paths }));
      }
      console.log(JSON.stringify({
        name, renderer: report.environment.gpu.renderer, averageFPS: report.overall.fps.average,
        p95FrameTime: report.overall.frameTimeMs.p95, paths,
      }));
    } catch (error) {
      failures.push(error);
      console.error(error.message);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}

if (failures.length) process.exitCode = 1;
