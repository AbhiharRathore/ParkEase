import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from '@/router'

test('unknown route shows WRONG TURN and links back to lots', async () => {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/nope'] })} />)
  expect(await screen.findByRole('heading', { name: /wrong turn/i })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /back to lots/i })).toHaveAttribute('href', '/lots')
})
