'use strict';
const assert=require('node:assert/strict');
const { chromium }=require('playwright');
const base='http://127.0.0.1:4173/';
const key='max-note-mvp-v1';
const titles=page=>page.evaluate(k=>(JSON.parse(localStorage.getItem(k))?.tasks||[]).map(t=>t.title).sort(),key);
async function fill(page,title) {
  await page.locator('[data-tab="inbox"]').click();
  await page.locator('#title').fill(title);
}
const submit=page=>page.locator('#task-form button[type="submit"]').click();
const notice=(page,re)=>page.locator('#notice').filter({hasText:re}).waitFor({state:'visible',timeout:7000});

async function staleWrite(browser,route,disableLocks=false) {
  const context=await browser.newContext({viewport:{width:390,height:844}});
  if(disableLocks) await context.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
  try{
    const a=await context.newPage(),b=await context.newPage();
    await Promise.all([a.goto(base),b.goto(base+route)]);
    await fill(b,'B draft');
    await fill(a,'A saved'); await submit(a);
    await notice(a,/Đã lưu task/);
    await submit(b);
    assert.deepEqual(await titles(a),['A saved'],'a stale tab must never overwrite A');
    await notice(b,/Dữ liệu đã thay đổi ở tab khác/);
    assert.equal(await b.locator('#title').inputValue(),'B draft');
    await b.reload();
    await fill(b,'B draft'); await submit(b); await notice(b,/Đã lưu task/);
    assert.deepEqual(await titles(b),['A saved','B draft']);
  } finally {await context.close();}
}
async function staleEdit(browser) {
  const context=await browser.newContext();
  try {
    const a=await context.newPage(),b=await context.newPage();
    await a.goto(base); await fill(a,'Original title'); await submit(a); await notice(a,/Đã lưu task/);
    await b.goto(base+'office.html');
    const card=b.locator('#other-tasks .task').filter({hasText:'Original title'});
    await card.getByRole('button',{name:'Sửa task'}).click();
    const draft=card.locator('.edit-pane input').first();
    await draft.fill('Draft title');
    await fill(a,'Other workspace change'); await submit(a); await notice(a,/Đã lưu task/);
    await card.getByRole('button',{name:'Lưu thay đổi'}).click();
    await notice(b,/Dữ liệu đã thay đổi ở tab khác/);
    assert.equal(await draft.inputValue(),'Draft title');
    assert.deepEqual(await titles(a),['Original title','Other workspace change']);
  } finally {await context.close();}
}
async function simultaneous(browser) {
  const context=await browser.newContext();
  try {
    const a=await context.newPage(), b=await context.newPage();
    await Promise.all([a.goto(base),b.goto(base+'office.html')]);
    assert.equal(await a.evaluate(()=>!!navigator.locks?.request),true,'requires Web Locks coverage');
    await Promise.all([fill(a,'A concurrent'),fill(b,'B concurrent')]);
    await Promise.all([submit(a),submit(b)]);
    const outcome=/Đã lưu task|Dữ liệu đã thay đổi ở tab khác/;
    await Promise.all([notice(a,outcome),notice(b,outcome)]);
    const messages=await Promise.all([a.locator('#notice').textContent(),b.locator('#notice').textContent()]);
    const saved=messages.map(m=>m.includes('Đã lưu task'));
    assert.equal(saved.filter(Boolean).length,1,'only one same-base write succeeds');
    assert.deepEqual(await titles(a),[saved[0]?'A concurrent':'B concurrent']);
  } finally {await context.close();}
}
async function staleImport(browser) {
  const context=await browser.newContext();
  try {
    const a=await context.newPage(),b=await context.newPage();
    b.on('dialog', dialog=>dialog.accept());
    await Promise.all([a.goto(base),b.goto(base+'clarity.html')]);
    await fill(a,'Keep this task'); await submit(a); await notice(a,/Đã lưu task/);
    await b.locator('[data-tab="review"]').click();
    await b.locator('#import-file').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,tasks:[],reflections:{},focusDate:''}))});
    await notice(b,/Dữ liệu đã thay đổi ở tab khác/);
    assert.deepEqual(await titles(a),['Keep this task']);
  } finally {await context.close();}
}
(async()=>{
  const browser=await chromium.launch({headless:true});
  try {
    await staleWrite(browser,'office.html');
    await staleWrite(browser,'clarity.html');
    await staleWrite(browser,'clarity.html',true);
    await staleEdit(browser);
    await simultaneous(browser);
    await staleImport(browser);
    console.log('PASS two-tab storage: Cozy/Office/Clarity, Web Locks, fallback and stale import');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
