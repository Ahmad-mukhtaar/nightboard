import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const shot = async name => {
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'previews/' + name + '.png', fullPage: true });
    assert.ok(await page.evaluate(() => {
      const digits = [...document.querySelectorAll('#board .tile')];
      const frame = document.querySelector('#board').getBoundingClientRect();
      const controls = document.querySelector('#controls').getBoundingClientRect();
      return document.body.scrollWidth <= innerWidth && controls.bottom <= innerHeight &&
        digits.every(tile => {
          const rect = tile.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0 && rect.left >= frame.left && rect.right <= frame.right;
        });
    }), name);
  };
  await page.goto('http://127.0.0.1:8080/');
  await shot('focus');
  await page.click('#task-toggle');
  for (const task of ['Write field notes', 'Review imagery', 'Plan tomorrow']) {
    await page.fill('#task', task);
    await page.click('#add button');
  }
  await page.reload();
  await page.click('#task-toggle');
  assert.equal(await page.locator('li').count(), 3);
  await shot('departures');
  await page.click('#options');
  await page.selectOption('#theme', 'amber');
  await page.click('#close');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('li button:first-of-type').nth(1).click();
  assert.equal((await page.getAttribute('#manifest', 'aria-label')).slice(0, 3), 'A02');
  const continuation = page.locator('li:first-child .task-rail').nth(1);
  await continuation.waitFor();
  await shot('mobile');
  assert.equal((await continuation.locator('.falling span').allTextContents()).join(''), 'TES');
  await page.click('#options');
  await page.selectOption('#focus', 'custom');
  await page.fill('[aria-label="Focus minutes"]', '120');
  await page.click('#close');
  assert.equal(await page.getAttribute('#board', 'aria-label'), '120:00');
  await page.click('#start');
  await page.waitForFunction(() => !document.querySelector('#pause').disabled);
  await page.click('#pause');
  assert.match(await page.getAttribute('#manifest', 'aria-label'), /Paused/);
  assert.equal(await page.isVisible('#settings'), false);
  await shot('paused');
  await page.keyboard.press('b');
  await page.locator('li input').nth(1).check();
  assert.equal((await page.getAttribute('#manifest', 'aria-label')).slice(0, 3), 'A01');
  await page.locator('li button:last-child').nth(1).click();
  assert.equal(await page.locator('li').count(), 2);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.click('#options');
  await page.selectOption('#theme', 'ice');
  await page.click('#close');
  await page.click('#clock');
  await page.click('#start');
  assert.equal(await page.isVisible('#settings'), false);
  const checkCentre = async () => {
    const offsets = await page.locator('#board').evaluate(board => {
      const rect = board.getBoundingClientRect();
      return [(rect.left + rect.right - innerWidth) / 2, (rect.top + rect.bottom - innerHeight) / 2];
    });
    assert.ok(offsets.every(n => Math.abs(n) < 1), 'Clock offset ' + offsets);
  };
  await checkCentre();
  await shot('clock');
  const seconds = page.locator('#board .tile:last-child .tile-inner');
  for (let tick = 0; tick < 2; tick++) {
    await page.waitForSelector('#board .tile:last-child .flipping', { timeout: 1800 });
    const target = await seconds.locator('.landing span').textContent();
    assert.notEqual(await seconds.locator('.falling span').textContent(), target);
    await page.waitForSelector('#board .tile:last-child .flipping', { state: 'detached' });
    assert.equal(await seconds.locator('.falling span').textContent(), target);
  }
  await page.setViewportSize({ width: 820, height: 480 });
  const start = Date.now();
  while (Date.now() - start < 3200) {
    const frame = await page.screenshot({ type: 'jpeg', quality: 72 });
    const t = Date.now() - start;
    for (const part of frame.toString('base64').match(/.{1,4096}/g)) console.log('FRAME' + t + ' ' + part);
    await page.waitForTimeout(20);
  }
  assert.equal(await page.locator('#board .tile').count(), 8);
  await page.setViewportSize({ width: 320, height: 568 });
  await checkCentre();
  await shot('clock-small');
  await page.keyboard.press('b');
  await page.route('https://geocoding-api.open-meteo.com/**', route =>
    route.fulfill({ json: { results: [] } }));
  await page.fill('#city', 'Unknown');
  await page.click('#start');
  await page.waitForSelector('#ticker[aria-label*="CITY NOT FOUND"]');
  assert.match(await page.getAttribute('#manifest', 'aria-label'), /Device time/);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
