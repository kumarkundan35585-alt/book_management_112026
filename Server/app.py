import os
import secrets
from datetime import date, datetime, timedelta
from functools import wraps

from flask import Flask, g, jsonify, request
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import inspect, or_, text
from werkzeug.security import check_password_hash, generate_password_hash

app = Flask(__name__)
CORS(app)

DB_PATH = os.path.join(os.path.dirname(__file__), 'books.db')
app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', f'sqlite:///{DB_PATH}')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)


# -------------------- SQLAlchemy Models --------------------

class User(db.Model):
    __tablename__ = 'user'

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='member')  # 'admin' or 'member'
    token = db.Column(db.String(128), unique=True, nullable=True)
    token_expiry = db.Column(db.DateTime, nullable=True)

    def set_password(self, password: str):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password: str) -> bool:
        return check_password_hash(self.password_hash, password)

    def generate_token(self) -> str:
        self.token = secrets.token_hex(32)
        self.token_expiry = datetime.utcnow() + timedelta(hours=24)
        return self.token

    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'role': self.role,
        }


class Book(db.Model):
    __tablename__ = 'book'

    id = db.Column(db.Integer, primary_key=True)
    publisher = db.Column(db.String(150), nullable=False)
    name = db.Column(db.String(200), nullable=False)
    date = db.Column(db.String(20), nullable=False)
    cost = db.Column('Cost', db.Float, nullable=False)
    edition = db.Column(db.String(100), nullable=False, default='Standard edition')
    genre = db.Column(db.String(80), nullable=False, default='General')  # NEW FIELD
    created_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'publisher': self.publisher,
            'name': self.name,
            'date': self.date,
            'cost': self.cost,
            'edition': self.edition or 'Standard edition',
            'genre': self.genre or 'General',
            'created_by': self.created_by,
        }


def init_db():
    with app.app_context():
        db.create_all()
        inspector = inspect(db.engine)
        if 'book' in inspector.get_table_names():
            cols = {c['name'] for c in inspector.get_columns('book')}
            if 'edition' not in cols:
                db.session.execute(text("ALTER TABLE book ADD COLUMN edition VARCHAR(100) NOT NULL DEFAULT 'Standard edition'"))
            if 'genre' not in cols:
                db.session.execute(text("ALTER TABLE book ADD COLUMN genre VARCHAR(80) NOT NULL DEFAULT 'General'"))
            if 'created_by' not in cols:
                db.session.execute(text("ALTER TABLE book ADD COLUMN created_by INTEGER"))
            db.session.commit()

        # Seed a default admin user if none exists
        if not User.query.filter_by(username='admin').first():
            admin = User(username='admin', email='admin@library.local', role='admin')
            admin.set_password('admin123')
            db.session.add(admin)
            db.session.commit()


# -------------------- Auth Helpers --------------------

def get_current_user():
    auth_header = request.headers.get('Authorization', '')
    if not auth_header.startswith('Bearer '):
        return None
    token = auth_header.split(' ', 1)[1].strip()
    if not token:
        return None
    user = User.query.filter_by(token=token).first()
    if not user or (user.token_expiry and user.token_expiry < datetime.utcnow()):
        return None
    return user


def login_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        user = get_current_user()
        if not user:
            return jsonify({'error': 'Authentication required. Please log in.'}), 401
        g.current_user = user
        return f(*args, **kwargs)
    return wrapper


def admin_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        user = get_current_user()
        if not user:
            return jsonify({'error': 'Authentication required. Please log in.'}), 401
        if user.role != 'admin':
            return jsonify({'error': 'Admin privileges required'}), 403
        g.current_user = user
        return f(*args, **kwargs)
    return wrapper


# -------------------- Validation --------------------

def validate_book_payload(payload):
    if not request.is_json:
        return None, (jsonify({'error': 'Request must be JSON'}), 400)
    if not payload:
        return None, (jsonify({'error': 'Missing request body'}), 400)

    for field in ('publisher', 'name', 'date'):
        if not payload.get(field):
            return None, (jsonify({'error': f'Missing field: {field}'}), 400)

    cost = payload.get('Cost', payload.get('cost'))
    if cost is None:
        return None, (jsonify({'error': 'Missing field: cost'}), 400)
    try:
        cost = float(cost)
    except (TypeError, ValueError):
        return None, (jsonify({'error': 'Invalid cost'}), 400)

    try:
        date.fromisoformat(payload['date'])
    except (TypeError, ValueError):
        return None, (jsonify({'error': 'Invalid date format'}), 400)

    return {
        'publisher': str(payload['publisher']).strip(),
        'name': str(payload['name']).strip(),
        'date': payload['date'],
        'cost': cost,
        'edition': (payload.get('edition') or 'Standard edition').strip(),
        'genre': (payload.get('genre') or 'General').strip(),
    }, None


init_db()


# -------------------- Auth & User Management Routes --------------------

