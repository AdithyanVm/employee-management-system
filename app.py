import os
import sqlite3

from flask import Flask, jsonify, render_template, request, g


BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DATABASE = os.path.join(BASE_DIR, "employees.db")


app = Flask(__name__)


def get_db():
    # Open one SQLite connection per request and reuse it through Flask's g object.
    if "db" not in g:
        g.db = sqlite3.connect(DATABASE)
        g.db.row_factory = sqlite3.Row
    return g.db


@app.teardown_appcontext
def close_db(error):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db():
    conn = sqlite3.connect(DATABASE)
    try:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS employees (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE COLLATE NOCASE,
                department TEXT NOT NULL,
                salary REAL NOT NULL,
                status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE'))
            )
            """
        )
        conn.commit()
    finally:
        conn.close()


init_db()


def row_to_dict(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "department": row["department"],
        "salary": row["salary"],
        "status": row["status"],
    }


def validate_employee_payload(data, require_all_fields=True):
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    department = (data.get("department") or "").strip()
    salary = data.get("salary")

    if require_all_fields and (not name or not email or not department or salary in (None, "")):
        return None, "All fields are required."

    try:
        salary_value = float(salary)
    except (TypeError, ValueError):
        return None, "Salary must be a valid number."

    if salary_value < 0:
        return None, "Salary cannot be negative."

    return {
        "name": name,
        "email": email,
        "department": department,
        "salary": salary_value,
    }, None


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/employees", methods=["GET"])
def get_employees():
    db = get_db()
    rows = db.execute(
        "SELECT id, name, email, department, salary, status FROM employees WHERE status = 'ACTIVE' ORDER BY id DESC"
    ).fetchall()
    return jsonify({"success": True, "employees": [row_to_dict(row) for row in rows]})


@app.route("/employee/<int:employee_id>", methods=["GET"])
def get_employee(employee_id):
    db = get_db()
    row = db.execute(
        "SELECT id, name, email, department, salary, status FROM employees WHERE id = ?",
        (employee_id,),
    ).fetchone()

    if row is None:
        return jsonify({"success": False, "message": "Employee not found."}), 404

    return jsonify({"success": True, "employee": row_to_dict(row)})


@app.route("/add_employee", methods=["POST"])
def add_employee():
    data = request.get_json(silent=True) or {}
    employee, error = validate_employee_payload(data)
    if error:
        return jsonify({"success": False, "message": error}), 400

    db = get_db()
    existing = db.execute(
        "SELECT id FROM employees WHERE email = ?",
        (employee["email"],),
    ).fetchone()
    if existing:
        return jsonify({"success": False, "message": "Email already exists."}), 400

    try:
        cursor = db.execute(
            "INSERT INTO employees (name, email, department, salary, status) VALUES (?, ?, ?, ?, 'ACTIVE')",
            (employee["name"], employee["email"], employee["department"], employee["salary"]),
        )
        db.commit()
    except sqlite3.IntegrityError:
        return jsonify({"success": False, "message": "Email already exists."}), 400

    new_employee = db.execute(
        "SELECT id, name, email, department, salary, status FROM employees WHERE id = ?",
        (cursor.lastrowid,),
    ).fetchone()

    return jsonify({"success": True, "message": "Employee added successfully.", "employee": row_to_dict(new_employee)}), 201


@app.route("/update_employee/<int:employee_id>", methods=["PUT"])
def update_employee(employee_id):
    data = request.get_json(silent=True) or {}
    employee, error = validate_employee_payload(data)
    if error:
        return jsonify({"success": False, "message": error}), 400

    db = get_db()
    current = db.execute("SELECT id FROM employees WHERE id = ?", (employee_id,)).fetchone()
    if current is None:
        return jsonify({"success": False, "message": "Employee not found."}), 404

    email_owner = db.execute(
        "SELECT id FROM employees WHERE email = ? AND id != ?",
        (employee["email"], employee_id),
    ).fetchone()
    if email_owner:
        return jsonify({"success": False, "message": "Email already exists."}), 400

    db.execute(
        """
        UPDATE employees
        SET name = ?, email = ?, department = ?, salary = ?
        WHERE id = ?
        """,
        (employee["name"], employee["email"], employee["department"], employee["salary"], employee_id),
    )
    db.commit()

    updated_employee = db.execute(
        "SELECT id, name, email, department, salary, status FROM employees WHERE id = ?",
        (employee_id,),
    ).fetchone()

    return jsonify({"success": True, "message": "Employee updated successfully.", "employee": row_to_dict(updated_employee)})


@app.route("/delete_employee/<int:employee_id>", methods=["DELETE"])
def delete_employee(employee_id):
    db = get_db()
    row = db.execute("SELECT id FROM employees WHERE id = ?", (employee_id,)).fetchone()
    if row is None:
        return jsonify({"success": False, "message": "Employee not found."}), 404

    db.execute("UPDATE employees SET status = 'INACTIVE' WHERE id = ?", (employee_id,))
    db.commit()

    return jsonify({"success": True, "message": "Employee marked as inactive."})


@app.route("/reactivate_employee/<int:employee_id>", methods=["PUT"])
def reactivate_employee(employee_id):
    db = get_db()
    row = db.execute(
        "SELECT id, name, email, department, salary, status FROM employees WHERE id = ?",
        (employee_id,),
    ).fetchone()
    if row is None:
        return jsonify({"success": False, "message": "Employee not found."}), 404

    if row["status"] == "ACTIVE":
        return jsonify({"success": True, "message": "Employee is already active.", "employee": row_to_dict(row)})

    db.execute("UPDATE employees SET status = 'ACTIVE' WHERE id = ?", (employee_id,))
    db.commit()

    updated_row = db.execute(
        "SELECT id, name, email, department, salary, status FROM employees WHERE id = ?",
        (employee_id,),
    ).fetchone()

    return jsonify({"success": True, "message": "Employee reactivated successfully.", "employee": row_to_dict(updated_row)})


if __name__ == "__main__":
    app.run(debug=True)