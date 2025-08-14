import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ListState from './ListState'

test('ListState error shows message and Try again calls onRetry', async () => {
  const onRetry = vi.fn()
  render(<ListState loading={false} error="Server unavailable" onRetry={onRetry} />)
  expect(screen.getByText(/server unavailable/i)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /try again/i }))
  expect(onRetry).toHaveBeenCalledOnce()
})

test('ListState shows the empty text when there is nothing to list', () => {
  render(<ListState loading={false} error="" empty emptyText="No lots yet." onRetry={() => {}} />)
  expect(screen.getByText('No lots yet.')).toBeInTheDocument()
})

test('ListState shows its children once loaded', () => {
  render(
    <ListState loading={false} error="" onRetry={() => {}}>
      <p>the list</p>
    </ListState>,
  )
  expect(screen.getByText('the list')).toBeInTheDocument()
})
