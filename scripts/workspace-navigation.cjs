'use strict';
const assert = require('node:assert/strict');

module.exports = async function checkWorkspaceNavigation(browser) {
  const page = await browser.newPage({viewport: {width: 390, height: 844}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto('http://127.0.0.1:4173/?theme=forest');
    await page.locator('#forest-sound').click();
    assert.equal(await page.locator('#forest-sound').getAttribute('aria-pressed'), 'true');
    await page.locator('[data-tab="inbox"]').click();
    await page.locator('#title').fill('Workspace navigation test');
    await page.locator('#task-form button[type="submit"]').click();
    await page.locator('#notice').filter({hasText:/Đã lưu task/}).waitFor();
    const readTasks = () => page.evaluate(() => JSON.parse(localStorage.getItem('max-note-mvp-v1')).tasks);
    const tasks = await readTasks();
    assert.ok(tasks.some(task => task.title === 'Workspace navigation test'));
    for (const [label, selector] of [['Command Center', '#office-rooms'], ['Clarity', '#capacity'], ['Cozy 16-bit', '#desk-settings']]) {
      await page.getByRole('link', {name: label, exact: true}).click();
      await page.locator(selector).waitFor({state: 'attached'});
      assert.deepEqual(await readTasks(), tasks);
      assert.equal(await page.locator('html').getAttribute('data-theme'), 'forest');
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
};
