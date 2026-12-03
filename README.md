# 🎬 FastAPI Movies – API + Frontend

API REST construida con **FastAPI**, **SQLAlchemy (SQLite)** y autenticación **JWT**, más un frontend en **HTML/CSS/JavaScript** que la consume (login + CRUD de películas).

## Estructura

```
├── main.py            # API FastAPI (endpoints, JWT, CORS)
├── user_jwt.py        # Creación / validación de tokens JWT
├── bd/database.py     # Conexión SQLite con SQLAlchemy
├── models/movie.py    # Modelo ORM Movie
├── requirements.txt   # Dependencias
├── render.yaml        # Configuración de despliegue en Render
└── frontend/          # Interfaz web (index.html, styles.css, app.js)
```

## Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/login` | Devuelve un token JWT |
| GET | `/movies` | Lista películas (requiere `Bearer` token) |
| GET | `/movies/{id}` | Obtiene una película |
| POST | `/movies` | Crea una película |
| PUT | `/movies/{id}` | Actualiza una película |
| DELETE | `/movies/{id}` | Elimina una película |

## Ejecutar en local

```bash
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
uvicorn main:app --reload
```

Documentación interactiva: http://127.0.0.1:8000/docs

Frontend: abre `frontend/index.html` en el navegador (o `python -m http.server 5500 -d frontend`) y configura la URL de la API en la barra superior.

## Despliegue en Render

1. En https://render.com → **New → Web Service** → conecta este repositorio.
2. Build command: `pip install -r requirements.txt`
3. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Verifica `https://<tu-servicio>.onrender.com/docs`.

(También puedes usar **New → Blueprint**, que lee `render.yaml` automáticamente.)

El frontend puede publicarse como **Static Site** en Render (Publish directory: `frontend`) o abrirse localmente; CORS está habilitado en la API.
