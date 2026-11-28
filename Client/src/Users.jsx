import { useEffect, useState } from 'react';
import { api } from './auth';

const Users = ({ currentUser }) => {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  const loadUsers = () => {
    api.get('/users')
      .then((res) => setUsers(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load users.'));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleRoleToggle = (user) => {
    const nextRole = user.role === 'admin' ? 'member' : 'admin';
    api.put(`/users/${user.id}/role`, { role: nextRole })
      .then((res) => {
        setUsers((prev) => prev.map((u) => (u.id === user.id ? res.data : u)));
      })
      .catch((err) => setError(err.response?.data?.error || 'Could not update role.'));
  };

  const handleDelete = (userId) => {
    api.delete(`/users/${userId}`)
      .then(() => setUsers((prev) => prev.filter((u) => u.id !== userId)))
      .catch((err) => setError(err.response?.data?.error || 'Could not delete user.'));
  };

  if (currentUser?.role !== 'admin') {
    return <main className="library-shell"><p className="alert alert-warning">Admin access required.</p></main>;
  }

  return (
    <main className="library-shell">
      <section className="catalogue-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">ADMINISTRATION</p>
            <h2>User Management</h2>
          </div>
          <button type="button" className="refresh-action" onClick={loadUsers}>Refresh</button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <div className="table-wrap">
          <table className="catalogue-table table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Username</th>
                <th>Email</th>
                <th>Role</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>#{u.id}</td>
                  <td><strong>{u.username}</strong></td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`badge ${u.role === 'admin' ? 'bg-primary' : 'bg-secondary'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="row-actions">
                    <button
                      type="button"
                      className="table-action btn btn-sm btn-outline-primary"
                      disabled={u.id === currentUser.id}
                      onClick={() => handleRoleToggle(u)}
                    >
                      Make {u.role === 'admin' ? 'Member' : 'Admin'}
                    </button>
                    <button
                      type="button"
                      className="table-action danger btn btn-sm btn-danger"
                      disabled={u.id === currentUser.id}
                      onClick={() => handleDelete(u.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
};

export default Users;