// Keep a stalled recording from blocking a chapter or its captions.
export async function recording(ctx: AudioContext, url: string) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3500)
  try {
    const res = await fetch(url, {signal: controller.signal})
    if (!res.ok) throw new Error('Voice HTTP ' + res.status)
    return await ctx.decodeAudioData(await res.arrayBuffer())
  } finally {
    clearTimeout(timer)
  }
}
