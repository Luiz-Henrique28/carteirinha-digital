function parse(hex: string): [number, number, number] {
  const h = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.slice(1) : '1e4fd0'
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

const toHex = (rgb: number[]) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`

function luminance([r, g, b]: number[]): number {
  const f = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!)
}

/** Escurece a cor até que texto branco seja sempre legível sobre ela. */
export function ensureReadableBase(hex: string): string {
  let rgb = parse(hex)
  let guard = 0
  while (luminance(rgb) > 0.18 && guard++ < 20) rgb = rgb.map((v) => v * 0.9) as [number, number, number]
  return toHex(rgb)
}

/** Mistura a cor com preto (0 = original, 1 = preto). */
export function shade(hex: string, amount: number): string {
  return toHex(parse(hex).map((v) => v * (1 - amount)))
}
