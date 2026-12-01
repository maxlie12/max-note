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
async function officeScenario(browser) {
  const context=await browser.newContext({viewport:{width:390,height:844}});
  const page=await context.newPage();
  await openWithRetry(page);
  await addTask(page,'Existing task');
  const snapshot=()=>page.evaluate(()=>localStorage.getItem('max-note-mvp-v1'));
  const before=await snapshot();
  await tab(page,'office');
  assert.equal(await page.locator('.office-room').count(),4);
  assert.equal(await page.locator('.room-scene').count(),4);
  assert.equal(await page.locator('.office-room[data-project="main"] [data-tone="todo"] .arc-number').textContent(),'1');
  assert.equal(await page.locator('#observer-summary .arc-number').count(),7);
  assert.deepEqual(await page.locator('#observer-summary .arc-number').allTextContents(),Array(7).fill('—'));
  assert.equal(await page.locator('#observer-start').isDisabled(),true);
  await page.setViewportSize({width:320,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1),false,'office 320px overflow');
  await page.setViewportSize({width:390,height:844});
  assert.equal(await snapshot(),before,'office must not write');
  const input=page.locator('#office-input'),preview=page.locator('#office-preview');
  await input.fill('{bad');await preview.click();
  assert.equal(await page.locator('#office-proposals button').count(),0);
  assert.equal(await snapshot(),before);
  const items=[{title:'Existing task',project:'main',priority:1},{title:'Proposed task',project:'atlas',priority:2,next:'Check evidence'}];
  await input.fill(JSON.stringify(items));await preview.click();
  assert.equal(await snapshot(),before,'preview must not write');
  await page.locator('#office-proposals button').first().click();
  assert.match(await page.locator('#office-message').textContent(),/Đã có task/);
  assert.equal(await snapshot(),before);
  await page.locator('#office-proposals button').nth(1).click();
  const data=JSON.parse(await snapshot());
  assert.equal(data.tasks.length,2);
  assert.equal(data.tasks[1].status,'todo');
  assert.deepEqual(data.tasks[0],JSON.parse(before).tasks[0]);
  await page.reload();await tab(page,'office');
  assert.match(await page.locator('#office-rooms').textContent(),/Proposed task/);
  await input.fill(JSON.stringify([{title:'Quota task',project:'atlas',priority:2}]));await preview.click();
  await page.evaluate(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='max-note-mvp-v1')throw Error('Quota');return original.call(this,k,v)}});
  await page.locator('#office-proposals button').first().click();
  assert.equal(JSON.parse(await snapshot()).tasks.length,2);
  assert.match(await page.locator('#notice').textContent(),/hoàn tác/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1),false);
  console.log('PASS office: read-only preview, duplicate rejection, single add, reload, quota rollback');
  await context.close();
}
async function fullSkinScenario(browser) {
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  try {
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await openWithRetry(page);
    await addTask(page,'Skin test task');
    const before=await page.evaluate(()=>localStorage.getItem('max-note-mvp-v1'));
    assert.match(await page.title(),/16-bit Command Center/);
    assert.equal(await page.locator('#today-stats .metric-tile').count(),3);
    assert.equal(await page.locator('#other-tasks [data-task-state="todo"] .task-state').count(),1);
    await page.locator('#appearance-picker summary').click();
    for(const palette of ['moc','bien','nang','tim','dem']){
      await page.locator('[data-theme-choice="'+palette+'"]').click();
      assert.equal(await page.locator('html').getAttribute('data-theme'),palette);
      assert.equal(await page.locator('html').evaluate(e=>getComputedStyle(e).colorScheme),'dark');
    }
    await page.locator('#appearance-density').selectOption('compact');
    await page.locator('#appearance-picker summary').click();
    for(const width of [320,390,1024]){
      await page.setViewportSize({width,height:844});
      for(const name of ['today','inbox','projects','office','review']){
        await tab(page,name);
        assert.equal(await page.locator('#pane-'+name).isVisible(),true);
        assert.equal(await page.locator('#pane-'+name+' .card').first().evaluate(e=>getComputedStyle(e).borderRadius),'4px');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1),false,'16-bit '+name+' overflow at '+width);
      }
    }
    assert.equal(await page.locator('#review-status .metric-tile').count(),6);
    assert.equal(await page.evaluate(()=>localStorage.getItem('max-note-mvp-v1')),before,'theme and tab changes must not mutate tasks');
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dem');
    assert.equal(await page.locator('html').getAttribute('data-density'),'compact');
    assert.deepEqual(errors,[]);
    console.log('PASS full 16-bit skin: five tabs/palettes, compact mode, 320/390/1024px, task storage unchanged');
  }finally{await context.close()}
}
async function liveObserverScenario(browser) {
  const {createServer}=require('./observer-server.cjs');
  const snapshot=()=>({serverTime:Date.now(),meta:{demo:false,sources:[{provider:'claude',ok:true},{provider:'codex',ok:true}]},rooms:[{id:'a',name:'Synthetic Atlas'},{id:'b',name:'Synthetic Learning'}],agents:[{roomId:'a',status:'working',activity:{kind:'edit'},lastEventAt:Date.now()},{roomId:'b',provider:'codex',status:'shell',shells:[{}],lastEventAt:Date.now()}]});
  let demo=false;
  const server=createServer({fetchSnapshot:async()=>{const data=snapshot();data.meta.demo=demo;return data}});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(4748,'127.0.0.1',resolve)});
  const context=await browser.newContext({viewport:{width:390,height:844}});
  try{
    const page=await context.newPage();
    await page.goto('http://127.0.0.1:4748/');
    await tab(page,'office');
    const before=await page.evaluate(()=>localStorage.getItem('max-note-mvp-v1'));
    await page.locator('#observer-start').click();
    await page.locator('#observer-agents').getByText('Synthetic Atlas').waitFor();
    assert.equal(await page.locator('#observer-summary [data-tone="working"] .arc-number').textContent(),'1');
    assert.equal(await page.locator('#observer-summary [data-tone="shell"] .arc-number').textContent(),'1');
    assert.equal(await page.locator('.arc-sprite[data-provider="claude"]').count(),1);
    assert.equal(await page.locator('.arc-sprite[data-provider="codex"]').count(),1);
    const tone=await page.locator('.arc-agent[data-tone="working"]').evaluate(e=>getComputedStyle(e).borderLeftColor);
    assert.equal(tone,'rgb(101, 237, 165)','working accent must be green');
    await page.locator('#observer-filter').selectOption('shell');
    assert.equal(await page.locator('#observer-agents').getByText('Synthetic Atlas').count(),0);
    await page.locator('#observer-agents').getByText('Synthetic Learning').waitFor();
    demo=true;
    await page.locator('#observer-status').getByText(/Mất kết nối/).waitFor({timeout:15000});
    assert.equal(await page.locator('#observer-agents').getByText('Synthetic Learning').count(),0);
    assert.deepEqual(await page.locator('#observer-summary .arc-number').allTextContents(),Array(7).fill('—'));
    await page.locator('#observer-stop').click();
    assert.match(await page.locator('#observer-status').textContent(),/Đã ngắt/);
    assert.equal(await page.evaluate(()=>localStorage.getItem('max-note-mvp-v1')),before);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1),false);
    console.log('PASS live observer: fixture, filter, demo disconnect, no task mutation');
  }finally{await context.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
}
(async () => {
  const browser = await chromium.launch({ headless: true });
  try { await scenario(browser, 390); await scenario(browser, 320); await focusLimitScenario(browser); await failedWriteScenario(browser); await officeScenario(browser); await fullSkinScenario(browser); await liveObserverScenario(browser); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
