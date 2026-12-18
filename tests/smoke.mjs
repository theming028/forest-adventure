import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { checkCampaign, checkFirstJourney } from './journey.test.mjs';

const ROOT = process.cwd();
const ARTIFACTS = process.env.SMOKE_ARTIFACTS ?? path.join(ROOT, 'artifacts');
async function getFreePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.unref();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      const port = typeof address === 'object' && address ? address.port : null;
      probe.close((error) => {
        if (error) reject(error);
        else if (!port) reject(new Error('Could not reserve a local port'));
        else resolve(port);
      });
    });
  });
}

const PORT = process.env.SMOKE_PORT ? Number(process.env.SMOKE_PORT) : await getFreePort();
const BASE_URL = `http://127.0.0.1:${PORT}/?manual=1`;
const CHROME_PATH = process.env.CHROME_PATH ?? (process.platform === 'win32'
  ? path.join(process.env.ProgramFiles ?? 'C:/Program Files', 'Google/Chrome/Application/chrome.exe')
  : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');

async function waitForServer(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`Preview server did not start: ${lastError?.message ?? url}`);
}

async function stopServer(server) {
  if (!server || server.exitCode !== null) return;
  try {
    if (process.platform === 'win32') server.kill();
    else process.kill(-server.pid, 'SIGTERM');
  } catch {
    server.kill('SIGTERM');
  }
  await new Promise((resolve) => {
    const timer = setTimeout(resolve, 1500);
    server.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

async function state(page) {
  return page.evaluate(() => window.__forestTest.getState());
}

async function tick(page, frames = 1) {
  await page.evaluate((count) => window.__forestTest.tick(count), frames);
}

async function checkViewport(page) {
  const view = await page.locator('canvas').evaluate((canvas) => {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: bounds.x,
      y: bounds.y,
      w: bounds.width,
      h: bounds.height,
      ratio: canvas.width / canvas.height,
      play: Boolean(canvas.closest('.game-stage, .result-canvas')),
    };
  });
  const { width, height } = page.viewportSize();
  assert.equal(view.x, 0);
  assert.equal(view.y, 0);
  assert.equal(view.w, width);
  assert.equal(view.h, height);
  if (view.play) assert.ok(Math.abs(view.ratio - width / height) < 0.006, JSON.stringify(view));
}

async function screenshot(page, name) {
  await page.waitForTimeout(80);
  await page.screenshot({
    path: path.join(ARTIFACTS, name),
    fullPage: true,
    animations: 'disabled',
  });
}

const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
const server = spawn(
  process.execPath,
  [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
  {
    cwd: ROOT,
    detached: process.platform !== 'win32',
    stdio: 'ignore',
  },
);

let browser;
const runtimeErrors = [];

try {
  await mkdir(ARTIFACTS, { recursive: true });
  await waitForServer(BASE_URL);

  browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
  });

  const desktopContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const page = await desktopContext.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error') runtimeErrors.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => runtimeErrors.push(`pageerror: ${error.message}`));

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });

  // 1. Title screen + fixed pixel canvas.
  await page.locator('[data-action="new-journey"]').waitFor({ state: 'visible' });
  const canvasSize = await page.locator('canvas').evaluate((el) => ({
    width: el.width,
    height: el.height,
    clientWidth: el.clientWidth,
  }));
  assert.deepEqual({ width: canvasSize.width, height: canvasSize.height }, { width: 1536, height: 864 });
  assert.ok(canvasSize.clientWidth > 300, 'canvas should be visibly scaled');
  await checkViewport(page);
  await screenshot(page, 'title.png');
  await page.locator('.display-toggle').click();
  await page.waitForFunction(() => document.fullscreenElement === document.documentElement, null, {
    timeout: 5000,
  });
  console.log('✓ 标题页与 1536×864 绘本画布');

  // 2. New journey intro → hub.
  await page.locator('[data-action="new-journey"]').click();
  await page.locator('.dialogue-box').waitFor({ state: 'visible' });
  assert.equal((await state(page)).dialogue.key, 'intro');
  await page.locator('[data-action="dialogue-skip"]').click();
  await page.locator('.hub-screen').waitFor({ state: 'visible' });
  let s = await state(page);
  assert.equal(s.mode, 'hub');
  assert.equal(s.save.hasIntro, true);
  await checkViewport(page);
  assert.equal(await page.evaluate(() => Boolean(document.fullscreenElement)), true);
  await screenshot(page, 'hub.png');
  console.log('✓ 新旅程、开场对白与蘑菇屋基地');

  await checkFirstJourney(page, screenshot);
  await checkViewport(page);
  assert.equal(await page.evaluate(() => Boolean(document.fullscreenElement)), true);
  const beforeResize = (await state(page)).snapshot;
  await page.keyboard.press('Alt+Enter');
  await page.waitForFunction(() => !document.fullscreenElement, null, { timeout: 5000 });
  for (const [width, height] of [
    [1920, 1080],
    [3440, 1440],
    [1024, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(
      () => {
        const c = document.querySelector('canvas');
        return Math.abs(c.width / c.height - innerWidth / innerHeight) < 0.006;
      },
      null,
      { timeout: 5000 },
    );
    await checkViewport(page);
  }
  assert.deepEqual((await state(page)).snapshot, beforeResize);
  console.log('✓ 全屏跨场景保持，快捷键退出、超宽屏与平板缩放不改变关卡状态');
  // Run the legacy upgrade check against a clean profile after the earned rewards check.
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('[data-action="new-journey"]').click();
  await page.locator('[data-action="dialogue-skip"]').click();
  // 3. Resource grant + upgrade purchase changes persisted state.
  await page.evaluate(() => window.__forestTest.giveResources(50, 10, 0, 2));
  s = await state(page);
  assert.equal(s.save.logs, 50);
  assert.equal(s.save.ringLogs, 10);
  const roofButton = page.locator('[data-action="buy-upgrade"][data-id="roof"]');
  assert.equal(await roofButton.isEnabled(), true);
  await roofButton.click();
  s = await state(page);
  assert.equal(s.save.upgrades.roof, 1);
  assert.equal(s.save.logs, 48);
  assert.equal(s.save.ringLogs, 10);
  console.log('✓ 资源、蘑菇屋修缮与存档写入');

  // 4. Keyboard movement, jump, attack, dodge.
  await page.evaluate(() => window.__forestTest.startStage(0, 0));
  await tick(page, 4);
  s = await state(page);
  const startX = s.snapshot.x;
  await page.keyboard.down('KeyD');
  await tick(page, 24);
  await page.keyboard.up('KeyD');
  s = await state(page);
  assert.ok(s.snapshot.x > startX + 20, `right movement failed: ${startX} → ${s.snapshot.x}`);

  await tick(page, 12);
  const beforeJumpY = (await state(page)).snapshot.y;
  await page.keyboard.down('Space');
  await tick(page, 7);
  await page.keyboard.up('Space');
  s = await state(page);
  assert.ok(s.snapshot.y < beforeJumpY - 12, `jump failed: ${beforeJumpY} → ${s.snapshot.y}`);
  await tick(page, 55);

  await page.keyboard.press('KeyJ');
  await tick(page, 2);
  assert.equal((await state(page)).snapshot.playerState, 'attack');
  await tick(page, 35);

  await page.keyboard.press('KeyK');
  await tick(page, 2);
  assert.equal((await state(page)).snapshot.playerState, 'dodge');
  await tick(page, 30);
  console.log('✓ 移动、跳跃、攻击与闪避输入');

  // 5. Harvest stump with E.
  assert.equal(await page.evaluate(() => window.__forestTest.warpToStump()), true);
  await tick(page, 3);
  const logsBefore = (await state(page)).snapshot.logs;
  await page.keyboard.press('KeyE');
  await tick(page, 3);
  s = await state(page);
  assert.ok(s.snapshot.logs >= logsBefore + 2, `stump harvest failed: ${logsBefore} → ${s.snapshot.logs}`);
  await tick(page, 20); // Let the 0.28s harvest animation finish before casting.
  console.log('✓ 树桩交互与 +2 原木采集');

  // 6. Weather bell consumes energy and starts cooldown.
  await page.evaluate(() => window.__forestTest.fillEnergy());
  await tick(page, 1);
  const energyBefore = (await state(page)).snapshot.energy;
  await page.keyboard.press('KeyQ');
  await tick(page, 2);
  s = await state(page);
  assert.ok(
    s.snapshot.energy < energyBefore - 0.5,
    `energy was not spent: ${energyBefore} → ${s.snapshot.energy}`,
  );
  assert.ok(s.skillCooldown > 0, 'weather bell cooldown was not started');
  console.log('✓ 天气铃消耗能量、触发技能冷却');

  // 7. Three-second weather warning + visible HUD warning.
  await page.evaluate(() => window.__forestTest.setWeather('sunny', 3.1));
  await tick(page, 12);
  s = await state(page);
  assert.equal(s.warningVisible, true);
  const warning = page.locator('[data-hud="warning"]');
  assert.equal(await warning.isVisible(), true);
  assert.match(await warning.innerText(), /3 秒/);
  await screenshot(page, 'warning.png');
  console.log('✓ 3 秒天气切换预警与 HUD 提示');

  // 8. All five chapters boot with their signature weather and produce screenshots.
  const chapterShots = [
    [0, 'sunny', 'chapter-0-sunny.png'],
    [1, 'rain', 'chapter-1-rain.png'],
    [2, 'wind', 'chapter-2-wind.png'],
    [3, 'thunder', 'chapter-3-thunder.png'],
    [4, 'snow', 'chapter-4-snow.png'],
  ];
  for (const [chapter, weather, fileName] of chapterShots) {
    await page.evaluate(
      ({ chapter, weather }) => {
        window.__forestTest.startStage(chapter, 0);
        window.__forestTest.setWeather(weather);
        window.__forestTest.tick(30);
      },
      { chapter, weather },
    );
    await page.waitForTimeout(40);
    s = await state(page);
    assert.equal(s.mode, 'playing');
    assert.equal(s.chapter, chapter);
    assert.equal(s.snapshot.weather, weather);
    await screenshot(page, fileName);
  }
  console.log('✓ 五章关卡与晴/雨/风/雷/雪代表天气');

  await checkCampaign(page, screenshot);

  // 9. Boss damage, defeat delay, result, first-clear story continuation.
  await page.evaluate(() => {
    window.__forestTest.startBoss(4);
    window.__forestTest.setWeather('blizzard');
    window.__forestTest.tick(5);
  });
  const bossBefore = (await state(page)).bossHp;
  assert.ok(bossBefore > 0, 'boss should have positive HP');
  await page.evaluate(() => window.__forestTest.damageBoss(20));
  await tick(page, 3);
  s = await state(page);
  assert.ok(s.bossHp < bossBefore && s.bossHp > 0, `boss damage failed: ${bossBefore} → ${s.bossHp}`);
  await tick(page, 12); // Boss has a short post-hit invulnerability window.
  await screenshot(page, 'boss.png');

  await page.evaluate(() => window.__forestTest.defeatBoss());
  await tick(page, 100);
  s = await state(page);
  assert.equal(s.mode, 'result');
  assert.ok(s.result, 'result payload missing');
  assert.equal(s.pendingStory, 'ending');
  await screenshot(page, 'result.png');
  await page.locator('[data-action="result-primary"]').click();
  s = await state(page);
  assert.equal(s.dialogue.active, true);
  assert.equal(s.dialogue.key, 'ending');
  await page.locator('[data-action="dialogue-skip"]').click();
  s = await state(page);
  assert.equal(s.mode, 'ending');
  assert.equal(s.save.hasEnding, true);
  console.log('✓ Boss 血条、击败演出、结算与首次通关剧情');

  // 10. Persistence across reload.
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('[data-action="continue"]').waitFor({ state: 'visible' });
  s = await state(page);
  assert.equal(s.mode, 'title');
  assert.equal(s.save.upgrades.roof, 1);
  assert.equal(s.save.hasIntro, true);
  assert.equal(s.save.hasEnding, true);
  console.log('✓ 刷新后 localStorage 存档保留');

  await page.locator('[data-action="open-reset"]').click();
  await page.locator('[role="alertdialog"] [data-action="close-modal"]').click();
  assert.deepEqual((await state(page)).save, s.save);
  console.log('✓ 已有存档点击新旅程需确认，取消后记录不变');

  // 11. Daily challenge uses deterministic daily flag.
  await page.evaluate(() => window.__forestTest.startDaily());
  await tick(page, 5);
  s = await state(page);
  assert.equal(s.mode, 'playing');
  assert.equal(s.daily, true);
  assert.equal(s.snapshot.daily, true);
  assert.equal(s.snapshot.chapter, 0);
  const dailySave = s.save;
  for (const first of [true, false]) {
    await page.evaluate(() => window.__forestTest.finishStage());
    const result = await state(page);
    assert.equal(result.result.dailyBonus, first);
    assert.equal(result.save.logs, dailySave.logs + 6);
    assert.equal(result.save.ringLogs, dailySave.ringLogs + 1);
    if (first) await page.locator('[data-action="result-retry"]').click();
  }
  console.log('✓ 每日挑战首通发放奖励，重试不重复发放');

  await page.goto(BASE_URL.split('?')[0], { waitUntil: 'networkidle' });
  assert.equal(await page.evaluate(() => Boolean(window.game || window.__forestTest)), false);
  await page.locator('[data-action="continue"]').click();
  await page.locator('.hub-banter [data-action="start-stage"]').click();
  await page.keyboard.down('KeyD');
  await page.locator('[data-hud="route"]').evaluate(
    (el) =>
      new Promise((resolve, reject) => {
        const start = parseFloat(el.style.width);
        const deadline = performance.now() + 3500;
        function frame() {
          if (parseFloat(el.style.width) > start + 2) resolve(true);
          else if (performance.now() > deadline) reject(new Error('Real-time movement failed'));
          else requestAnimationFrame(frame);
        }
        frame();
      }),
  );
  await page.keyboard.up('KeyD');
  await page.keyboard.press('Escape');
  await page
    .locator('.overlay-backdrop .btn[data-action="resume"]')
    .waitFor({ state: 'visible', timeout: 3000 });
  await page.locator('.overlay-backdrop .btn[data-action="resume"]').click();
  await page.locator('.overlay-backdrop').waitFor({ state: 'detached', timeout: 3000 });
  console.log('✓ 正式入口使用实时主循环，移动和暂停恢复正常');
  await desktopContext.close();

  // 12. Mobile layout, touch controls and virtual stick movement.
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  const mobilePage = await mobileContext.newPage();
  mobilePage.on('console', (message) => {
    if (message.type() === 'error') runtimeErrors.push(`mobile console: ${message.text()}`);
  });
  mobilePage.on('pageerror', (error) => runtimeErrors.push(`mobile pageerror: ${error.message}`));
  await mobilePage.goto(BASE_URL, { waitUntil: 'networkidle' });
  await mobilePage.evaluate(() => localStorage.clear());
  await mobilePage.reload({ waitUntil: 'networkidle' });
  await mobilePage.evaluate(() => window.__forestTest.startStage(0, 0));
  await tick(mobilePage, 5);

  assert.equal(await mobilePage.locator('.game-screen.touch-enabled').count(), 1);
  const rightButton = mobilePage.locator('[data-virtual-action="right"]');
  assert.equal(await rightButton.isVisible(), true);
  assert.equal(await mobilePage.locator('[data-virtual-action="jump"]').isVisible(), true);
  const overflow = await mobilePage.evaluate(() => ({
    viewport: window.innerWidth,
    html: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  assert.ok(
    overflow.html <= overflow.viewport && overflow.body <= overflow.viewport,
    `horizontal overflow: ${JSON.stringify(overflow)}`,
  );

  const mobileStartX = (await state(mobilePage)).snapshot.x;
  await rightButton.dispatchEvent('pointerdown', {
    pointerId: 41,
    pointerType: 'touch',
    isPrimary: true,
    buttons: 1,
    bubbles: true,
  });
  await tick(mobilePage, 24);
  await rightButton.dispatchEvent('pointerup', {
    pointerId: 41,
    pointerType: 'touch',
    isPrimary: true,
    buttons: 0,
    bubbles: true,
  });
  await tick(mobilePage, 2);
  s = await state(mobilePage);
  assert.ok(s.snapshot.x > mobileStartX + 15, `touch movement failed: ${mobileStartX} → ${s.snapshot.x}`);
  await checkViewport(mobilePage);
  await screenshot(mobilePage, 'mobile.png');
  console.log('✓ 390×844 移动端无横向溢出、触控键可见且可移动');
  await mobilePage.setViewportSize({ width: 844, height: 390 });
  await mobilePage.evaluate(() => {
    window.__forestTest.startBoss(4);
    window.game.step(25);
  });
  await checkViewport(mobilePage);
  await screenshot(mobilePage, 'landscape.png');
  assert.equal(
    await mobilePage.locator('.touch-key').evaluateAll((keys) =>
      keys.every((key) => {
        const b = key.getBoundingClientRect();
        return b.width >= 40 && b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight;
      }),
    ),
    true,
  );
  console.log('✓ 横屏触控及首领战界面');
  await mobileContext.close();

  // Test the packaged file without the preview server, network or manual driver.
  const offline = await browser.newContext({ offline: true, viewport: { width: 1280, height: 800 } });
  const file = await offline.newPage();
  file.setDefaultTimeout(8000);
  file.on('pageerror', (err) => runtimeErrors.push(`offline error: ${err.message}`));
  file.on('requestfailed', (req) => runtimeErrors.push(`offline request: ${req.url()}`));
  await file.goto(pathToFileURL(path.join(ROOT, 'dist', 'Forest-Adventure.html')).href);
  await file.locator('.display-toggle').click();
  await file.waitForFunction(() => !!document.fullscreenElement);
  await file.locator('[data-action="new-journey"]').click();
  await file.locator('[data-action="dialogue-skip"]').click();
  await file.locator('.hub-banter [data-action="start-stage"]').click();
  await file.keyboard.down('KeyD');
  await file.locator('[data-hud="interactText"]').filter({ hasText: '唤醒花台' }).waitFor();
  await file.keyboard.up('KeyD');
  await file.keyboard.press('KeyQ');
  await file
    .locator('[data-hud="skillState"]')
    .filter({ hasText: /[0-9]s/ })
    .waitFor({ state: 'attached' });
  await file.waitForTimeout(240);
  await checkViewport(file);
  await screenshot(file, 'offline.png');
  await file.locator('.display-toggle').click();
  await file.waitForFunction(() => !document.fullscreenElement);
  await file.reload();
  await file.locator('[data-action="continue"]').waitFor();
  await offline.close();
  console.log('✓ 单文件离线启动、找到花台、施放技能与刷新后继续旅程');

  assert.deepEqual(runtimeErrors, [], `Runtime errors detected:\n${runtimeErrors.join('\n')}`);
  console.log('✓ 全流程无 console error / pageerror');
  console.log(`✓ 已生成首关及各场景截图：${ARTIFACTS}`);
} finally {
  if (browser) await browser.close().catch(() => {});
  await stopServer(server);
}
