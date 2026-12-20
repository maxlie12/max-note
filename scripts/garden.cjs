const {chromium} = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:4173/');
    await page.waitForSelector('.scene-art canvas');
    assert.ok(await page.locator('.scene-art canvas').evaluate(c=>c.width>0));
    await page.click('a[href="garden.html"]');
    const pose = value => page.waitForFunction(v=>document.getElementById('garden-life').dataset.pose===v,value);
    for(const [i,place,action] of [[1,'library','read'],[2,'atlas','build'],[3,'tea','tea'],[4,'office','work'],[0,'garden','water']]){
      await page.click('#travel');
      await page.selectOption('#sun',i===2?'night':'day');
      await page.selectOption('#weather',i===3?'rain':'clear');
      await page.locator('#destinations button').nth(i).click();
      assert.equal(await page.getAttribute('html','data-place'),place);
      await page.click('#water');
      await pose(action);
      if(process.env.SNAP) await page.screenshot({path:'/tmp/location'+i+'.png'});
    }
    for(const mode of ['feed','play']){
      await page.click('#travel');
      await page.click('#'+mode);
      await page.waitForFunction(m=>document.querySelector('#garden-life').dataset.pet===m,mode);
    }
    await page.click('#music');
    await page.click('#ambient');
    await page.waitForFunction(()=>channels[2].gain?.gain.value>0);
    await page.click('#mute');
    await page.click('#mix .close');
    await page.click('#water');
    await pose('water');
    await page.click('#start');
    await pose('work');
    await page.click('#reset');
    await page.click('#life-toggle');
    assert.equal(await page.isDisabled('#water'),true);
    await page.click('#life-toggle');
    for(const title of ['Lên kế hoạch tuần','Học tiếng Nhật','Đi bộ buổi chiều']) {
      await page.fill('#title',title);
      await page.press('#title','Enter');
    }
    await page.click('#list input');
    await pose('cheer');
    await page.fill('#note','Một ngày ở miền núi.');
    await page.click('#save');
    await page.reload();
    assert.equal(await page.inputValue('#note'),'Một ngày ở miền núi.');
    assert.equal(await page.textContent('#count'),'1/3');
    for(const width of [1366,390,320,844]) {
      await page.setViewportSize({width,height:width===844?390:800});
      if(width===390) {
        await page.click('#write');
        await page.click('#back');
      }
      await page.click('#music');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      await page.press('#channels input','ArrowRight');
      await page.waitForFunction(()=>channels[0].gain?.gain.value>0);
      if(process.env.SNAP) await page.screenshot({path:'/tmp/g'+width+'.png'});
      await page.click('#mute');
      await page.click('#mix .close');
      if(process.env.SNAP) await page.screenshot({path:'/tmp/p'+width+'.png'});
    }
    await page.click('#rest');
    await page.click('#start');
    await page.waitForFunction(()=>document.querySelector('#digits').textContent==='04:59');
    await page.click('#start');
    await page.click('#reset');
    assert.equal(await page.textContent('#digits'),'05:00');
    await page.click('#list :checked');
    assert.equal(await page.textContent('#count'),'0/3');
    await page.evaluate(()=>localStorage.setItem('max-note-mvp-v1','{'));
    await page.fill('#title','test');
    await page.press('#title','Enter');
    assert.equal(await page.evaluate(()=>localStorage.getItem('max-note-mvp-v1')),'{');
    assert.deepEqual(errors,[]);
    console.log('Garden checks passed');
  } finally { await browser.close(); }
})();
