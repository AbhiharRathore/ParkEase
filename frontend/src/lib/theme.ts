// Charts and map pins cannot read CSS variables themselves, so look the palette tokens up.
export const cssVar = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim()

// Neutral bars, with only the biggest value in the accent colour.
export function barColors(values: number[]) {
  const top = values.indexOf(Math.max(...values))
  return values.map((_, i) => (i === top ? '--color-accent' : '--color-ink-2'))
}
