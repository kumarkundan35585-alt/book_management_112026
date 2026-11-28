import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, setAuth } from './auth';

const Login = ({ onAuthChange }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const endpoint = isRegister ? '/register' : '/login';
      const payload = isRegister
        ? form
        : { username: form.username, password: form.password };
      const res = await api.post(endpoint, payload);
      setAuth(res.data);
      onAuthChange(res.data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed.');
    }
  };

  return (
    <main className="form-shell">
      <form className="form-card wt-50" onSubmit={handleSubmit}>
        <p className="eyebrow">{isRegister ? 'CREATE ACCOUNT' : 'MEMBER ACCESS'}</p>
        <h2>{isRegister ? 'Register' : 'Sign In'}</h2>
        {!isRegister && (
          <p className="text-muted small mb-3">
            Default admin login: <strong>admin</strong> / <strong>admin123</strong>
          </p>
        )}
        {error && <div className="alert alert-danger">{error}</div>}

        <div className="form-grid">
          <div className="form-field">
            <label>Username{!isRegister && ' or Email'}</label>
            <input
              type="text"
              className="form-control"
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
            />
          </div>

          {isRegister && (
            <div className="form-field">
              <label>Email</label>
              <input
                type="email"
                className="form-control"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          )}

          <div className="form-field">
            <label>Password</label>
            <input
              type="password"
              className="form-control"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
        </div>

        <div className="form-actions d-flex justify-content-between align-items-center mt-3">
          <button type="submit" className="primary-action btn btn-primary">
            {isRegister ? 'Create Account' : 'Login'}
          </button>
          <button
            type="button"
            className="btn btn-link"
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
            }}
          >
            {isRegister ? 'Already have an account? Login' : 'Need an account? Register'}
          </button>
        </div>
      </form>
    </main>
  );
};

export default Login;