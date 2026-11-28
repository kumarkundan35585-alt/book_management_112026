import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from './auth';

const GENRES = ['General', 'Fiction', 'Non-Fiction', 'Technology', 'Science', 'History', 'Biography'];

const CreateBook = () => {
    const [values, setValues] = useState({
        publisher: '',
        name: '',
        date: '',
        Cost: '',
        edition: '',
        genre: 'General'
    });
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = (e) => {
        e.preventDefault();
        setError('');
        api.post('/create', values)
            .then(() => navigate('/'))
            .catch(err => setError(err.response?.data?.error || 'Could not create book.'));
    };

    return (
        <main className="form-shell">
            <form className="form-card wt-50" onSubmit={handleSubmit}>
                <p className="eyebrow">NEW CATALOGUE ENTRY</p>
                <h2>Add a Book</h2>
                {error && <div className="alert alert-danger">{error}</div>}
                <div className="form-grid">
                    <div className="form-field">
                        <label htmlFor="Publisher">Publisher</label>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="Enter Publisher name"
                            name="publisher"
                            required
                            onChange={(e) => setValues({ ...values, publisher: e.target.value })}
                        />
                    </div>
                    <div className="form-field">
                        <label htmlFor="Book name">Book name:</label>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="Enter Book name"
                            name="name"
                            required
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
                            required
                            onChange={(e) => setValues({ ...values, date: e.target.value })}
                        />
                    </div>
                    <div className="form-field">
                        <label htmlFor="Cost">Cost:</label>
                        <input
                            type="text"
                            className="form-control"
                            name="Cost"
                            required
                            onChange={(e) => setValues({ ...values, Cost: e.target.value })}
                        />
                    </div>
                    <div className="form-field">
                        <label htmlFor="Edition">Edition</label>
                        <input
                            type="text"
                            className="form-control"
                            placeholder="e.g. 2nd edition"
                            name="edition"
                            onChange={(e) => setValues({ ...values, edition: e.target.value })}
                        />
                    </div>
                </div>
                <div className="form-actions">
                    <button type="submit" className="primary-action btn btn-primary">Submit</button>
                </div>
            </form>
        </main>
    );
};

export default CreateBook;