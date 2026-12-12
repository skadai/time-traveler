import { readFileSync, readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import chapters from './chapters.json' with {type:'json'}
import site from './cloudflare.config.ts'

const origin = 'https://' + site.worker.domains[0]
const boot = readFileSync('src/boot.js','utf8')
const loading = readFileSync('src/arrival.html','utf8')
const pad = i => String(i).padStart(2,'0')
const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const pages = ['/', ...chapters.map(c => '/' + c.id + '/')]
const nav = chapters.map(({id, title, year, place, finale}, i) => `
  <a href="/${id}/" data-index="${i}" ${i===0?'aria-current="true"':''}>
    <span class="print"><img src="/stills/${id}-0.webp" alt="" width="160" height="96"></span>
    <span class="entry"><small>${finale?'<span class="finale">终章 · </span>':''}${year}<span class="town"> · ${escape(place[0])}</span></small><strong>${escape(title[0])}</strong></span>
    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 17 16 4M5 4h11v11"/></svg>
  </a>`).join('')
const homeDescription = '《时间旅人》历史冒险游戏。' + chapters.map(c =>
  c.year + ' 年' + c.place[0] + '《' + c.title[0] + '》').join('、') + '。选择一章，走进历史的另一种可能。'
const gallery = {
  name: 'chapter-gallery',
  transformIndexHtml: {
    order: 'pre',
    handler(html,ctx) {
      const route = ctx.path.replace(/index\.html$/, '')
      if (!pages.includes(route)) return html
      const c = chapters.find(entry => route === '/' + entry.id + '/')
      const description = c ? c.year + ' 年，' + c.place[0] + '。' + c.story[0] : homeDescription
      const metadata = `<link rel="canonical" href="${origin}${route}">
<meta name="description" content="${escape(description)}">`
      return html.replace('</head>', () => metadata + (c ? '\n<script>' + boot + '</script>' : '') + '\n</head>')
        .replace('<!--chapters-->', () => nav)
        .replace('<!--count-->',pad(chapters.length))
        .replace('<!--arrival-->', () => loading.replace('CHAPTER_STILL',!c || c.id==='ski'?'polar':c.id+'-0'))
    }
  },
  generateBundle() {
    const entries = pages.map(path=>'<url><loc>'+origin+path+'</loc></url>').join('\n')
    this.emitFile({type:'asset',fileName:'sitemap.xml',source:
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+entries+'\n</urlset>\n'})
  }
}
export default defineConfig({
  appType:'mpa',
  define:{'import.meta.env.VITE_PREVIEWS':JSON.stringify(readdirSync('public/frames').join(','))},
  plugins:[gallery],
  build:{target:['safari15','chrome89','firefox89','edge89'],assetsInlineLimit:0,rollupOptions:{input:['index.html',...chapters.map(c=>c.id+'/index.html')]}}
})
