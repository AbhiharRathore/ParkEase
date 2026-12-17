import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { DivIcon, LeafletEventHandlerFnMap } from 'leaflet'
import type { ReactNode } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { api } from '@/lib/api'
import { notify } from '@/lib/notify'
import type { Lot } from '@/lib/types'
import BrowseLots from './BrowseLots'

vi.mock('@/lib/api', async (original) => ({
  ...(await original<typeof import('@/lib/api')>()),
  api: vi.fn(),
}))
vi.mock('@/lib/notify', () => ({ notify: vi.fn() }))
// jsdom cannot draw a map, so each pin becomes a plain div that reports its state.
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  TileLayer: () => null,
  CircleMarker: () => null,
  useMap: () => ({ fitBounds: () => {} }),
  Marker: ({
    icon,
    title,
    eventHandlers,
  }: {
    icon: DivIcon
    title: string
    eventHandlers: LeafletEventHandlerFnMap
  }) => (
    <div
      data-testid="pin"
      data-title={title}
      data-hovered={String(String(icon.options.className).includes('is-hovered'))}
      onClick={() => eventHandlers.click?.({} as never)}
      onMouseEnter={() => eventHandlers.mouseover?.({} as never)}
    />
  ),
}))
const apiMock = vi.mocked(api)

const lot = (id: number, name: string, latitude: number | null = 12.97): Lot => ({
  id,
  name,
  address: `${name} Road, Bengaluru`,
  pincode: `56000${id}`,
  price_per_hour: 45,
  max_spots: 20,
  free_spots: 5,
  occupied_spots: 15,
  latitude,
  longitude: latitude === null ? null : 77.6,
})

function renderAt(path = '/lots') {
  const router = createMemoryRouter([{ path: '/lots', element: <BrowseLots /> }], {
    initialEntries: [path],
  })
  render(<RouterProvider router={router} />)
  return router
}

const pins = () => screen.queryAllByTestId('pin')

beforeEach(() =>
  apiMock.mockResolvedValue([
    lot(1, 'City Centre'),
    lot(2, 'Railway Station'),
    lot(3, 'Market Square'),
  ]),
)
afterEach(() => {
  apiMock.mockReset()
  vi.mocked(notify).mockReset()
})

test('search filters the list and the pins together', async () => {
  renderAt()
  await screen.findByRole('button', { name: /market square/i })
  await userEvent.type(screen.getByLabelText(/area, lot or pin code/i), 'market')
  expect(screen.getAllByRole('button', { name: /road, bengaluru/i })).toHaveLength(1)
  expect(pins()).toHaveLength(1)
  expect(pins()[0]).toHaveAttribute('data-title', 'Market Square')
})

test('hovering a row highlights its pin', async () => {
  renderAt()
  await userEvent.hover(await screen.findByRole('button', { name: /railway station/i }))
  const pin = pins().find((p) => p.dataset.title === 'Railway Station')
  expect(pin).toHaveAttribute('data-hovered', 'true')
})

test('clicking a pin selects the lot', async () => {
  const router = renderAt()
  await screen.findByRole('button', { name: /market square/i })
  await userEvent.click(pins().find((p) => p.dataset.title === 'Market Square')!)
  await waitFor(() => expect(router.state.location.search).toContain('lot=3'))
})

test('denied location shows a message and keeps the order', async () => {
  vi.stubGlobal('navigator', {
    ...navigator,
    geolocation: { getCurrentPosition: (_ok: unknown, fail: () => void) => fail() },
  })
  renderAt()
  await screen.findByRole('button', { name: /market square/i })
  const before = screen
    .getAllByRole('button', { name: /road, bengaluru/i })
    .map((b) => b.textContent)
  await userEvent.click(screen.getByRole('button', { name: /near me/i }))
  expect(notify).toHaveBeenCalledWith('Location is off. Showing all lots.')
  expect(
    screen.getAllByRole('button', { name: /road, bengaluru/i }).map((b) => b.textContent),
  ).toEqual(before)
  vi.unstubAllGlobals()
})

test('lot without coordinates is listed but has no pin', async () => {
  apiMock.mockResolvedValue([lot(1, 'City Centre'), lot(9, 'Old Lot', null)])
  renderAt()
  expect(await screen.findByRole('button', { name: /old lot/i })).toBeInTheDocument()
  expect(pins().map((p) => p.dataset.title)).toEqual(['City Centre'])
})

test('empty search result shows Clear search', async () => {
  renderAt('/lots?q=xyz')
  expect(await screen.findByText("No lots match 'xyz'")).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /clear search/i }))
  expect(await screen.findByRole('button', { name: /market square/i })).toBeInTheDocument()
})

test('full lots sort after lots with free bays', async () => {
  const full = { ...lot(4, 'Market Square'), price_per_hour: 30, free_spots: 0, occupied_spots: 20 }
  apiMock.mockResolvedValue([full, lot(1, 'City Centre')])
  renderAt()
  await screen.findByRole('button', { name: /market square/i })
  const names = screen
    .getAllByRole('button', { name: /road, bengaluru/i })
    .map((b) => b.textContent)
  expect(names[0]).toContain('City Centre')
})
