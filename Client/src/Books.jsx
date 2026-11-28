import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from './auth';

const GENRES = ['All', 'General', 'Fiction', 'Non-Fiction', 'Technology', 'Science', 'History', 'Biography'];

const Books = ({ user }) => {
    const [books, setBooks] = useState([]);
    const [search, setSearch] = useState('');
    const [genreFilter, setGenreFilter] = useState('All');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const loadBooks = useCallback(() => {
        setLoading(true);
        setError('');
        const params = {};
        if (search.trim()) params.search = search.trim();
        if (genreFilter && genreFilter !== 'All') params.genre = genreFilter;

        api.get('/', { params })
            .then(res => setBooks(Array.isArray(res.data) ? res.data : []))
            .catch(() => setError('The catalogue could not be loaded. Check that the server is running.'))
            .finally(() => setLoading(false));
    }, [search, genreFilter]);

    const handleUpdate = (book) => {
        if (!user) {
            navigate('/login');
            return;
        }
        navigate('/update', { state: { book } });
    };

    const handleDelete = (bookId) => {
        if (!user) {
            navigate('/login');
            return;
        }
        api.delete(`/delete/${bookId}`)
            .then(() => {
                setBooks(currentBooks => currentBooks.filter(book => book.id !== bookId));
            })
            .catch(err => setError(err.response?.data?.error || 'The book could not be deleted.'));
    };

    useEffect(() => {
        loadBooks();
    }, [loadBooks]);

    return (
        <main className="library-shell">
            <section className="library-hero">
                <div>
                    <p className="eyebrow">PERSONAL CATALOGUE</p>
                    <h1>Your reading shelf</h1>
                    <p className="hero-copy">Keep every title, genre, edition, and publishing detail in one calm, searchable place.</p>
                </div>
                <Link to={user ? '/create' : '/login'} className="primary-action btn btn-success">
                    {user ? 'Add Book' : 'Login to Add Book'}
                </Link>
            </section>

            <section className="library-summary" aria-label="Catalogue summary">
                <div><span className="summary-label">Titles</span><strong>{books.length}</strong></div>
                <div><span className="summary-label">Genres</span><strong>{new Set(books.map(b => b.genre || 'General')).size}</strong></div>
                <div><span className="summary-label">Catalogue status</span><strong className="status"><span /> {loading ? 'Syncing' : 'Up to date'}</strong></div>
            </section>

            {error && <div className="notice notice-error" role="alert">{error}</div>}

            <section className="catalogue-panel">
                <div className="panel-heading flex-wrap gap-2">
                    <div>
                        <p className="eyebrow">ALL TITLES</p>
                        <h2>Book catalogue</h2>
                    </div>

                    <div className="d-flex gap-2 align-items-center flex-wrap">
                        <input
                            type="search"
                            className="form-control"
                            style={{ width: '240px' }}
                            placeholder="Search title, publisher, genre..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                        <select
                            className="form-select"
                            style={{ width: '160px' }}
                            value={genreFilter}
                            onChange={(e) => setGenreFilter(e.target.value)}
                        >
                            {GENRES.map(g => (
                                <option key={g} value={g}>{g === 'All' ? 'All Genres' : g}</option>
                            ))}
                        </select>
                        <button type="button" className="refresh-action" onClick={loadBooks} disabled={loading}>
                            {loading ? 'Refreshing...' : 'Refresh'}
                        </button>
                    </div>
                </div>

                {loading ? <p className="empty-state">Loading your catalogue...</p> : books.length === 0 ?
                    <div className="empty-state">
                        <h2>No records</h2>
                        <strong>No matching books found.</strong>
                        <span>Try clearing your search filter or add a new book.</span>
                    </div> :
                    <div className="table-wrap"><table className="catalogue-table table">
                        <thead>
                            <tr>
                                <th>Publisher</th>
                                <th>Book</th>
                                <th>Genre</th>
                                <th>Date</th>
                                <th>Cost</th>
                                <th>Edition</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>{books.map(book => <tr key={book.id}>
                            <td>{book.publisher}</td>
                            <td><strong>{book.name}</strong><small>Book #{book.id}</small></td>
                            <td><span className="badge bg-info text-dark">{book.genre || 'General'}</span></td>
                            <td>{book.date}</td>
                            <td>{book.cost}</td>
                            <td><span className="edition-tag">{book.edition || 'Standard edition'}</span></td>
                            <td className="row-actions">
                                <button type="button" className="table-action btn btn-primary" onClick={() => handleUpdate(book)}>Update</button>
                                <button type="button" className="table-action danger btn btn-danger" onClick={() => handleDelete(book.id)}>Delete</button>
                            </td>
                        </tr>)}</tbody>
                    </table></div>
                }
            </section>
        </main>
    );
}

export default Books;