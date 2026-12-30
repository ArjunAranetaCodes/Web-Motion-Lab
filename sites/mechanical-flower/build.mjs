import {build} from 'vite'
import fs from 'node:fs'
const [bundle]=await build({configFile:false,build:{write:false,lib:{entry:'flower.js',formats:['iife'],name:'Flower'}}})
fs.writeFileSync('dist/index.html',fs.readFileSync('shell.html','utf8').replace('/*bundle*/',()=>bundle.output[0].code.replaceAll('</script','<\\/script')))
