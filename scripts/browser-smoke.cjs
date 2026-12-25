// Browser smoke verification of real Max Note UI interactions (synthetic data only).
// Runs against a temporary local HTTP server in GitHub Actions, not production or a real iPhone.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const URL = 'http://127.0.0.1:4173/';

async function openWithRetry(page) {
  for (let attempt = 0; attempt < 15; attempt++) {
    try { await page.goto(URL, { waitUntil: 'load', timeout: 3000 }); return; }
    catch (error) { if (attempt === 14) throw error; await new Promise(r => setTimeout(r, 400)); }
  }
}
async function tab(page, name) {
  await page.locator('[data-tab="' + name + '"]').click();
}
async function addTask(page, title, project = 'main') {
  await tab(page, 'inbox');
  await page.locator('#title').fill(title);
  await page.locator('#project').selectOption(project);
  await page.locator('#next').fill('Bước tiếp có thể làm');
  await page.locator('#task-form button[type="submit"]').click();
  await page.getByText(title, { exact: true }).first().waitFor();
}
async function scenario(browser, width) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, acceptDownloads: true });
  const page = await context.newPage();
  const label = width + 'px';
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  let cancelNextImport = false;
  page.on('dialog', dialog => {
    if (cancelNextImport) { cancelNextImport = false; return dialog.dismiss(); }
    return dialog.accept();
  });
  await openWithRetry(page);
  await addTask(page, 'Việc chính ' + label);
  await addTask(page, 'Việc freelance ' + label, 'freelance');
  await addTask(page, 'Việc Atlas ' + label, 'atlas');
  const active = await page.locator('#other-tasks .task').count();
  assert.equal(active, 3, label + ' should show three open tasks');
  await page.locator('#today-suggestions button').first().click();
  assert.equal(await page.locator('#today-tasks .task').count(), 1, 'focus selection should work');
  const focused = page.locator('#today-tasks .task').first();
  await focused.getByRole('button', { name: 'Sửa task' }).click();
  await focused.locator('.edit-pane input').nth(0).fill('Việc đã chỉnh ' + label);
  await focused.locator('.edit-pane select').selectOption('1');
  await focused.getByRole('button', { name: 'Lưu thay đổi' }).click();
  assert.equal(await focused.locator('.task-title').textContent(), 'Việc đã chỉnh ' + label);
  await focused.getByRole('button', { name: 'Xong', exact: true }).click();
  await tab(page, 'review');
  await page.locator('#review-status').getByText('1 Xong hôm nay').waitFor();
  await page.locator('#reflection').fill('Bản nháp chưa lưu ' + label);
  await tab(page, 'today');
  await tab(page, 'review');
  assert.equal(await page.locator('#reflection').inputValue(), 'Bản nháp chưa lưu ' + label,
    'tab switches must preserve unsaved reflection');
  await page.locator('#save-reflection').click();
  await page.reload();
  await tab(page, 'review');
  assert.equal(await page.locator('#reflection').inputValue(), 'Bản nháp chưa lưu ' + label,
    'saved reflection must survive reload');
  assert.equal(await page.locator('#review-status').getByText('1 Xong hôm nay').count(), 1);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click()
  ]);
  assert.match(download.suggestedFilename(), /^max-note-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
  assert.equal(exported.tasks.length, 3);
  assert.equal(exported.tasks.filter(x => x.status === 'done').length, 1);
  assert.equal(exported.reflections[Object.keys(exported.reflections)[0]], 'Bản nháp chưa lưu ' + label);

  // Corrupt input should not replace working data.
  await page.locator('#import-file').setInputFiles({
    name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('{broken')
  });
  await page.getByText(/Không nhập được:/).waitFor();
  assert.equal(await page.locator('#review-status').getByText('1 Xong hôm nay').count(), 1);

  // Simulate storage quota refusal on an otherwise valid import. In-memory data must stay intact.
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === 'max-note-mvp-v1') throw new DOMException('QuotaExceededError', 'QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  const replacement = { version: 1, tasks: [], reflections: {}, focusDate: '' };
  await page.locator('#import-file').setInputFiles({
    name: 'valid.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(replacement))
  });
  await page.getByText(/Không nhập được:/).waitFor();
  assert.equal(await page.locator('#review-status').getByText('1 Xong hôm nay').count(), 1,
    'failed import must not discard active tasks');
  await page.reload();
  await tab(page, 'review');
  assert.equal(await page.locator('#review-status').getByText('1 Xong hôm nay').count(), 1,
    'failed import must not destroy persisted tasks');
  // Cancel an import, then select the exact same file: the file input must reset.
  cancelNextImport = true;
  const cancelFile = {name: 'empty.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(replacement))};
  await page.locator('#import-file').setInputFiles(cancelFile);
  await page.waitForFunction(() => document.querySelector('#import-file').value === '', null, { timeout: 5000 });
  assert.equal(await page.locator('#import-file').inputValue(), '', 'cancelled file input should reset');
  assert.equal(await page.locator('#project-tasks .task').count(), 3, 'cancel must preserve tasks');
  // Successful import and round-trip restore through the actual UI.
  await page.locator('#import-file').setInputFiles({name: 'empty.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(replacement))});
  await page.getByText('Đã nhập bản sao lưu.').waitFor();
  assert.equal(await page.locator('#project-tasks .task').count(), 0);
  await page.locator('#import-file').setInputFiles({name: 'restore.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(exported))});
  await page.getByText('Đã nhập bản sao lưu.').waitFor();
  assert.equal(await page.locator('#project-tasks .task').count(), 3, 'valid import must restore tasks');
  assert.equal(await page.locator('#reflection').inputValue(), 'Bản nháp chưa lưu ' + label, 'reflection restored');
  await page.reload();
  await tab(page, 'review');
  assert.equal(await page.locator('#project-tasks .task').count(), 3, 'restored tasks must survive reload');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  assert.equal(overflow, false, 'horizontal overflow at ' + label);
  assert.deepEqual(errors, [], 'browser JavaScript errors at ' + label);
  console.log('PASS ' + label + ': create/edit/focus/done/review/draft/reload/export/corrupt-import/quota-import');
  await context.close();
}
async function focusLimitScenario(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await openWithRetry(page);
  for (let i = 1; i <= 4; i++) await addTask(page, 'Focus limit ' + i);
  for (let i = 1; i <= 3; i++) {
    await page.locator('#other-tasks .task').first().getByRole('button', { name: 'Chọn hôm nay' }).click();
  }
  assert.equal(await page.locator('#today-tasks .task').count(), 3);
  await page.locator('#other-tasks .task').first().getByRole('button', { name: 'Chọn hôm nay' }).click();
  await page.getByText('Chỉ nên chọn tối đa ba việc quan trọng mỗi ngày.').waitFor();
  assert.equal(await page.locator('#today-tasks .task').count(), 3, 'fourth focus rejected');
  await page.reload();
  assert.equal(await page.locator('#today-tasks .task').count(), 3, 'same-day focus preserved');
  console.log('PASS focus-limit: three selected, fourth rejected, reload retained');
  await context.close();
}
async function failedWriteScenario(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  page.on('dialog', dialog => dialog.accept());
  await openWithRetry(page);
  await addTask(page, 'Task that must survive failed writes');
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === 'max-note-mvp-v1') throw new DOMException('Blocked', 'QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  await page.locator('#other-tasks .task').first().getByRole('button', { name: 'Xong', exact: true }).click();
  assert.equal(await page.locator('#other-tasks .task').count(), 1, 'failed Done write must roll back');
  assert.match(await page.locator('#other-tasks .task-meta').first().textContent(), /Cần làm/);
  await page.locator('#other-tasks .task').first().getByRole('button', { name: 'Xóa', exact: true }).click();
  assert.equal(await page.locator('#other-tasks .task').count(), 1, 'failed delete must roll back');
  await tab(page, 'inbox');
  await page.locator('#title').fill('Unsaved new task');
  await page.locator('#task-form button[type="submit"]').click();
  assert.equal(await page.locator('#title').inputValue(), 'Unsaved new task', 'failed add stays retryable');
  await tab(page, 'projects');
  assert.equal(await page.locator('#project-tasks .task').count(), 1, 'failed add must roll back');
  await tab(page, 'review');
  await page.locator('#reflection').fill('Draft should not appear saved');
  await page.locator('#save-reflection').click();
  assert.equal(await page.locator('#reflection').inputValue(), 'Draft should not appear saved', 'failed reflection remains draft');
  assert.match(await page.locator('#notice').textContent(), /hoàn tác/);
  await page.reload();
  await tab(page, 'review');
  assert.equal(await page.locator('#reflection').inputValue(), '', 'failed reflection must not persist');
  assert.equal(await page.locator('#project-tasks .task').count(), 1, 'original task must survive reload');
  console.log('PASS write-failure: task status/delete/create/reflection rolled back; reload preserved original');
  await context.close();
}
async function workspaceScenario(browser,width) {
 const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'});
 const page=await context.newPage(), errors=[];page.on('pageerror',e=>errors.push(e.message));
 await openWithRetry(page);await addTask(page,'Workspace check '+width,'atlas');
 assert.equal(await page.locator('#desk-project-overview .desk-project-tile').count(),4);assert.equal(await page.locator('#desk-review-short-open').isVisible(),true);assert.equal(await page.locator('#desk-hub-mini').isVisible(),true);await tab(page,'focus');assert.equal(await page.locator('#desk-task-select option').count(),1);
 await page.locator('#desk-check-input').fill('Một bước thử');await page.locator('#desk-check-add').click();await page.locator('#desk-checklist input').check();assert.match(await page.locator('#desk-checklist').textContent(),/1\/1 bước/);await page.locator('#desk-task-doing').click();
 await page.locator('#desk-timer-toggle').click();
 await page.waitForFunction(()=>document.querySelector('#desk-timer').textContent!=='25:00');
 await page.locator('#desk-timer-toggle').click();
 assert.equal(await page.locator('#desk-timer-state').textContent(),'Tạm dừng');
 await tab(page,'hub');assert.match(await page.locator('#desk-hub-grid').textContent(),/1 làm/);
 assert.match(await page.locator('#pane-hub').textContent(),/Chưa kết nối/);
 await tab(page,'focus');await page.locator('#desk-task-done').click();
 await tab(page,'hub');assert.match(await page.locator('#desk-hub-grid').textContent(),/1\/1 xong/);
 await addTask(page,'Draft A '+width,'main');await addTask(page,'Draft B '+width,'main');await tab(page,'focus');const select=page.locator('#desk-task-select');await select.selectOption({label:'Draft A '+width});await page.locator('#desk-scratch').fill('Nháp A');await select.selectOption({label:'Draft B '+width});assert.equal(await page.locator('#desk-scratch').inputValue(),'');await page.locator('#desk-scratch').fill('Nháp B');await select.selectOption({label:'Draft A '+width});assert.equal(await page.locator('#desk-scratch').inputValue(),'Nháp A');await page.locator('#desk-settings').click();await page.locator('#desk-actor-choice').selectOption('witch');await page.locator('#desk-motion-choice').selectOption('off');await page.reload();
 assert.equal(await page.locator('#desk-companion').getAttribute('data-actor'),'witch');
 assert.equal(await page.locator('html').getAttribute('data-desk-motion'),'off');await page.locator('#desk-settings').click();await page.locator('#season-choice').selectOption('autumn');await page.locator('#season-light').selectOption('night');await page.reload();assert.equal(await page.locator('html').getAttribute('data-season'),'autumn');assert.equal(await page.locator('html').getAttribute('data-season-light'),'night');assert.equal(await page.locator('.season-edge i').first().evaluate(e=>getComputedStyle(e).animationName),'none');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
 assert.deepEqual(errors,[]);await context.close();console.log('PASS workspace '+width);
}

async function catCursorScenario(browser) {
  const context=await browser.newContext({viewport:{width:1280,height:800}});
  try{
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await openWithRetry(page);
    const cat=page.locator('canvas.max-cat-cursor');
    await page.locator('.desk-brand').hover();
    await cat.waitFor({state:'visible'});
    assert.equal(await cat.evaluate(e=>getComputedStyle(e).pointerEvents),'none');
    await page.waitForFunction(()=>document.querySelector('.max-cat-cursor')?.dataset.state==='sit');
    await page.locator('#desk-settings').click();
    await page.locator('#cat-cursor-choice').selectOption('off');
    await cat.waitFor({state:'detached'});
    await page.reload();
    await page.locator('#desk-settings').click();
    assert.equal(await page.locator('#cat-cursor-choice').inputValue(),'off');
    await page.locator('#cat-cursor-choice').selectOption('cat');
    await page.locator('#desk-motion-choice').selectOption('off');
    await page.locator('.desk-brand').hover();
    assert.equal(await cat.isVisible(),false);
    await page.locator('#desk-motion-choice').selectOption('full');
    await tab(page,'inbox');await page.locator('#title').hover();
    assert.equal(await cat.isVisible(),false);
    await tab(page,'focus');await page.locator('.desk-brand').hover();
    assert.equal(await cat.isVisible(),false);
    assert.deepEqual(errors,[]);
    console.log('PASS cat cursor: desktop behavior, preference and focus/input suppression');
  }finally{await context.close();}
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try { await require('./workspace-navigation.cjs')(browser); await scenario(browser, 390); await scenario(browser, 320); await focusLimitScenario(browser); await failedWriteScenario(browser); await workspaceScenario(browser,320); await workspaceScenario(browser,390); await workspaceScenario(browser,1280); await catCursorScenario(browser); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
