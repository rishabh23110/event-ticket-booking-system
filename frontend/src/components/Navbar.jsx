import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <header className="site-header">
      <nav className="nav-shell" aria-label="Main navigation">
        <Link to="/" className="brand" aria-label="Gather home">
          <span className="brand-mark">g</span><span>gather<span className="brand-period">.</span></span>
        </Link>
        <div className="nav-links">
          <NavLink to="/events">Discover</NavLink>
          {user && <NavLink to="/bookings">My bookings</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
        </div>
        <div className="nav-actions">
          {user ? (
            <>
              <span className="nav-greeting">Hi, {user.name.split(' ')[0]}</span>
              <button className="button button-quiet button-small" onClick={handleLogout}>Log out</button>
            </>
          ) : (
            <>
              <Link className="button button-quiet button-small" to="/login">Log in</Link>
              <Link className="button button-dark button-small" to="/register">Get started <span aria-hidden="true">↗</span></Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
