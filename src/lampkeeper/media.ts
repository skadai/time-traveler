declare global { interface Window { lampFiles?: Record<string, string> } }
export function asset(path:string) {
  return window.lampFiles?.[path] ?? '/lampkeeper/' + path
}
