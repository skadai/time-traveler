import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs'
import {extname} from 'node:path'
const types={'.gz':'application/gzip','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.svg':'image/svg+xml'}
const data=path=>'data:'+types[extname(path)]+';base64,'+readFileSync('public/'+path).toString('base64')
export function embed(html){
 const files={}
 for(const file of readdirSync('public/lampkeeper',{recursive:true}).sort()){
  if(types[extname(file)]) files[file.replaceAll('\\','/')]=data('lampkeeper/'+file)
 }
 return html.replace('</head>',()=>'<script>window.lampFiles='+JSON.stringify(files)+'</script></head>')
}
export function single(html){
 mkdirSync('standalone',{recursive:true})
 const local=html.replace('<html data-quick ','<html data-standalone ')
  .replace(/<link rel="canonical"[^>]*>/g,'')
  .replace(/\/(stills\/lampkeeper-0\.webp|mark\.svg)/g,(_,path)=>data(path))
  .replace('正在启动轻量版 · Quick start','正在载入守灯人 · The Lamp Keeper')
  .replace('<a href="/">‹ 返回目录 · Chapters</a>','')
  .replace('href="/#lampkeeper"','hidden href="#"')
  .replace('</head>','<style>#front .tools{justify-content:flex-end}</style></head>')
 writeFileSync('standalone/Time-Traveler-IV.html',local)
}
