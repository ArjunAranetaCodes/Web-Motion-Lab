import fs from 'node:fs'
import {rolldown} from 'rolldown'
const pack=await rolldown({input:'scene.js'})
const {output}=await pack.generate({format:'iife',minify:true})
fs.writeFileSync('dist/index.html',fs.readFileSync('shell.html','utf8').replace('<!--scene-->',()=>'<script>'+output[0].code.replaceAll('</script','<\\/script')+'</script>'))
