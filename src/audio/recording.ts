// Keep a stalled recording from blocking a chapter or its captions.
export async function recording(ctx: AudioContext, url: string) {
  try {
    return await download(ctx, url, 2600)
  } catch {
    // A mobile connection can change as the player opens a chapter.
    return download(ctx, url, 3200)
  }
}

async function download(ctx: AudioContext, url: string, timeout: number) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const res = await fetch(url, {signal: controller.signal})
    if (!res.ok) throw new Error('Voice HTTP ' + res.status)
    return await ctx.decodeAudioData(await res.arrayBuffer())
  } finally {
    clearTimeout(timer)
  }
}
