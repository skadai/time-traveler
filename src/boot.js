// Inline ahead of any network dependencies. A failed ES module graph never
// reaches the chapter's own catch handlers. Only the normal page can redirect.
(function () {
  var quick = document.documentElement.hasAttribute('data-quick')
  var route = location.pathname.match(/^\/[a-z0-9-]+\/$/)
  var fallback = !quick && document.documentElement.hasAttribute('data-rescue-route') && route && /^https?:$/.test(location.protocol)
    ? location.pathname + 'quick/' + location.search + location.hash : ''
  var stopped = false

  function show(text) {
    var panel = document.getElementById('arrival')
    if (!panel) return
    panel.querySelector('span').textContent = text
    panel.querySelector('button').hidden = false
    if (fallback) {
      var link = panel.querySelector('[data-rescue]')
      link.href = fallback
      link.hidden = false
    }
  }
  function failed(graphics) {
    if (stopped || (!document.getElementById('arrival') && document.readyState !== 'loading')) return
    stopped = true
    if (fallback) {
      show('正在切换到轻量版… · Trying the lighter version…')
      location.replace(fallback)
    } else {
      show(graphics
        ? '无法启动 3D（WebGL2）。请用 Safari 或 Chrome 打开，关闭其他游戏标签后重试。 · WebGL2 unavailable'
        : '章节启动失败。请检查网络或用系统浏览器打开。 · Could not start the chapter')
    }
  }

  addEventListener('chapter:graphics-error', function () { failed(true) })
  addEventListener('error', function (event) {
    var el = event.target
    if (el === window || el.tagName === 'SCRIPT' || el.rel === 'stylesheet') failed(false)
  }, true)
  addEventListener('unhandledrejection', function () { failed(false) })
  addEventListener('click', function (event) {
    if (event.target.id === 'chapter-retry') location.reload()
  })
  setTimeout(function () {
    if (!stopped) show(fallback
      ? '载入较慢，可以切换到轻量版\nTaking longer than usual'
      : '载入较慢，请检查网络 · Check your connection')
  }, 6000)
})()
