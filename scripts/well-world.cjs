// Browser test for the original ambient world; all task data here is synthetic.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}: {});
 try{
  for(const width of [320,390,1280]){
   const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce',timezoneId:'Asia/Ho_Chi_Minh'});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:4173/?theme=well');
   await page.locator('#well-world').waitFor();
   await page.waitForFunction(()=>document.getElementById('well-canvas').dataset.art==='ready');
   assert.equal(await page.locator('html').getAttribute('data-theme'),'well');
   assert.equal(await page.locator('#well-sound').getAttribute('aria-pressed'),'false');
   const frame=()=>page.locator('#well-canvas').evaluate(c=>c.toDataURL());
   const frames=new Set();frames.add(await frame());
   for(const name of ['cave','portal','bell']){
    await page.locator('[data-well-scene="'+name+'"]').click();
    assert.equal(await page.locator('[data-well-scene="'+name+'"]').getAttribute('aria-pressed'),'true');
    await page.waitForFunction(n=>{const c=document.getElementById('well-canvas');return c.dataset.art==='ready'&&c.dataset.scene===n},name);
    frames.add(await frame());
   }
   assert.equal(frames.size,4,'all four scenes must render different art');
   assert.equal(await page.locator('#well-reminder').isVisible(),true);
   assert.match(await page.locator('#well-next').textContent(),/Chưa có việc ưu tiên/);
   await page.locator('[data-tab=inbox]').click();
   await page.locator('#title').fill('Kiểm tra chuông');
   await page.locator('#task-form button[type=submit]').click();
   await page.waitForFunction(()=>document.getElementById('well-next').textContent.includes('Kiểm tra chuông'));
   await page.locator('#well-today').click();
   assert.equal(await page.locator('[data-tab=today]').getAttribute('aria-current'),'page');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
   await page.locator('[data-well-scene=well]').click();
   await page.locator('#desk-settings').click();
   const phaseFrames=new Set();
   for(const phase of ['morning','day','evening','night']){
    await page.locator('#season-light').selectOption(phase);
    await page.locator('#well-canvas').scrollIntoViewIfNeeded();
    await page.waitForFunction(p=>document.documentElement.dataset.seasonLight===p && document.getElementById('well-canvas').dataset.phase===p,phase);
    phaseFrames.add(await frame());
   }
   assert.equal(phaseFrames.size,4,'all day phases render distinct scenes');
   const frozen=await frame();await page.waitForTimeout(250);assert.equal(await frame(),frozen);
   // Explicit audio gesture only, then stop on scene switch.
   await page.locator('#well-sound').click();
   await page.waitForFunction(()=>document.getElementById('well-sound').getAttribute('aria-pressed')==='true');
   await page.locator('[data-well-scene=cave]').click();assert.equal(await page.locator('#well-sound').getAttribute('aria-pressed'),'false');
   await page.locator('#well-sound').click();await page.waitForFunction(()=>document.getElementById('well-sound').getAttribute('aria-pressed')==='true');
   await page.locator('[data-theme-choice=moc]').click();assert.equal(await page.locator('#well-sound').getAttribute('aria-pressed'),'false');assert.equal(await page.locator('#well-world').isVisible(),false);
   await page.locator('[data-theme-choice=well]').click();await page.reload();
   assert.equal(await page.locator('html').getAttribute('data-theme'),'well');
   assert.equal(await page.locator('html').getAttribute('data-season-light'),'night');
   assert.equal(await page.locator('#well-sound').getAttribute('aria-pressed'),'false');
   await page.waitForFunction(()=>document.getElementById('well-canvas').dataset.art==='ready');
   if(width===390){
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.locator('#desk-settings').click();await page.locator('#desk-motion-choice').selectOption('full');
    await page.locator('#well-canvas').scrollIntoViewIfNeeded();
    const initial=await frame();await page.waitForFunction(old=>document.getElementById('well-canvas').toDataURL()!==old,initial);
   }
   assert.deepEqual(errors,[]);
   await context.close();console.log('PASS ambient world '+width+'px: four scenes, four phases, sound lifecycle, reduced motion, theme persistence, no overflow');
  }
  const slow=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),page=await slow.newPage();
  let release;const gate=new Promise(r=>{release=r});
  await page.route('**/sky-mask.png?*',async route=>{await gate;await route.continue()});
  await page.goto('http://127.0.0.1:4173/?theme=well',{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#well-canvas').getAttribute('data-art'),'loading');
  assert.equal(await page.locator('#well-canvas').isVisible(),false);
  assert.equal(await page.locator('#well-loading').isVisible(),true);
  release();await page.waitForFunction(()=>document.getElementById('well-canvas').dataset.art==='ready');
  assert.equal(await page.locator('#well-loading').isVisible(),false);
  // One failed scene cannot block access to any other scene.
  await page.route('**/cave.webp?*',route=>route.abort());
  await page.locator('[data-well-scene=cave]').click();await page.waitForFunction(()=>document.getElementById('well-canvas').dataset.art==='failed');
  assert.equal(await page.locator('#well-canvas').isVisible(),false);assert.equal(await page.locator('#well-retry').isVisible(),true);
  await page.unroute('**/cave.webp?*');await page.locator('#well-retry').click();await page.waitForFunction(()=>document.getElementById('well-canvas').dataset.art==='ready');
  await page.locator('[data-well-scene=portal]').click();await page.waitForFunction(()=>document.getElementById('well-canvas').dataset.scene==='portal'&&document.getElementById('well-canvas').dataset.art==='ready');
  await slow.close();console.log('PASS slow/failing artwork: no procedural flash, independent scene loading, retry');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
