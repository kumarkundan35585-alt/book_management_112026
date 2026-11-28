import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Books from './Books';
import CreateBook from './CreateBook';
import UpdateBook from './UpdateBook';
import Login from './Login';
import Users from './Users';
import Nav from './Nav';
import { getAuth } from './auth';

function App() {
  const [user, setUser] = useState(() => getAuth()?.user || null);

  return (
    <BrowserRouter>
      <Nav user={user} onLogout={() => setUser(null)} />
      <Routes>
        <Route path="/" element={<Books user={user} />} />
        <Route path="/login" element={<Login onAuthChange={setUser} />} />
        <Route path="/create" element={user ? <CreateBook /> : <Navigate to="/login" />} />
        <Route path="/update" element={user ? <UpdateBook /> : <Navigate to="/login" />} />
        <Route path="/users" element={<Users currentUser={user} />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;