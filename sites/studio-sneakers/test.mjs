import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1200,height:760},reducedMotion:'reduce',hasTouch:true})
p.on('pageerror',e=>console.error(e))
await p.goto('http://127.0.0.1:5183')
await p.waitForTimeout(1700)
const snap=async name=>{await p.waitForTimeout(500);await p.screenshot({path:name+'.jpg',quality:88})}
await snap('desktop')
await p.click('[title="Acid Green"]')
await p.click('#add')
await p.getByRole('button',{name:'9',exact:true}).click()
await p.click('#add')
await p.click('[aria-label="Increase quantity"]')
assert.equal(await p.textContent('#total'),'$360')
await p.click('[aria-label="Decrease quantity"]')
assert.equal(await p.textContent('#count'),'1')
await p.click('#back')
await p.evaluate(()=>scrollTo(0,3*innerHeight))
await snap('layers')
await p.setViewportSize({width:390,height:844})
await p.tap('#home')
await p.tap('[title="Solar Orange"]')
await snap('mobile')
await p.reload()
await p.waitForSelector('#colors button')
assert.equal(await p.textContent('#count'),'1')
await p.emulateMedia({reducedMotion:'no-preference'})
for(const n of [1,2,4,5,0]){
 await p.evaluate(i=>scrollTo(0,innerHeight*i),n)
 await p.waitForFunction(i=>document.querySelector('#rail span').textContent.startsWith('0'+(i+1)),n)
}
console.log('passed')
}finally{await browser.close()}


