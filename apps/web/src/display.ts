/**
 * Text as the app shows it. Every stored record carries SYNTHETIC in its name,
 * and identifiers keep it; the app doesn't repeat the word on screen, since the
 * whole prototype is synthetic. Pure, so the server and the browser show the
 * same thing.
 */
export function shown(text: string): string
export function shown(text: string | undefined): string | undefined
export function shown(text: string | undefined): string | undefined {
  if (!text) return text
  // "SYNTHETIC: X", "SYNTHETIC X" and "X SYNTHETIC" lose the marker; an identifier such as "item-alpha-SYNTHETIC" is kept.
  const out = text.replace(/\bSYNTHETIC(?::\s*|\s+)/g, '').replace(/\s+SYNTHETIC$/, '')
  return out !== text && /^SYNTHETIC/.test(text) ? out.charAt(0).toUpperCase() + out.slice(1) : out
}
