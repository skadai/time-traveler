// The hosted edition keeps normal, cacheable image URLs. The single-file
// playtest bundles only the pictures used by the currently open page.
const local = import.meta.env.VITE_PLAYTEST_IMAGES as Record<string,string> | undefined
export function picture(path: string) {
  return local?.[path] ?? path
}
