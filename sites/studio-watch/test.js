import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
for(const mobile of [false,true]){
const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:700},hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'})
const errors=[]
p.on('pageerror',e=>{console.log(e);errors.push(e)})
p.setDefaultTimeout(15000)
await p.goto('http://127.0.0.1:5182')
const click=s=>mobile?p.tap(s):p.click(s)
const shot=async id=>{await p.waitForSelector('#'+id+'.show');await p.waitForTimeout(550);await p.screenshot({path:id+mobile+'.jpg'})}
await shot('hero')
await click('#wind');await click('#next');assert.equal(await p.innerText('#name'),'Obsidian')
await click('#scroll');await shot('craft');await click('#inside');await shot('movement')
await p.evaluate(()=>window.scrollTo(0,innerHeight*1.35));await p.waitForSelector('#craft.show');await click('#inside');await p.waitForSelector('#movement.show');await click('#finish');await shot('options');await click('[aria-label="Champagne"]');await click('#add')
await click('[aria-label="Increase"]');assert.match(await p.innerText('#total'),/4,960/)
await click('[aria-label="Decrease"]');await click('#back');await click('#home');await p.waitForSelector('#hero.show')
assert.deepEqual(errors,[]);console.log('passed',mobile?'mobile':'desktop')
await p.close()
}
}finally{await browser.close()}



