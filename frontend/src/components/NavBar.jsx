import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarPlus,
  ClipboardList,
  LogOut,
  Menu,
  Stethoscope,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function getInitials(name) {
  if (!name) return 'U';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  const closeMobile = () => setMobileOpen(false);

  const homeTarget = token ? (role === 'doctor' ? '/doctor' : '/my-appointments') : '/';

  const handleFocusLogin = () => {
    closeMobile();
    const emailInput = document.getElementById('login-email');
    if (emailInput) {
      emailInput.focus();
      emailInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={homeTarget} className="brand" onClick={closeMobile}>
          <span className="brand-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 4.5V19.5M4.5 12H19.5"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <circle cx="12" cy="12" r="9.25" stroke="rgba(255,255,255,0.35)" strokeWidth="1.3" />
            </svg>
          </span>
          <span className="brand-text">
            <span className="brand-name">MediSlot</span>
            <span className="brand-sub">Clinic Scheduling Platform</span>
          </span>
        </Link>

        <nav className="nav-desktop" aria-label="Primary navigation">
          {token && role !== 'doctor' && (
            <>
              <Link to="/my-appointments" className={isActive('/my-appointments')}>
                <ClipboardList size={16} />
                <span>Dashboard & Appointments</span>
              </Link>
              <Link to="/book" className={isActive('/book')}>
                <CalendarPlus size={16} />
                <span>Book Appointment</span>
              </Link>
            </>
          )}

          {token && role === 'doctor' && (
            <Link to="/doctor" className={isActive('/doctor')}>
              <Stethoscope size={16} />
              <span>Doctor Workspace</span>
            </Link>
          )}
        </nav>

        <div className="nav-right">
          {!token && (
            <Link to="/" className="nav-signin-cta" onClick={handleFocusLogin}>
              <span>Sign In</span>
              <ArrowRight size={15} />
            </Link>
          )}

          {token && (
            <>
              <div className="user-chip">
                <span className="user-avatar">{getInitials(user?.name)}</span>
                <span className="user-meta">
                  <span className="user-name">{user?.name || 'User'}</span>
                  <span className="user-role">{role}</span>
                </span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm logout-desktop"
                onClick={handleLogout}
              >
                <LogOut size={15} />
                <span>Logout</span>
              </button>
            </>
          )}

          {token && (
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          )}
        </div>
      </div>

      {token && mobileOpen && (
        <nav className="mobile-drawer" aria-label="Mobile navigation">
          {role !== 'doctor' && (
            <>
              <Link to="/my-appointments" className={isActive('/my-appointments')} onClick={closeMobile}>
                <ClipboardList size={16} />
                <span>Dashboard & Appointments</span>
              </Link>
              <Link to="/book" className={isActive('/book')} onClick={closeMobile}>
                <CalendarPlus size={16} />
                <span>Book Appointment</span>
              </Link>
            </>
          )}

          {role === 'doctor' && (
            <Link to="/doctor" className={isActive('/doctor')} onClick={closeMobile}>
              <Stethoscope size={16} />
              <span>Doctor Workspace</span>
            </Link>
          )}

          <button
            type="button"
            className="btn btn-danger-outline btn-block"
            onClick={handleLogout}
          >
            <LogOut size={15} />
            <span>Logout ({user?.name})</span>
          </button>
        </nav>
      )}
    </header>
  );
}

export default NavBar;
