import os
from datetime import datetime, timezone
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from werkzeug.utils import secure_filename

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

app = Flask(__name__)
CORS(app)
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///" + os.path.join(BASE_DIR, "roadcare.db")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["UPLOAD_FOLDER"] = UPLOAD_DIR
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024
db = SQLAlchemy(app)

ADMIN_KEY = os.getenv("ADMIN_KEY", "change-this-demo-key")
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}

class Report(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(120), nullable=False)
    description = db.Column(db.Text, nullable=False)
    location = db.Column(db.String(250), nullable=False)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    severity = db.Column(db.String(20), default="Medium")
    status = db.Column(db.String(30), default="Reported")
    photo = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id, "title": self.title, "description": self.description,
            "location": self.location, "latitude": self.latitude, "longitude": self.longitude,
            "severity": self.severity, "status": self.status, "photo": self.photo,
            "created_at": self.created_at.isoformat()
        }

with app.app_context():
    db.create_all()

@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "message": "RoadCare API is running"})

@app.get("/api/reports")
def get_reports():
    reports = Report.query.order_by(Report.created_at.desc()).all()
    return jsonify([r.to_dict() for r in reports])

@app.post("/api/reports")
def create_report():
    title = request.form.get("title", "").strip()
    description = request.form.get("description", "").strip()
    location = request.form.get("location", "").strip()
    if not title or not description or not location:
        return jsonify({"error": "Title, description and location are required."}), 400

    photo_name = None
    photo = request.files.get("photo")
    if photo and photo.filename:
        safe_name = secure_filename(photo.filename)
        ext = safe_name.rsplit(".", 1)[-1].lower() if "." in safe_name else ""
        if ext not in ALLOWED_EXTENSIONS:
            return jsonify({"error": "Photo must be PNG, JPG, JPEG or WEBP."}), 400
        photo_name = f"{datetime.now().timestamp()}_{safe_name}"
        photo.save(os.path.join(UPLOAD_DIR, photo_name))

    def number_or_none(value):
        try:
            return float(value) if value not in (None, "") else None
        except ValueError:
            return None

    report = Report(
        title=title, description=description, location=location,
        latitude=number_or_none(request.form.get("latitude")),
        longitude=number_or_none(request.form.get("longitude")),
        severity=request.form.get("severity", "Medium"),
        photo=photo_name
    )
    db.session.add(report)
    db.session.commit()
    return jsonify(report.to_dict()), 201

@app.patch("/api/reports/<int:report_id>/status")
def update_status(report_id):
    if request.headers.get("X-Admin-Key") != ADMIN_KEY:
        return jsonify({"error": "Invalid admin key."}), 401
    report = db.session.get(Report, report_id)
    if not report:
        return jsonify({"error": "Report not found."}), 404
    status = (request.json or {}).get("status")
    if status not in {"Reported", "Acknowledged", "In Progress", "Resolved"}:
        return jsonify({"error": "Invalid status."}), 400
    report.status = status
    db.session.commit()
    return jsonify(report.to_dict())

@app.get("/uploads/<path:filename>")
def uploaded_file(filename):
    return send_from_directory(UPLOAD_DIR, filename)

@app.errorhandler(413)
def too_large(_):
    return jsonify({"error": "Photo is too large. Maximum size is 5 MB."}), 413

if __name__ == "__main__":
    app.run(debug=True, port=5000)
