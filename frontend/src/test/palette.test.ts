import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { contrast } from '@/lib/contrast'

// Tests run from the frontend folder (npm test).
const SRC = join(process.cwd(), 'src')
const css = readFileSync(join(SRC, 'index.css'), 'utf8')

const TOKENS = {
  asphalt: '#1f2326',
  'asphalt-2': '#2a2f33',
  paper: '#ebe8e1',
  card: '#f6f4ef',
  ink: '#23272b',
  'ink-2': '#5f656b',
  line: '#cfcac0',
  accent: '#c99a2e',
  'accent-soft': 'rgba(201, 154, 46, 0.14)',
  free: '#5e8f6c',
  'free-ink': '#44714f',
  occupied: '#b0574a',
  'occupied-ink': '#9a4a3e',
}

// Every source file except the token file and the tests themselves.
const sources = (readdirSync(SRC, { recursive: true }) as string[])
  .filter((f) => /\.(ts|tsx|css)$/.test(f) && !/\.test\./.test(f) && f !== 'index.css')
  .map((f) => [f, readFileSync(join(SRC, f), 'utf8')] as const)

test('index.css defines every token with its exact value', () => {
  for (const [name, value] of Object.entries(TOKENS)) {
    expect(css).toContain(`--color-${name}: ${value};`)
  }
})

test('no colour literals outside index.css', () => {
  const offenders = sources.filter(([, text]) => /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(text))
  expect(offenders.map(([file]) => file)).toEqual([])
})

test('no Tailwind default colour classes', () => {
  const defaults =
    /\b(?:bg|text|border|ring|fill|stroke|from|to|via)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)\b/
  const offenders = sources.filter(([, text]) => defaults.test(text))
  expect(offenders.map(([file]) => file)).toEqual([])
})

test('text pairs meet WCAG AA', () => {
  expect(contrast(TOKENS['ink-2'], TOKENS.paper)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(TOKENS.ink, TOKENS.accent)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(TOKENS['free-ink'], TOKENS.card)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(TOKENS['occupied-ink'], TOKENS.paper)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(TOKENS.line, TOKENS.asphalt)).toBeGreaterThanOrEqual(4.5)
})

test('font stacks end in system fallbacks', () => {
  expect(css).toMatch(/--font-display: [^;]*system-ui, sans-serif;/)
  expect(css).toMatch(/--font-sans: [^;]*system-ui, sans-serif;/)
  expect(css).toMatch(/--font-mono: [^;]*ui-monospace, monospace;/)
})
