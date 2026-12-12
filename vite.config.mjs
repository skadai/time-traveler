import {readFileSync} from 'node:fs'
import { defineConfig } from 'vite'
import chapters from './chapters.json' with {type:'json'}
const loading=readFileSync('src/arrival.html','utf8')
const nav = chapters.map(({id,title,year},i)=>
  `<a href="/${id}/" data-index="${i}" ${i===0?'aria-current="true"':''}><img src="/stills/${id}-0.webp" alt=""><span><small>${year}</small><strong>${title[0]}</strong></span></a>`
).join('')
export default defineConfig({
  appType:'mpa',
  plugins:[{name:'chapter-links',transformIndexHtml:html=>html.replace('<!--chapters-->',nav).replace('<!--arrival-->',loading)}],
  build:{target:'esnext',rollupOptions:{input:['index.html',...chapters.map(c=>c.id+'/index.html')]}}
})
