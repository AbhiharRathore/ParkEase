import { lazy, Suspense, type ReactNode } from 'react'
import { Outlet, type RouteObject } from 'react-router'
import Navbar from '@/components/Navbar'
import { GuestOnly, RequireRole } from '@/components/RequireRole'
import Home from '@/pages/Home'
import Login from '@/pages/Login'
import NotFound from '@/pages/NotFound'
import Register from '@/pages/Register'

// Pages that pull in the map or the charts load on demand, so the home page stays small.
const AdminDashboard = lazy(() => import('@/pages/admin/Dashboard'))
const LotForm = lazy(() => import('@/pages/admin/LotForm'))
const SpotGrid = lazy(() => import('@/pages/admin/SpotGrid'))
const Users = lazy(() => import('@/pages/admin/Users'))
const BrowseLots = lazy(() => import('@/pages/BrowseLots'))
const Dashboard = lazy(() => import('@/pages/user/Dashboard'))
const History = lazy(() => import('@/pages/user/History'))
const Styleguide = lazy(() => import('@/pages/Styleguide'))

const guest = (page: ReactNode) => <GuestOnly>{page}</GuestOnly>
const admin = (page: ReactNode) => <RequireRole role="admin">{page}</RequireRole>
const user = (page: ReactNode) => <RequireRole role="user">{page}</RequireRole>

export const routes: RouteObject[] = [
  {
    element: (
      <>
        <Navbar />
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </>
    ),
    children: [
      { path: '/', element: guest(<Home />) },
      { path: '/login', element: guest(<Login />) },
      { path: '/register', element: guest(<Register />) },
      { path: '/admin', element: admin(<AdminDashboard />) },
      { path: '/admin/lots/new', element: admin(<LotForm />) },
      { path: '/admin/lots/:id/edit', element: admin(<LotForm key="edit" />) },
      { path: '/admin/lots/:id/bays', element: admin(<SpotGrid />) },
      { path: '/admin/users', element: admin(<Users />) },
      { path: '/dashboard', element: user(<Dashboard />) },
      // Anyone can browse lots; booking asks for a login.
      { path: '/lots', element: <BrowseLots /> },
      { path: '/history', element: user(<History />) },
      // The style guide exists only in development builds.
      ...(import.meta.env.DEV ? [{ path: '/styleguide', element: <Styleguide /> }] : []),
      { path: '*', element: <NotFound /> },
    ],
  },
]
