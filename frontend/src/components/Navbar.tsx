import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { Button, buttonVariants } from '@/components/ui/button'
import { setSession, useSession } from '@/lib/session'

const LINKS = {
  admin: [
    ['/admin', 'Today'],
    ['/admin/lots/new', 'New lot'],
    ['/admin/users', 'Drivers'],
  ],
  user: [
    ['/dashboard', 'Your bay'],
    ['/lots', 'Find parking'],
    ['/history', 'History'],
  ],
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center border-b-2 font-mono text-sm uppercase ${isActive ? 'border-primary' : 'border-transparent'}`

export default function Navbar() {
  const session = useSession()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const links = session ? LINKS[session.role] : []
  // On the home page the bar sits on the asphalt hero.
  const onHero = useLocation().pathname === '/'

  function logout() {
    setSession(null)
    setOpen(false)
    navigate('/')
  }

  return (
    <nav className={onHero ? 'border-b border-asphalt-2 bg-asphalt text-card' : 'border-b'}>
      <div className="mx-auto flex min-h-16 max-w-6xl items-center gap-6 px-6">
        <Link to="/" className="text-xl font-bold uppercase">
          ParkEase
        </Link>
        {links.map(([to, text]) => (
          <NavLink key={to} to={to} end className={(s) => `${linkClass(s)} hidden md:flex`}>
            {text}
          </NavLink>
        ))}
        {session ? (
          <>
            <span className="ml-auto hidden text-sm md:inline">{session.username}</span>
            <Button variant="secondary" className="hidden md:inline-flex" onClick={logout}>
              Log out
            </Button>
            <Button
              variant="secondary"
              className="ml-auto md:hidden"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? 'Close' : 'Menu'}
            </Button>
          </>
        ) : (
          <>
            <NavLink to="/login" className={(s) => `${linkClass(s)} ml-auto`}>
              Log in
            </NavLink>
            <Link to="/register" className={buttonVariants({ variant: 'secondary' })}>
              Register
            </Link>
          </>
        )}
      </div>
      {open && session && (
        <div className="border-t md:hidden">
          {links.map(([to, text]) => (
            <NavLink
              key={to}
              to={to}
              end
              className={(s) => `${linkClass(s)} px-6`}
              onClick={() => setOpen(false)}
            >
              {text}
            </NavLink>
          ))}
          <button
            className="flex min-h-12 w-full items-center px-6 font-mono text-sm uppercase"
            onClick={logout}
          >
            Log out {session.username}
          </button>
        </div>
      )}
    </nav>
  )
}
