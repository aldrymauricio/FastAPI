// ==========================================================
//  Frontend consumidor de la API FastAPI (JWT + CRUD Movies)
// ==========================================================

// URL por defecto de la API. Cámbiala por la URL de Render/Railway
// o configúrala desde la barra superior (se guarda en localStorage).
const DEFAULT_API_URL = 'http://127.0.0.1:8000';

const $ = (id) => document.getElementById(id);

let API_URL = localStorage.getItem('apiUrl') || DEFAULT_API_URL;
let token = localStorage.getItem('token');

// ---------------- Utilidades ----------------
function showToast(msg, isError = false) {
    const t = $('toast');
    t.textContent = msg;
    t.className = 'toast' + (isError ? ' error' : '');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.add('hidden'), 3500);
}

function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

function formatError(data, status) {
    if (!data) return `Error ${status}`;
    if (typeof data.detail === 'string') return data.detail;
    if (Array.isArray(data.detail)) {
        return data.detail.map(d => `${d.loc?.slice(-1)[0]}: ${d.msg}`).join(' | ');
    }
    return data.message || `Error ${status}`;
}

// Petición genérica: añade el header Authorization: Bearer <token>
async function api(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${API_URL}${path}`, { ...options, headers });
    let data = null;
    try { data = await res.json(); } catch { /* sin cuerpo */ }

    if (res.status === 401 || res.status === 403) {
        if (path !== '/login') {
            logout();
            throw new Error('Sesión inválida o expirada. Inicia sesión de nuevo.');
        }
    }
    if (!res.ok) throw new Error(formatError(data, res.status));
    return data;
}

// ---------------- Configuración API ----------------
function renderApiConfig() {
    $('apiUrl').value = API_URL;
    $('docsLink').href = `${API_URL}/docs`;
}

$('saveApiBtn').addEventListener('click', () => {
    API_URL = $('apiUrl').value.trim().replace(/\/+$/, '') || DEFAULT_API_URL;
    localStorage.setItem('apiUrl', API_URL);
    renderApiConfig();
    showToast(`API configurada: ${API_URL}`);
});

// ---------------- Autenticación ----------------
$('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('email').value.trim();
    const password = $('password').value;
    try {
        const jwt = await api('/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        if (!jwt || typeof jwt !== 'string') throw new Error('Credenciales incorrectas');
        token = jwt;
        localStorage.setItem('token', token);
        localStorage.setItem('email', email);
        showToast('¡Bienvenido! Token JWT obtenido');
        showApp();
    } catch (err) {
        showToast(err.message === 'Failed to fetch'
            ? 'No se pudo conectar con la API (¿URL correcta / CORS?)'
            : err.message, true);
    }
});

function logout() {
    token = null;
    localStorage.removeItem('token');
    localStorage.removeItem('email');
    $('appSection').classList.add('hidden');
    $('loginSection').classList.remove('hidden');
}

$('logoutBtn').addEventListener('click', () => {
    logout();
    showToast('Sesión cerrada');
});

function showApp() {
    $('loginSection').classList.add('hidden');
    $('appSection').classList.remove('hidden');
    $('userEmail').textContent = localStorage.getItem('email') || '';
    $('tokenView').textContent = token;
    loadMovies();
}

// ---------------- CRUD ----------------
function renderMovies(movies) {
    const body = $('moviesBody');
    if (!movies.length) {
        body.innerHTML = '<tr><td colspan="7" class="empty">No hay películas registradas</td></tr>';
        return;
    }
    body.innerHTML = movies.map(m => `
        <tr>
            <td>${m.id}</td>
            <td>${escapeHtml(m.title)}</td>
            <td>${escapeHtml(m.overview)}</td>
            <td>${m.year}</td>
            <td>⭐ ${m.rating}</td>
            <td>${escapeHtml(m.category)}</td>
            <td class="actions">
                <button class="btn btn-secondary btn-sm" data-edit="${m.id}">Editar</button>
                <button class="btn btn-danger btn-sm" data-delete="${m.id}">Eliminar</button>
            </td>
        </tr>`).join('');
    window._movies = movies;
}

// READ (todas) -> GET /movies (protegido con JWT)
async function loadMovies() {
    try {
        const movies = await api('/movies');
        renderMovies(movies);
    } catch (err) {
        showToast(err.message, true);
    }
}

// READ (una) -> GET /movies/{id}
$('searchBtn').addEventListener('click', async () => {
    const id = $('searchId').value;
    if (!id) return showToast('Escribe un ID', true);
    try {
        const movie = await api(`/movies/${id}`);
        renderMovies([movie]);
    } catch (err) {
        showToast(err.message, true);
    }
});

$('reloadBtn').addEventListener('click', () => {
    $('searchId').value = '';
    loadMovies();
});

// CREATE -> POST /movies   |   UPDATE -> PUT /movies/{id}
$('movieForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('movieId').value;
    const movie = {
        title: $('title').value.trim(),
        overview: $('overview').value.trim(),
        year: parseInt($('year').value, 10),
        rating: parseFloat($('rating').value),
        category: $('category').value.trim()
    };
    try {
        if (id) {
            const r = await api(`/movies/${id}`, { method: 'PUT', body: JSON.stringify({ id: +id, ...movie }) });
            showToast(r.message);
        } else {
            const r = await api('/movies', { method: 'POST', body: JSON.stringify(movie) });
            showToast(r.message);
        }
        resetForm();
        loadMovies();
    } catch (err) {
        showToast(err.message, true);
    }
});

function startEdit(id) {
    const m = (window._movies || []).find(x => x.id === id);
    if (!m) return;
    $('movieId').value = m.id;
    $('title').value = m.title;
    $('overview').value = m.overview;
    $('year').value = m.year;
    $('rating').value = m.rating;
    $('category').value = m.category;
    $('formTitle').textContent = `Editar película #${m.id}`;
    $('submitBtn').textContent = 'Guardar cambios';
    $('cancelEditBtn').classList.remove('hidden');
    $('title').focus();
}

function resetForm() {
    $('movieForm').reset();
    $('movieId').value = '';
    $('year').value = 2023;
    $('formTitle').textContent = 'Nueva película';
    $('submitBtn').textContent = 'Crear';
    $('cancelEditBtn').classList.add('hidden');
}

$('cancelEditBtn').addEventListener('click', resetForm);

// DELETE -> DELETE /movies/{id}
async function deleteMovie(id) {
    if (!confirm(`¿Eliminar la película #${id}?`)) return;
    try {
        const r = await api(`/movies/${id}`, { method: 'DELETE' });
        showToast(r.message);
        loadMovies();
    } catch (err) {
        showToast(err.message, true);
    }
}

$('moviesBody').addEventListener('click', (e) => {
    const edit = e.target.dataset.edit;
    const del = e.target.dataset.delete;
    if (edit) startEdit(+edit);
    if (del) deleteMovie(+del);
});

// ---------------- Inicio ----------------
renderApiConfig();
if (token) showApp();
