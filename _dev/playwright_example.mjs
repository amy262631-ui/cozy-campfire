import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport:{width:390,height:844}, isMobile:true, hasTouch:true, deviceScaleFactor:2 });
await p.goto('http://localhost:5199/_test/mountpick.html'); await p.waitForTimeout(1500);
await p.screenshot({ path: '/tmp/shots/mountpick.png' }); await b.close();
