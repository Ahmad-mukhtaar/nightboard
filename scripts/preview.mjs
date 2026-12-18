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
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth), name);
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
  await page.click('#start');
  await page.waitForFunction(() => !document.querySelector('#pause').disabled);
  await page.click('#pause');
  assert.equal(await page.textContent('#status'), 'Paused');
  await shot('paused');
  await page.click('#back');
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.selectOption('#theme', 'ice');
  await page.click('#clock');
  await page.click('#start');
  await shot('clock');
  assert.equal(await page.locator('.tile').count(), 6);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