@app.route('/register', methods=['POST'])
def register():
    data = request.get_json(silent=True) or {}
    username = (data.get('username') or '').strip()
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    if not username or not email or not password:
        return jsonify({'error': 'Username, email, and password are required'}), 400

    if User.query.filter(or_(User.username == username, User.email == email)).first():
        return jsonify({'error': 'Username or email already exists'}), 409

    user = User(username=username, email=email, role='member')
    user.set_password(password)
    token = user.generate_token()
    db.session.add(user)
    db.session.commit()

    return jsonify({'token': token, 'user': user.to_dict()}), 201


@app.route('/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    username = (data.get('username') or '').strip()
    password = data.get('password') or ''

    user = User.query.filter(or_(User.username == username, User.email == username)).first()
    if not user or not user.check_password(password):
        return jsonify({'error': 'Invalid credentials'}), 401

    token = user.generate_token()
    db.session.commit()
    return jsonify({'token': token, 'user': user.to_dict()})


@app.route('/logout', methods=['POST'])
@login_required
def logout():
    g.current_user.token = None
    g.current_user.token_expiry = None
    db.session.commit()
    return jsonify({'message': 'Logged out successfully'})


@app.route('/me', methods=['GET'])
@login_required
def current_user_info():
    return jsonify(g.current_user.to_dict())


@app.route('/users', methods=['GET'])
@admin_required
def list_users():
    users = User.query.order_by(User.id.asc()).all()
    return jsonify([u.to_dict() for u in users])


@app.route('/users/<int:user_id>/role', methods=['PUT'])
@admin_required
def update_user_role(user_id):
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404
    data = request.get_json(silent=True) or {}
    new_role = data.get('role')
    if new_role not in ('admin', 'member'):
        return jsonify({'error': 'Role must be admin or member'}), 400
    user.role = new_role
    db.session.commit()
    return jsonify(user.to_dict())


@app.route('/users/<int:user_id>', methods=['DELETE'])
@admin_required
def delete_user(user_id):
    if user_id == g.current_user.id:
        return jsonify({'error': 'Cannot delete your own account'}), 400
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404
    db.session.delete(user)
    db.session.commit()
    return jsonify({'message': 'User deleted successfully'})


# -------------------- Book CRUD + Search & Filter Routes --------------------

@app.route('/', methods=['GET'])
def get_books():
    query = Book.query

    search = (request.args.get('search') or '').strip()
    genre = (request.args.get('genre') or '').strip()
    min_cost = request.args.get('min_cost')
    max_cost = request.args.get('max_cost')

    if search:
        pattern = f'%{search}%'
        query = query.filter(
            or_(
                Book.name.ilike(pattern),
                Book.publisher.ilike(pattern),
                Book.edition.ilike(pattern),
                Book.genre.ilike(pattern),
            )
        )

    if genre and genre.lower() != 'all':
        query = query.filter(Book.genre.ilike(genre))

    if min_cost:
        try:
            query = query.filter(Book.cost >= float(min_cost))
        except ValueError:
            pass

    if max_cost:
        try:
            query = query.filter(Book.cost <= float(max_cost))
        except ValueError:
            pass

    books = query.order_by(Book.id.desc()).all()
    return jsonify([b.to_dict() for b in books])


@app.route('/create', methods=['POST'])
@login_required
def create_books():
    data, error = validate_book_payload(request.get_json(silent=True))
    if error:
        return error

    book = Book(**data, created_by=g.current_user.id)
    db.session.add(book)
    db.session.commit()
    return jsonify(book.to_dict()), 201


@app.route('/update/<int:id>', methods=['PUT'])
@login_required
def update_book(id):
    data, error = validate_book_payload(request.get_json(silent=True))
    if error:
        return error

    book = db.session.get(Book, id)
    if not book:
        return jsonify({'error': 'Book not found'}), 404

    for key, val in data.items():
        setattr(book, key, val)
    db.session.commit()
    return jsonify(book.to_dict())


@app.route('/delete/<int:id>', methods=['DELETE'])
@login_required
def delete_book(id):
    book = db.session.get(Book, id)
    if not book:
        return jsonify({'error': 'Book not found'}), 404

    db.session.delete(book)
    db.session.commit()
    return jsonify({'result': 'Book deleted', 'message': 'Book deleted successfully'})


@app.route('/health', methods=['GET'])
def health_check():
    try:
        db.session.execute(text('SELECT 1'))
        return jsonify({'status': 'healthy'})
    except Exception:
        return jsonify({'status': 'unhealthy'}), 503


@app.errorhandler(404)
def handle_not_found(error):
    return jsonify({'error': 'Resource not found'}), 404


@app.errorhandler(405)
def handle_method_not_allowed(error):
    return jsonify({'error': 'Method not allowed'}), 405


@app.errorhandler(Exception)
def handle_server_error(error):
    return jsonify({'error': 'Internal server error'}), 500


if __name__ == '__main__':
    init_db()
    app.run(debug=True, port=5001)