import {embed, single} from './lampkeeper/embed.mjs'
// A separate, same-origin rescue page for each chapter. Keep the normal
// cacheable graph. Use its exact chunks for a second entry with no blocking
// resource requests, even if the mobile browser has cached a broken module.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import chapters from '../chapters.json' with { type: 'json' }

const read = path => readFileSync('dist' + path, 'utf8')
const entry = /<script type="module"[^>]* src="(\/assets\/[^"]+\.js)"><\/script>/
for (const { id } of chapters) {
  // CSS requests can block first paint (including Retry) indefinitely.
  const htmlPath = '/' + id + '/index.html'
  const page = read(htmlPath)
    .replace('<html ', '<html data-rescue-route ')
    .replace(/<link rel="stylesheet"[^>]* href="(\/assets\/[^"]+)">/g,
      (_, path) => '<style>' + read(path) + '</style>')
  writeFileSync('dist' + htmlPath, page)
  const [, script] = page.match(entry)
  const { outputFiles } = await build({
    entryPoints: ['dist' + script], bundle: true, write: false, format: 'esm',
    target: 'es2020', supported: { 'top-level-await': true }, minify: true,
  })
  // Ski's 531 KiB optional tent loads asynchronously and already has a
  // procedural alternative. Embed only meshes required to reach the title.
  const code = outputFiles[0].text.replace(/\/assets\/[\w.-]+\.gz/g, file =>
    id === 'ski' ? file : 'data:application/gzip;base64,' + readFileSync('dist' + file).toString('base64'))
  // Wrapping the linked module also supports browsers without top-level await.
  let html = page
    .replace('<html data-rescue-route ', '<html data-quick ')
    .replace('</head>', '<meta name="robots" content="noindex">\n</head>')
    .replace(entry, '')
    .replace(/<link rel="modulepreload"[^>]*>/g, '')
    .replace('正在载入章节 · Loading chapter', '正在启动轻量版 · Quick start')
    .replace('</body>', () => '<script type="module">(async()=>{\n' + code + '\n})()</script></body>')
  if(id==='lampkeeper'){
    html=embed(html)
    single(html)
  }
  const dir = 'dist/' + id + '/quick'
  mkdirSync(dir, { recursive: true })
  writeFileSync(dir + '/index.html', html)
  console.log(dir, Math.ceil(gzipSync(html).length / 1024), 'KiB gzip')
}
