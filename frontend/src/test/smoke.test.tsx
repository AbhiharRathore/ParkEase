import { render, screen } from '@testing-library/react'
import App from '@/App'

test('app renders the ParkEase name', () => {
  render(<App />)
  expect(screen.getByRole('link', { name: 'ParkEase' })).toBeInTheDocument()
})
