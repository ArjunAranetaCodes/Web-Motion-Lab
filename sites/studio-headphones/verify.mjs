import {chromium} from 'playwright'
import assert from 'node:assert'
import {createServer} from 'vite'; const server=await createServer({server:{host:'127.0.0.1',port:5181,strictPort:true}}); try{await server.listen()}catch(e){if(!e.message.includes("already in use"))throw e} const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
let p=await b.newPage({viewport:{width:960,height:640},reducedMotion:'reduce'})
p.on('pageerror',console.error)
await p.goto('http://127.0.0.1:5181');await p.waitForSelector('[aria-pressed=true]')
let shot=async name=>{await p.waitForTimeout(350);await p.screenshot({path:name+'.jpg'})}
await shot('hero')
await p.click('[aria-label=Cream]');await p.click('#add');await p.click('[aria-label="Increase quantity"]');assert.match(await p.innerText('#total'),/698/);await p.click('[aria-label="Decrease quantity"]');await p.click('#back')
for(let i=1;i<=5;i++){await p.click('#next');await shot('step'+i);if(i===4){await p.click('#anc');assert.equal(await p.innerText('#anc b'),'On')}}
await p.setViewportSize({width:390,height:844});await p.click('#home');await shot('phone');console.log('passed')
}finally{await b.close();await server.close()}



