// Exercise the recovery script itself, including failure before any module runs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
const boot = readFileSync('src/boot.js', 'utf8')

function browser({ quick = false, protocol = 'https:' } = {}) {
  const events = {}
  const redirects = []
  const controls = { span: {}, button: { hidden: true }, '[data-rescue]': { hidden: true } }
  const panel = { querySelector: selector => controls[selector] }
  const document = {
    readyState: 'interactive',
    documentElement: { hasAttribute: key => key === (quick ? 'data-quick' : 'data-rescue-route') },
    getElementById: id => id === 'arrival' ? panel : null,
  }
  runInNewContext(boot, {
    window: {}, document,
    location: {
      protocol, pathname: quick ? '/pardon/quick/' : '/pardon/', search: '?visit=2', hash: '#books',
      replace: url => redirects.push(url), reload: () => redirects.push('reload'),
    },
    addEventListener: (key, fn) => { events[key] = fn },
    setTimeout: (fn, time) => { assert.equal(time, 6000); events.slow = fn },
  })
  return { events, redirects, controls, document }
}
const slow = browser()
slow.events.error({ target: { tagName: 'IMG' } })
slow.events.slow()
assert.equal(slow.controls['[data-rescue]'].href, '/pardon/quick/?visit=2#books')
assert.equal(slow.controls['[data-rescue]'].hidden, false)
assert.deepEqual(slow.redirects, [])
slow.events.error({ target: { tagName: 'SCRIPT' } })
slow.events.unhandledrejection()
assert.deepEqual(slow.redirects, ['/pardon/quick/?visit=2#books'])

for (const config of [{ quick: true }, { protocol: 'file:' }]) {
  const limited = browser(config)
  limited.events['chapter:graphics-error']()
  limited.events.unhandledrejection()
  limited.events.slow()
  assert.deepEqual(limited.redirects, [])
  assert.match(limited.controls.span.textContent, /WebGL2/)
  assert.equal(limited.controls.button.hidden, false)
  limited.events.click({ target: { id: 'chapter-retry' } })
  assert.deepEqual(limited.redirects, ['reload'])
}
const ready = browser()
ready.document.getElementById = () => null
ready.events.unhandledrejection()
ready.events.error({ target: { tagName: 'SCRIPT' } })
ready.events.slow()
assert.deepEqual(ready.redirects, [])
console.log('Startup recovery OK: slow link, one redirect, graphics failure, retry and no restart during gameplay.')
