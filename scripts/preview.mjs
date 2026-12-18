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
      const digits = [...document.querySelectorAll('.tile')];
      const frame = document.querySelector('#board').getBoundingClientRect();
      const controls = document.querySelector('#controls').getBoundingClientRect();
      return document.body.scrollWidth <= innerWidth && controls.bottom <= innerHeight &&
        digits.every(tile => {
          const rect = tile.getBoundingClientRect();
          return rect.left >= frame.left && rect.right <= frame.right;
        });
    }), name);
  };
  await page.goto('http://127.0.0.1:8080/');
  for (const task of ['Write field notes', 'Review imagery', 'Plan tomorrow']) {
    await page.fill('#task', task);
    await page.click('#add button');
  }
  await page.reload();
  assert.equal(await page.locator('li').count(), 3);
  await shot('departures');
  await page.selectOption('#theme', 'mint');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('li button:first-of-type').nth(1).click();
  assert.equal(await page.textContent('#gate'), 'A02');
  await shot('mobile');
  await page.selectOption('#focus', 'custom');
  await page.fill('[aria-label="Focus minutes"]', '120');
  assert.equal(await page.getAttribute('#board', 'aria-label'), '120:00');
  await page.click('#start');
  await page.waitForFunction(() => !document.querySelector('#pause').disabled);
  await page.click('#pause');
  assert.equal(await page.textContent('#status'), 'Paused');
  await shot('paused');
  await page.keyboard.press('b');
  await page.locator('li input').nth(1).check();
  assert.equal(await page.textContent('#gate'), 'A01');
  await page.locator('li button:last-child').nth(1).click();
  assert.equal(await page.locator('li').count(), 2);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.selectOption('#theme', 'ice');
  await page.click('#clock');
  await page.click('#start');
  await shot('clock');
  assert.equal(await page.locator('.tile').count(), 6);
  await page.setViewportSize({ width: 320, height: 568 });
  await shot('clock-small');
  await page.keyboard.press('b');
  await page.route('https://geocoding-api.open-meteo.com/**', route =>
    route.fulfill({ json: { results: [] } }));
  await page.fill('#city', 'Unknown');
  await page.click('#start');
  await page.getByText('CITY NOT FOUND').waitFor();
  assert.equal(await page.textContent('#status'), 'Device time');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
