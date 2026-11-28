import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from './auth';

const GENRES = ['General', 'Fiction', 'Non-Fiction', 'Technology', 'Science', 'History', 'Biography'];

const UpdateBook = () => {
    const location = useLocation();
    const book = location.state?.book;

    const [values, setValues] = useState({
        publisher: book?.publisher || '',
        name: book?.name || '',
        date: book?.date || '',
        Cost: book?.cost ?? book?.Cost ?? '',
        edition: book?.edition || '',
        genre: book?.genre || 'General'
    });
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!book) return;
        setError('');
        api.put(`/update/${book.id}`, values)
            .then(() => navigate('/'))
            .catch(err => setError(err.response?.data?.error || 'Could not update book.'));
    };

    if (!book) {
        return <p className="text-center mt-3">Select a book to update.</p>;
    }

    return (
        <main className="form-shell">
            <form className="form-card wt-50" onSubmit={handleSubmit}>
                <p className="eyebrow">EDIT CATALOGUE ENTRY</p>
                <h2>Update Book</h2>
                {error && <div className="alert alert-danger">{error}</div>}
                <div className="form-grid">
                    <div className="form-field">
                        <label htmlFor="Publisher">Publisher</label>
                        <input
                            type="text"
                            className="form-control"
                            name="publisher"
                            value={values.publisher}
                            onChange={(e) => setValues({ ...values, publisher: e.target.value })}
                        />
                    </div>
                    <div className="form-field">
                        <label htmlFor="Book name">Book name:</label>
                        <input
                            type="text"
                            className="form-control"
                            name="name"
                            value={values.name}
                            onChange={(e) => setValues({ ...values, name: e.target.value })}
                        />
                    </div>
                    <div className="form-field">
                        <label htmlFor="Genre">Genre:</label>
                        <select
                            className="form-select"
                            name="genre"
                            value={values.genre}
                            onChange={(e) => setValues({ ...values, genre: e.target.value })}
                        >
                            {GENRES.map(g => <option key={g} value={g}>{g}</option>)}
                        </select>
                    </div>
                    <div className="form-field">
                        <label htmlFor="Publish date">Publish Date:</label>
                        <input
                            type="date"
                            className="form-control"
                            name="date"
                            value={values.date}
                            onChange={(e) => setValues({ ...values, date: e.target.value })}
                        />
                    </div>
                    <div className="form-field">
                        <label htmlFor="Cost">Cost:</label>
                        <input
                            type="text"
                            className="form-control"
                            name="Cost"
                            value={values.Cost}
                            onChange={(e) => setValues({ ...values, Cost: e.target.value })}
                        />
                    </div>
                    <div className="form-field">
                        <label htmlFor="Edition">Edition</label>
                        <input
                            type="text"
                            className="form-control"
                            name="edition"
                            value={values.edition}
                            onChange={(e) => setValues({ ...values, edition: e.target.value })}
                        />
                    </div>
                </div>
                <div className="form-actions">
                    <button type="submit" className="primary-action btn btn-primary">Save changes</button>
                </div>
            </form>
        </main>
    );
};

export default UpdateBook;