import 'bootstrap/dist/css/bootstrap.min.css';
import { Link, useNavigate } from 'react-router-dom';
import { api, clearAuth } from './auth';

const Nav = ({ user, onLogout }) => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await api.post('/logout');
    } catch {
      // ignore if token already expired
    }
    clearAuth();
    onLogout();
    navigate('/login');
  };

  return (
    <nav className="app-nav d-flex justify-content-between align-items-center px-4 py-2">
      <div className="d-flex align-items-center gap-3">
        <Link to="/" className="text-decoration-none d-flex align-items-center gap-2">
          <span className="brand-mark">BOOKS / 01</span>
          <span className="brand-name">Book Management System</span>
        </Link>
        {user?.role === 'admin' && (
          <Link to="/users" className="btn btn-sm btn-outline-secondary">
            Users
          </Link>
        )}
      </div>

      <div className="d-flex align-items-center gap-2">
        {user ? (
          <>
            <span className="small text-muted">
              Signed in as <strong>{user.username}</strong> ({user.role})
            </span>
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <Link to="/login" className="btn btn-sm btn-primary">
            Login / Register
          </Link>
        )}
      </div>
    </nav>
  );
};

export default Nav;