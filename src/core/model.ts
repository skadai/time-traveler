import { gunzipSync } from 'three/addons/libs/fflate.module.js'

// Some mobile WebViews have WebGL2 but no DecompressionStream. The offline
// package and the rescue page also need to work without fetch(data:...).
export async function modelBytes(url: string): Promise<ArrayBuffer> {
  let bytes: Uint8Array<ArrayBuffer>
  if (url.startsWith('data:')) {
    bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), ch => ch.charCodeAt(0))
  } else {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15000)
    try {
      const response = await fetch(url, { signal: controller.signal })
      if (!response.ok) throw Error('Model fetch failed: ' + response.status)
      bytes = new Uint8Array(await response.arrayBuffer())
    } finally {
      clearTimeout(timer)
    }
  }
  // Servers that set Content-Encoding may already have decompressed the model.
  if (bytes[0] === 31 && bytes[1] === 139) bytes = new Uint8Array(gunzipSync(bytes))
  if (bytes[0] !== 103 || bytes[1] !== 108 || bytes[2] !== 84 || bytes[3] !== 70) {
    throw Error('Invalid GLB header')
  }
  return bytes.buffer
}
