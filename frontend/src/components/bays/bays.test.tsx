import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BayRows from './BayRows'
import MiniBayStrip from './MiniBayStrip'

const segments = () => screen.getAllByTestId('segment')
const occupied = () => segments().filter((s) => s.dataset.status === 'occupied')

test('MiniBayStrip 20 total, 13 occupied → 20 segments, 13 occupied', () => {
  render(<MiniBayStrip total={20} occupied={13} />)
  expect(segments()).toHaveLength(20)
  expect(occupied()).toHaveLength(13)
})

test('MiniBayStrip 40 total, 22 occupied → 20 segments, 11 occupied', () => {
  render(<MiniBayStrip total={40} occupied={22} />)
  expect(segments()).toHaveLength(20)
  expect(occupied()).toHaveLength(11)
})

test('MiniBayStrip with 0 total renders nothing', () => {
  const { container } = render(<MiniBayStrip total={0} occupied={0} />)
  expect(container).toBeEmptyDOMElement()
})

test('BayRows makes only selectable bays buttons', async () => {
  const onSelect = vi.fn()
  const bays = [
    { number: 1, status: 'occupied' as const },
    { number: 2, status: 'free' as const },
  ]
  render(<BayRows bays={bays} perRow={5} onSelect={onSelect} />)
  expect(screen.getAllByRole('button')).toHaveLength(1)
  await userEvent.click(screen.getByRole('button', { name: /bay 02, free/i }))
  expect(onSelect).toHaveBeenCalledWith(bays[1])
})
