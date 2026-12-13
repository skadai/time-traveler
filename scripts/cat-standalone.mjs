// Package the chapter for file:// playtests. All game data stays inside one HTML file.
import { build } from 'esbuild'
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
const target = process.argv[2] || 'standalone/rooftops.html'
const read = (f) => readFileSync(f, 'utf8')
const data = (f, mime) => 'data:' + mime + ';base64,' + readFileSync(f).toString('base64')
const plates = [0, 1, 2].map((i) => data('public/rouget/' + i + '.webp', 'image/webp'))
const { outputFiles } = await build({
  entryPoints: ['src/cat/main.ts'],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  define: {
    'import.meta.env.DEV': 'false',
    'import.meta.env.VITE_PLAYTEST_IMAGES': 'undefined',
    'import.meta.env.VITE_CAT_OFFLINE': '"true"',
    'import.meta.env.VITE_CAT_PLATES': JSON.stringify(JSON.stringify(plates)),
  },
  outdir: 'standalone',
  loader: { '.gz': 'dataurl', '.mp3': 'dataurl' },
})
const css = outputFiles.find((f) => f.path.endsWith('.css')).text
const js = outputFiles.find((f) => f.path.endsWith('.js')).text.replaceAll('</script', '<\\/script')
const arrival = read('src/arrival.html').replace(
  '/stills/CHAPTER_STILL.webp',
  data('public/stills/cat-0.webp', 'image/webp'),
)
const html = read('cat/index.html')
  .replace('<!--arrival-->', () => arrival)
  .replaceAll('/mark.svg', data('public/mark.svg', 'image/svg+xml'))
  .replace('</head>', () => '<style>' + css + '</style><script>' + read('src/boot.js') + '</script></head>')
  .replace('<script type="module" src="/src/cat/main.ts"></script>', () => `<script type="module">${js}</script>`)
  .replace('<a href="/">‹ 返回目录 · Chapters</a>', '')
if (!html.includes(readFileSync('src/cat/marseillaise.mp3').toString('base64'))) {
  throw new Error('The offline edition is missing its soundtrack')
}
for (const name of readdirSync('src/cat/fr').filter((f) => f.endsWith('.mp3'))) {
  if (!html.includes(readFileSync('src/cat/fr/' + name).toString('base64')))
    throw new Error('Missing French voice ' + name)
}
mkdirSync(dirname(target), { recursive: true })
writeFileSync(target, html)
console.log('Standalone chapter', target, Buffer.byteLength(html), 'bytes')
