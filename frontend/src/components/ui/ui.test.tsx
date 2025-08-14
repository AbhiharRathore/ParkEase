import { render, screen } from '@testing-library/react'
import { Badge } from './badge'
import { Button } from './button'
import { Input } from './input'

const VARIANTS = ['primary', 'secondary', 'ghost', 'danger'] as const

test('every button variant shows a focus outline', () => {
  for (const variant of VARIANTS) {
    render(<Button variant={variant}>{variant}</Button>)
    expect(screen.getByRole('button', { name: variant }).className).toContain(
      'focus-visible:outline-accent',
    )
  }
})

test('md buttons and inputs are 44px tall', () => {
  render(
    <>
      <Button>Book</Button>
      <Input aria-label="Plate" />
    </>,
  )
  expect(screen.getByRole('button', { name: 'Book' }).className).toContain('h-11')
  expect(screen.getByLabelText('Plate').className).toContain('h-11')
})

test('sm buttons keep a 44px hit area on touch screens', () => {
  render(<Button size="sm">Edit</Button>)
  expect(screen.getByRole('button', { name: 'Edit' }).className).toContain(
    'pointer-coarse:min-h-11',
  )
})

test('badge text uses the -ink colours', () => {
  render(
    <>
      <Badge variant="free">Free</Badge>
      <Badge variant="full">Full</Badge>
      <Badge variant="occupied">Occupied</Badge>
    </>,
  )
  expect(screen.getByText('Free').className).toContain('text-free-ink')
  expect(screen.getByText('Full').className).toContain('text-occupied-ink')
  expect(screen.getByText('Occupied').className).toContain('text-occupied-ink')
})
