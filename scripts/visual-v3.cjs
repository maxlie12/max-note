const assert=require('node:assert/strict'),fs=require('node:fs');const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch();
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'no-preference'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/?theme=cozy');
  await page.locator('#desk-settings').click();await page.locator('#desk-motion-choice').selectOption('full');await page.locator('#season-light').selectOption('day');await page.locator('.scene-art').scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('.scene-art').dataset.lifeReady==='true');
  const before=await page.locator('.scene-art').evaluate(e=>({a:e.dataset.actorX,c:e.dataset.catX}));
  await page.waitForFunction(old=>{const s=document.querySelector('.scene-art').dataset;return s.actorX!==old.a&&s.catX!==old.c&&s.actorState==='walk'&&s.catState==='walk'},before);
  const after=await page.locator('.scene-art').evaluate(e=>({a:e.dataset.actorX,c:e.dataset.catX}));assert.notDeepEqual(before,after);
  fs.mkdirSync('visual-checks',{recursive:true});await page.locator('.desk-scene').screenshot({path:'visual-checks/studio-moving-390.png'});
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(150);
  const paused=await page.locator('.scene-art').evaluate(e=>[e.dataset.actorX,e.dataset.catX]);
  await page.waitForTimeout(350);assert.deepEqual(await page.locator('.scene-art').evaluate(e=>[e.dataset.actorX,e.dataset.catX]),paused);
  for(const pane of ['inbox','focus','projects','hub','review']){
    await page.locator('[data-tab="'+pane+'"]').click();await page.locator('#pane-'+pane+' .max-panel-hero').waitFor();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  }
  for(const [url,surface,sel] of [['office.html','command','.screen-banner'],['clarity.html','clarity','.max-panel-hero'],['garden.html','garden','#garden-life']]){
    await page.goto('http://127.0.0.1:4173/'+url);await page.locator(sel).first().waitFor();assert.equal(await page.locator('body').getAttribute('data-max-surface'),surface);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
    if(surface==='garden')await page.locator('#garden-life canvas').waitFor();
  }
  await page.goto('http://127.0.0.1:4173/visuals/index.html');assert.equal(await page.locator('.max-gallery article').count(),7);assert.deepEqual(errors,[]);
  await context.close();
  // Slow switch: a previous well poster must never show below the cave caption.
  const c=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),p=await c.newPage();
  await p.goto('http://127.0.0.1:4173/?theme=well');await p.waitForFunction(()=>document.getElementById('well-canvas').dataset.art==='ready');
  let release;const gate=new Promise(r=>{release=r});await p.route('**/cave.webp?*',async route=>{await gate;await route.continue()});
  await p.locator('[data-well-scene=cave]').click();assert.equal(await p.locator('#well-poster').isVisible(),false);assert.equal(await p.locator('#well-canvas').isVisible(),false);assert.equal(await p.locator('#well-loading').isVisible(),true);
  release();await p.waitForFunction(()=>document.getElementById('well-canvas').dataset.art==='ready'&&document.getElementById('well-canvas').dataset.scene==='cave');
  await c.close();console.log('PASS visual v3: independent walking, reduced motion, all pages, slow switch never shows old art');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
