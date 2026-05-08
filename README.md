# Employee Management System

A simple full stack employee management app built with Flask, SQLite, HTML, CSS, and JavaScript.

## Features

- Add employee
- Fetch employee by ID
- List all active employees
# Employee Management System

This is a beginner-friendly full-stack Employee Management System built with Python Flask, SQLite, and a plain HTML/CSS/JavaScript frontend.

## Features

- Add employee (with unique email validation)
- View single employee by ID
- List active employees only
- Update employee details
- Soft delete (mark employee as `INACTIVE`)
- Reactivate soft-deleted employees

## Tech Stack

- Backend: Flask (Python)
- Database: SQLite (file-based)
- Frontend: HTML, CSS, vanilla JavaScript

## Project Files

Main files to know:

- `app.py` — Flask application (exposes REST endpoints). The Flask app object is named `app`.
- `employees.db` — SQLite database file (auto-created). This file is ignored by `.gitignore` by default.
- `templates/index.html` — Frontend page served by Flask.
- `static/` — CSS and JS for the frontend.
- `requirements.txt` — Python dependencies used for deployment.
- `Procfile` — Startup command for platforms like Render/Heroku.

## Run Locally

1. Create and activate a Python virtual environment:

```bash
python -m venv venv
# Windows
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate
```

2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Start the development server (not for production):

```bash
python app.py
```

4. Open the app in your browser:

```
http://127.0.0.1:5000
```

## Deployment Notes (Render / Heroku style)

- This project is compatible with Render and Heroku-style deployments using `gunicorn`.
- The `Procfile` contains:

```
web: gunicorn app:app
```

- On Render, create a new Web Service, point it to this repository, set the build command to `pip install -r requirements.txt`, and use the start command `gunicorn app:app` (Render will also detect `requirements.txt`).
- Important: SQLite is file-based; for production use consider a managed database (Postgres) because many hosts have ephemeral file systems or require external DBs for persistence.

## CRUD Endpoints (brief)

- `GET /` — Serve the frontend page
- `GET /employees` — Return JSON list of ACTIVE employees
- `GET /employee/<id>` — Return JSON for a single employee
- `POST /add_employee` — Add a new employee (expects JSON)
- `PUT /update_employee/<id>` — Update an employee (expects JSON)
- `DELETE /delete_employee/<id>` — Soft delete (sets `status='INACTIVE'`)
- `PUT /reactivate_employee/<id>` — Reactivate a soft-deleted employee

### Notes on behaviour

- Emails are unique (case-insensitive) — duplicate emails are rejected.
- Soft delete keeps the row in the database but changes the `status`, so data is retained for audits.

## Compatibility Checks

- The Flask app object is named `app` in `app.py`, and the main file is `app.py`, which makes the project compatible with `gunicorn` and Render-style deployments.

## Security & Next Steps

- For production, move from SQLite to a managed database (Postgres), add environment-based configuration, and secure the app (authentication) if required.

---

If you want, I can also add a small `Dockerfile` or example Render settings to make deployment steps even easier.