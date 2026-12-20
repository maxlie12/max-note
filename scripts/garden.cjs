const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const World = require('../world-model');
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
    await page.click('#travel');
    await page.selectOption('#sun','day');
    await page.selectOption('#weather','rain');
    await page.locator('#destinations button').first().click();
    await page.waitForSelector('#garden-life[data-pose="shelter"][data-cat="dry"][data-dog="dry"]',{timeout:8000});
    if(process.env.SNAP)await page.screenshot({path:'/tmp/rain.png'});
    await page.click('#start');
    await pose('work');
    await page.click('#reset');
    await page.click('#travel');
    await page.selectOption('#weather','clear');
    await page.locator('#destinations button').first().click();
    for(const [i,place,action] of [[1,'library','read'],[2,'atlas','build'],[3,'tea','tea'],[4,'office','work'],[0,'garden','water']]){
      await page.click('#travel');
      await page.selectOption('#sun',i===2?'night':'day');
      await page.selectOption('#weather',i===3?'rain':'clear');
      await page.locator('#destinations button').nth(i).click();
      assert.equal(await page.getAttribute('html','data-place'),place);
      const from=await page.locator('#garden-life').evaluate(e=>[Number(e.dataset.actorX),Number(e.dataset.actorY)]);
      await page.click('#water');
      await pose(action);
      const arrived=await page.locator('#garden-life').evaluate(e=>[Number(e.dataset.actorX),Number(e.dataset.actorY)]);
      const target=World.point(World.scenes[place].craft);
      assert.ok(Math.abs(arrived[0]-target.x)<1 && Math.abs(arrived[1]-target.y)<1);
      assert.ok(Math.hypot(from[0]-arrived[0],from[1]-arrived[1])>10);
      await page.setViewportSize({width:390,height:844});
      const resized=await page.locator('#garden-life').evaluate(e=>[Number(e.dataset.actorX),Number(e.dataset.actorY)]);
      assert.deepEqual(resized,arrived);
      await page.setViewportSize({width:1280,height:720});
      if(process.env.SNAP) await page.screenshot({path:'/tmp/location'+i+'.png'});
    }
    // Care is recorded after the pet arrives.
    await page.click('#open-journal');
    await page.locator('#cat-profile').getByRole('button',{name:'Vuốt ve'}).click();
    await page.waitForFunction(()=>document.querySelector('#garden-life').dataset.cat==='pet');
    await page.reload();
    await page.click('#open-journal');
    assert.match(await page.innerText('#cat-bond'),/2 ♥/);
    assert.match(await page.innerText('#dog-bond'),/0 ♥/);
    assert.match(await page.innerText('#memories'),/Vuốt ve/);
    await page.click('#journal .close');
    for(const mode of ['feed','play']){
      await page.click('#travel');
      await page.click('#'+mode);
      await page.waitForFunction(m=>document.querySelector('#garden-life').dataset.pet===m,mode,{timeout:8000});
    }
    await page.click('#travel');
    await page.selectOption('#sun','night');
    await page.locator('#destinations button').nth(1).click();
    await pose('sleep');
    await page.waitForFunction(()=>document.querySelector('#garden-life').dataset.pet==='sleep');
    await page.click('#travel');
    await page.selectOption('#sun','day');
    await page.locator('#destinations button').nth(0).click();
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
        await page.click('#camera');
        assert.equal(await page.getAttribute('#camera','aria-pressed'),'true');
        await page.click('#camera');
        assert.equal(await page.getAttribute('#camera','aria-pressed'),'false');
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
    await page.selectOption('#session-task',{index:1});
    const selected=await page.inputValue('#session-task');
    await page.click('#focus');
    await page.click('#start');
    await page.reload();
    assert.equal(await page.inputValue('#session-task'),selected);
    assert.equal(await page.textContent('#start'),'Tạm dừng');
    await page.click('#start');
    const paused=await page.textContent('#digits');
    await page.reload();
    assert.equal(await page.textContent('#digits'),paused);
    assert.equal(await page.textContent('#start'),'Tiếp tục');
    const bond=await page.evaluate(()=>ValleyFriends.data.cat.bond);
    const before=await page.evaluate(()=>ValleyFriends.data.focus);
    const simulate=async age=>{
      await page.evaluate(age=>{
        const key='max-note-garden-session-v1';
        const s=JSON.parse(localStorage.getItem(key));
        if(!age)s.end=Date.now()-100;
        else s.restUntil=Date.now()+300000-age*1000;
        localStorage.setItem(key,JSON.stringify(s));
      },age);
      await page.reload();
    };
    await simulate(0);
    await pose('tea');
    await simulate(17);
    await page.waitForFunction(()=>document.querySelector('#garden-life').dataset.pose==='stroke',null,{timeout:9000});
    await simulate(43);
    await page.waitForFunction(()=>document.querySelector('#garden-life').dataset.pose==='fetch',null,{timeout:9000});
    assert.equal(await page.evaluate(()=>ValleyFriends.data.focus),before+1);
    assert.equal(await page.evaluate(()=>ValleyFriends.data.cat.bond),bond);
    await page.click('#reset');
    await page.click('#list input');
    assert.equal(await page.inputValue('#session-task'),'');
    await page.evaluate(()=>localStorage.setItem('max-note-mvp-v1','{'));
    await page.fill('#title','test');
    await page.press('#title','Enter');
    assert.equal(await page.evaluate(()=>localStorage.getItem('max-note-mvp-v1')),'{');
    assert.deepEqual(errors,[]);
    console.log('Garden checks passed');
  } finally { await browser.close(); }
})();
