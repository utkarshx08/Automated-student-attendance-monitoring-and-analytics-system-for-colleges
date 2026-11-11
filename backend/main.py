from fastapi import FastAPI, HTTPException, Depends, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import base64
import numpy as np
from typing import List, Optional
from datetime import datetime, timedelta
import cv2
import insightface
# pyrefly: ignore [missing-import]
from insightface.app import FaceAnalysis
from sqlalchemy import create_engine, Column, Integer, String, DateTime, Float, ForeignKey, Text, extract
from sqlalchemy.orm import sessionmaker, declarative_base, relationship, Session
from io import BytesIO


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

face_app = FaceAnalysis(name="buffalo_l", providers=["CPUExecutionProvider"])
face_app.prepare(ctx_id=0)

# Database setup
DATABASE_URL = "mysql+pymysql://root:1405@localhost/attendance_db"
engine = create_engine(DATABASE_URL, echo=True, future=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Dependency for DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Models
class Teacher(Base):
    __tablename__ = "teachers"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(128))
    email = Column(String(128), unique=True)
    username = Column(String(64), unique=True)
    password = Column(String(128))

class Student(Base):
    __tablename__ = "students"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(128))
    email = Column(String(128), unique=True)
    username = Column(String(64), unique=True)
    password = Column(String(128))
    course = Column(String(64))
    semester = Column(String(32))
    face_data = Column(Text, nullable=True)  # path to face embedding file

class Admin(Base):
    __tablename__ = "admins"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(128))
    email = Column(String(128), unique=True)
    username = Column(String(64), unique=True)
    password = Column(String(128))

class Subject(Base):
    __tablename__ = "subjects"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(128))
    code = Column(String(32))
    teacher_id = Column(Integer, ForeignKey("teachers.id"))
    teacher = relationship("Teacher")

class Attendance(Base):
    __tablename__ = "attendance"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"))
    subject_id = Column(Integer, ForeignKey("subjects.id"))
    class_time = Column(String(32))
    timestamp = Column(DateTime, default=datetime.utcnow)
    status = Column(String(16))
    confidence = Column(Float, nullable=True)
    student = relationship("Student")
    subject = relationship("Subject")


class LeaveRequestModel(Base):
    __tablename__ = "leave_requests"
    id = Column(Integer, primary_key=True, index=True)
    teacher_id = Column(Integer, ForeignKey("teachers.id"))
    timetable_entry_id = Column(Integer)
    date = Column(String(32))  # ISO yyyy-mm-dd
    replacement_teacher_id = Column(Integer, nullable=True)
    auto_assigned = Column(Integer, default=0)  # 0/1
    status = Column(String(32), default="open")  # open/resolved/rejected
    created_at = Column(DateTime, default=datetime.utcnow)


class SubstitutionModel(Base):
    __tablename__ = "substitutions"
    id = Column(Integer, primary_key=True, index=True)
    timetable_entry_id = Column(Integer)
    date = Column(String(32))
    replacement_teacher_id = Column(Integer)
    original_teacher_id = Column(Integer)

class FaceEmbedding(Base):
    __tablename__ = "face_embeddings"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"))
    embedding_path = Column(String(256))
    student = relationship("Student")

# Create tables
Base.metadata.create_all(bind=engine)


class RegisterRequest(BaseModel):
    images: List[str]


@app.post("/api/students/register")
def register_student(student: dict, db: Session = Depends(get_db)):
    # Register a new student
    new_student = Student(
        name=student.get("name"),
        email=student.get("email"),
        username=student.get("username"),
        password=student.get("password"),
        course=student.get("course"),
        semester=student.get("semester"),
    )
    db.add(new_student)
    db.commit()
    db.refresh(new_student)
    return {"status": "success", "student_id": new_student.id}


@app.post("/api/students/{student_id}/register")
def register(student_id: str, req: RegisterRequest, db: Session = Depends(get_db)):
    os.makedirs(f"students/{student_id}/images", exist_ok=True)
    embeddings = []
    for idx, img_b64 in enumerate(req.images):
        img_data = base64.b64decode(img_b64.split(",")[1])
        img_path = f"students/{student_id}/images/pose_{idx+1}.jpg"
        with open(img_path, "wb") as f:
            f.write(img_data)
        img_arr = np.frombuffer(img_data, np.uint8)
        img = cv2.imdecode(img_arr, cv2.IMREAD_COLOR)
        faces = face_app.get(img)
        if not faces:
            raise HTTPException(status_code=400, detail=f"No face found in pose {idx+1}")
        embeddings.append(faces[0].embedding)
    emb_path = f"students/{student_id}/embeddings.npy"
    np.save(emb_path, np.array(embeddings))
    # Save embedding path in DB
    db.add(FaceEmbedding(student_id=student_id, embedding_path=emb_path))
    db.commit()
    return {"status": "success", "embeddings_saved": len(embeddings)}


class RecognizeRequest(BaseModel):
    image: str
    subject_name: str
    class_time: str


@app.post("/api/attendance/recognize")
def recognize(req: RecognizeRequest):
    img_data = base64.b64decode(req.image.split(",")[1])
    img_arr = np.frombuffer(img_data, np.uint8)
    img = cv2.imdecode(img_arr, cv2.IMREAD_COLOR)
    faces = face_app.get(img)
    if not faces:
        return {"match": False}
    embedding = faces[0].embedding
    best_match = None
    best_score = 0.0
    for student_id in os.listdir("students"):
        emb_path = f"students/{student_id}/embeddings.npy"
        if not os.path.exists(emb_path):
            continue
        known_embs = np.load(emb_path)
        # Compute cosine similarity
        sims = np.dot(known_embs, embedding) / (np.linalg.norm(known_embs, axis=1) * np.linalg.norm(embedding) + 1e-8)
        score = np.max(sims)
        if score > best_score:
            best_score = score
            best_match = student_id
    threshold = 0.4  # InsightFace cosine similarity threshold (adjust as needed)
    if best_score > threshold:
        os.makedirs("attendance", exist_ok=True)
        record = {
            "student_id": best_match,
            "subject_name": req.subject_name,
            "class_time": req.class_time,
            "timestamp": datetime.now().isoformat(),
            "confidence": float(best_score),
        }
        with open(f"attendance/{best_match}_{req.subject_name}_{req.class_time}.json", "w") as f:
            import json
            json.dump(record, f)
        return {
            "match": True,
            "student_id": best_match,
            "confidence": float(best_score),
        }
    return {"match": False}


# TEACHER CRUD
from fastapi import Query

class TeacherCreate(BaseModel):
    name: str
    email: str
    username: str
    password: str

@app.post("/api/teachers/")
def create_teacher(teacher: TeacherCreate, db: Session = Depends(get_db)):
    new_teacher = Teacher(**teacher.dict())
    db.add(new_teacher)
    db.commit()
    db.refresh(new_teacher)
    return new_teacher


# Leave request endpoints
class LeaveCreate(BaseModel):
    teacher_id: int
    timetable_entry_id: int
    date: str
    replacement_teacher_id: int | None = None


@app.post("/api/leaves/")
def create_leave(req: LeaveCreate, db: Session = Depends(get_db)):
    # auto-assign if replacement not provided
    assigned = req.replacement_teacher_id
    auto_assigned = 0
    if not assigned:
        # pick any other teacher
        cand = db.query(Teacher).filter(Teacher.id != req.teacher_id).first()
        if cand:
            assigned = cand.id
            auto_assigned = 1

    lr = LeaveRequestModel(
        teacher_id=req.teacher_id,
        timetable_entry_id=req.timetable_entry_id,
        date=req.date,
        replacement_teacher_id=assigned,
        auto_assigned=auto_assigned,
        status="open",
    )
    db.add(lr)
    db.commit()
    db.refresh(lr)
    return lr


@app.get("/api/leaves/")
def list_leaves(status: str | None = None, db: Session = Depends(get_db)):
    q = db.query(LeaveRequestModel)
    if status:
        q = q.filter(LeaveRequestModel.status == status)
    return q.all()


@app.put("/api/leaves/{leave_id}/resolve")
def resolve_leave(leave_id: int, replacement_teacher_id: int | None = None, db: Session = Depends(get_db)):
    lr = db.query(LeaveRequestModel).filter(LeaveRequestModel.id == leave_id).first()
    if not lr:
        raise HTTPException(status_code=404, detail="Leave request not found")
    assigned = replacement_teacher_id or lr.replacement_teacher_id
    if assigned:
        sub = SubstitutionModel(timetable_entry_id=lr.timetable_entry_id, date=lr.date, replacement_teacher_id=assigned, original_teacher_id=lr.teacher_id)
        db.add(sub)
    lr.replacement_teacher_id = assigned
    lr.status = "resolved"
    db.commit()
    db.refresh(lr)
    return lr


@app.put("/api/leaves/{leave_id}/reject")
def reject_leave(leave_id: int, db: Session = Depends(get_db)):
    lr = db.query(LeaveRequestModel).filter(LeaveRequestModel.id == leave_id).first()
    if not lr:
        raise HTTPException(status_code=404, detail="Leave request not found")
    lr.status = "rejected"
    db.commit()
    db.refresh(lr)
    return lr

@app.get("/api/teachers/")
def get_teachers(db: Session = Depends(get_db)):
    return db.query(Teacher).all()


@app.get("/api/students/")
def get_students(db: Session = Depends(get_db)):
    """Return all students from the database."""
    return db.query(Student).all()


@app.post("/api/seed-demo-students")
def seed_demo_students(db: Session = Depends(get_db)):
    """Create demo student records (if missing): sakshamjain, rohain, anirduh, varun"""
    demo_names = [
        ("Saksham Jain", "sakshamjain"),
        ("Rohain", "rohain"),
        ("Anirduh", "anirduh"),
        ("Varun", "varun"),
    ]
    created = []
    for display_name, uname in demo_names:
        existing = db.query(Student).filter(Student.username == uname).first()
        if not existing:
            new_s = Student(name=display_name, email=f"{uname}@example.com", username=uname, password=uname, course="BIT", semester="First")
            db.add(new_s)
            db.commit()
            db.refresh(new_s)
            created.append({"id": new_s.id, "username": new_s.username, "name": new_s.name})

    return {"created": created, "count": len(created)}

@app.get("/api/teachers/{teacher_id}")
def get_teacher(teacher_id: int, db: Session = Depends(get_db)):
    teacher = db.query(Teacher).filter(Teacher.id == teacher_id).first()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return teacher

@app.delete("/api/teachers/{teacher_id}")
def delete_teacher(teacher_id: int, db: Session = Depends(get_db)):
    teacher = db.query(Teacher).filter(Teacher.id == teacher_id).first()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    db.delete(teacher)
    db.commit()
    return {"status": "deleted"}

# ADMIN CRUD
class AdminCreate(BaseModel):
    name: str
    email: str
    username: str
    password: str

@app.post("/api/admins/")
def create_admin(admin: AdminCreate, db: Session = Depends(get_db)):
    new_admin = Admin(**admin.dict())
    db.add(new_admin)
    db.commit()
    db.refresh(new_admin)
    return new_admin

@app.get("/api/admins/")
def get_admins(db: Session = Depends(get_db)):
    return db.query(Admin).all()

# SUBJECT CRUD
class SubjectCreate(BaseModel):
    name: str
    code: str
    teacher_id: int

@app.post("/api/subjects/")
def create_subject(subject: SubjectCreate, db: Session = Depends(get_db)):
    new_subject = Subject(**subject.dict())
    db.add(new_subject)
    db.commit()
    db.refresh(new_subject)
    return new_subject

@app.get("/api/subjects/")
def get_subjects(db: Session = Depends(get_db)):
    return db.query(Subject).all()

# ATTENDANCE CRUD
class AttendanceCreate(BaseModel):
    student_id: int
    subject_id: int
    class_time: str
    status: str
    confidence: float = None

@app.post("/api/attendance/")
def create_attendance(att: AttendanceCreate, db: Session = Depends(get_db)):
    new_att = Attendance(**att.dict())
    db.add(new_att)
    db.commit()
    db.refresh(new_att)
    return new_att

@app.get("/api/attendance/")
def get_attendance(db: Session = Depends(get_db)):
    return db.query(Attendance).all()


@app.post("/api/seed-demo")
def seed_demo(db: Session = Depends(get_db)):
    # Simple idempotent seeding: only create records if tables are empty
    created = {"teachers": 0, "students": 0, "subjects": 0, "attendance": 0}

    if db.query(Teacher).count() == 0:
        demo_teachers = [
            Teacher(name="John Smith", email="john@example.com", username="johnsmith", password="pass"),
            Teacher(name="Sarah Johnson", email="sarah@example.com", username="sarahj", password="pass"),
            Teacher(name="Mike Wilson", email="mike@example.com", username="mikew", password="pass"),
        ]
        db.add_all(demo_teachers)
        db.commit()
        created["teachers"] = len(demo_teachers)

    if db.query(Student).count() == 0:
        demo_students = [
            Student(name="Manoj Raj", email="manoj@example.com", username="manoj", password="s1", course="BIT", semester="First"),
            Student(name="Mario Dil", email="mario@example.com", username="mario", password="s2", course="BIT", semester="First"),
            Student(name="Kiara Advani", email="kiara@example.com", username="kiara", password="s3", course="BIT", semester="Second"),
            # Add Anuj Kumar demo student for testing low attendance
            Student(name="Anuj Kumar", email="anuj@example.com", username="anuj", password="anuj", course="BIT", semester="First"),
        ]
        db.add_all(demo_students)
        db.commit()
        created["students"] = len(demo_students)

    # Ensure specific demo students exist (create if missing)
    demo_names = [
        ("Saksham Jain", "sakshamjain"),
        ("Rohain", "rohain"),
        ("Anirduh", "anirduh"),
        ("Varun", "varun"),
    ]
    for display_name, uname in demo_names:
        existing = db.query(Student).filter(Student.username == uname).first()
        if not existing:
            new_s = Student(name=display_name, email=f"{uname}@example.com", username=uname, password=uname, course="BIT", semester="First")
            db.add(new_s)
            db.commit()
            created.setdefault("students_added_extra", 0)
            created["students_added_extra"] += 1

    if db.query(Subject).count() == 0:
        # pick first two teachers if exist
        t = db.query(Teacher).limit(3).all()
        demo_subjects = [
            Subject(name="Advanced Java", code="CS301", teacher_id=t[0].id if len(t) > 0 else None),
            Subject(name="Data Structures", code="CS201", teacher_id=t[1].id if len(t) > 1 else None),
            Subject(name="Database Management", code="CS401", teacher_id=t[2].id if len(t) > 2 else None),
        ]
        db.add_all(demo_subjects)
        db.commit()
        created["subjects"] = len(demo_subjects)

    # Seed attendance for the last 7 days for each student-subject pair
    students = db.query(Student).all()
    subjects = db.query(Subject).all()
    if students and subjects:
        today = datetime.utcnow()
        added = 0
        for d in range(7):
            date = (today).strftime("%Y-%m-%d")
            for s in students:
                for sub in subjects:
                    # Random present/absent
                    import random
                    status = "present" if random.random() < 0.8 else "absent"
                    att = Attendance(student_id=s.id, subject_id=sub.id, class_time="09:00-10:00", timestamp=today, status=status, confidence=1.0)
                    db.add(att)
                    added += 1
            # move to previous day (safe fallback)
            today = today - timedelta(days=1)
        db.commit()
        created["attendance"] = added

    # Ensure Anuj has deterministic attendance records: 11 present, 7 absent across the last 18 days for each subject
    anuj = db.query(Student).filter(Student.username == "anuj").first()
    if anuj:
        # remove any old Anuj attendance to avoid duplicates
        db.query(Attendance).filter(Attendance.student_id == anuj.id).delete()
        db.commit()
        # create 7 records per subject: first 5 present, last 2 absent
        subjects = db.query(Subject).all()
        if subjects:
            today = datetime.utcnow()
            added_anuj = 0
            # Create 18 days of records: first 11 days present, last 7 days absent
            for d in range(18):
                ts = today - timedelta(days=d)
                status = "present" if d < 11 else "absent"
                for sub in subjects:
                    att = Attendance(student_id=anuj.id, subject_id=sub.id, class_time="09:00-10:00", timestamp=ts, status=status, confidence=1.0)
                    db.add(att)
                    added_anuj += 1
            db.commit()
            created.setdefault("anuj_attendance", 0)
            created["anuj_attendance"] = added_anuj

    return {"status": "seeded", "created": created}


# Dependency for DB session

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Helper to query filtered attendance from DB
def query_filtered_attendance(
    db: Session,
    student_id: Optional[int] = None,
    teacher_id: Optional[int] = None,
    subject_id: Optional[int] = None,
    course: Optional[str] = None,
    department: Optional[str] = None,
    semester: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    month: Optional[str] = None,
):
    query = db.query(Attendance).join(Student, Attendance.student_id == Student.id).join(Subject, Attendance.subject_id == Subject.id)

    if student_id:
        query = query.filter(Attendance.student_id == student_id)
    if subject_id:
        query = query.filter(Attendance.subject_id == subject_id)
    if teacher_id:
        query = query.filter(Subject.teacher_id == teacher_id)
    if course:
        query = query.filter(Student.course.ilike(f"%{course}%"))
    if semester:
        query = query.filter(Student.semester.ilike(f"%{semester}%"))
    if date_from:
        try:
            df = datetime.strptime(date_from, "%Y-%m-%d")
            query = query.filter(Attendance.timestamp >= df)
        except ValueError:
            pass
    if date_to:
        try:
            dt = datetime.strptime(date_to, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
            query = query.filter(Attendance.timestamp <= dt)
        except ValueError:
            pass
    if month:
        try:
            if "-" in str(month):
                parts = str(month).split("-")
                y, m = int(parts[0]), int(parts[1])
                query = query.filter(extract('year', Attendance.timestamp) == y, extract('month', Attendance.timestamp) == m)
            else:
                m = int(month)
                query = query.filter(extract('month', Attendance.timestamp) == m)
        except Exception:
            pass

    return query.order_by(Attendance.timestamp.desc()).all()


def generate_pdf_report_bytes(records, student_name="All Students", subject_name="All Subjects", date_range_str="All Time"):
    from reportlab.lib.pagesizes import letter
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib import colors

    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontSize=18,
        leading=22,
        textColor=colors.HexColor('#1E293B'),
        alignment=1,
        fontName='Helvetica-Bold'
    )
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontSize=11,
        leading=14,
        textColor=colors.HexColor('#64748B'),
        alignment=1,
        fontName='Helvetica'
    )
    meta_style = ParagraphStyle(
        'MetaStyle',
        parent=styles['Normal'],
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#334155'),
        fontName='Helvetica'
    )

    elements = []
    elements.append(Paragraph("AUTOMATED STUDENT ATTENDANCE MONITORING SYSTEM", title_style))
    elements.append(Paragraph("Official Attendance Analytics & Summary Report", subtitle_style))
    elements.append(Spacer(1, 10))
    elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#E2E8F0'), spaceAfter=15))

    total = len(records)
    present = sum(1 for r in records if r.status and r.status.lower() == 'present')
    absent = sum(1 for r in records if r.status and r.status.lower() == 'absent')
    late = sum(1 for r in records if r.status and r.status.lower() == 'late')
    pct = round(((present + late * 0.5) / total * 100), 1) if total > 0 else 0.0

    gen_date = datetime.now().strftime("%Y-%m-%d %H:%M")

    meta_data = [
        [Paragraph(f"<b>Student:</b> {student_name}", meta_style), Paragraph(f"<b>Date Range:</b> {date_range_str}", meta_style)],
        [Paragraph(f"<b>Subject:</b> {subject_name}", meta_style), Paragraph(f"<b>Generated On:</b> {gen_date}", meta_style)],
    ]
    meta_table = Table(meta_data, colWidths=[270, 270])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F8FAFC')),
        ('PADDING', (0,0), (-1,-1), 8),
        ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    elements.append(meta_table)
    elements.append(Spacer(1, 12))

    summary_data = [
        ["Total Classes", "Present", "Absent", "Late", "Attendance %"],
        [str(total), str(present), str(absent), str(late), f"{pct}%"]
    ]
    summary_table = Table(summary_data, colWidths=[108, 108, 108, 108, 108])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#1E293B')),
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('FONTSIZE', (0,0), (-1,0), 9),
        ('BOTTOMPADDING', (0,0), (-1,0), 6),
        ('BACKGROUND', (0,1), (-1,1), colors.HexColor('#F1F5F9')),
        ('FONTNAME', (0,1), (-1,1), 'Helvetica-Bold'),
        ('FONTSIZE', (0,1), (-1,1), 11),
        ('TEXTCOLOR', (0,1), (-1,1), colors.HexColor('#0F172A')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
    ]))
    elements.append(summary_table)
    elements.append(Spacer(1, 15))

    table_data = [["Date", "Student ID", "Student Name", "Subject", "Status", "Time", "Teacher"]]
    cell_style = ParagraphStyle('Cell', parent=styles['Normal'], fontSize=8, leading=10, fontName='Helvetica')

    for r in records[:500]:
        t_name = r.subject.teacher.name if (r.subject and r.subject.teacher) else "-"
        s_name = r.student.name if r.student else f"ID: {r.student_id}"
        sub_name = r.subject.name if r.subject else "-"
        d_str = r.timestamp.strftime("%Y-%m-%d") if r.timestamp else "-"
        tm_str = r.class_time or (r.timestamp.strftime("%H:%M") if r.timestamp else "-")
        st_str = (r.status or "").capitalize()

        table_data.append([
            Paragraph(d_str, cell_style),
            Paragraph(str(r.student_id), cell_style),
            Paragraph(s_name, cell_style),
            Paragraph(sub_name, cell_style),
            Paragraph(st_str, cell_style),
            Paragraph(tm_str, cell_style),
            Paragraph(t_name, cell_style),
        ])

    if len(records) == 0:
        table_data.append([Paragraph("No attendance records found.", cell_style), "", "", "", "", "", ""])

    detail_table = Table(table_data, colWidths=[65, 55, 100, 110, 50, 70, 90])
    detail_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#334155')),
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('FONTSIZE', (0,0), (-1,0), 8),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#F8FAFC')]),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
        ('PADDING', (0,0), (-1,-1), 5),
    ]))
    elements.append(detail_table)

    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()


def generate_excel_report_bytes(records, date_range_str="All Time"):
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Attendance Report"
    ws.views.sheetView[0].showGridLines = True

    ws.merge_cells("A1:G1")
    ws["A1"] = "AUTOMATED STUDENT ATTENDANCE MONITORING SYSTEM"
    ws["A1"].font = Font(name="Calibri", size=14, bold=True, color="FFFFFF")
    ws["A1"].fill = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")
    ws["A1"].alignment = Alignment(horizontal="center", vertical="center")

    ws.merge_cells("A2:G2")
    ws["A2"] = f"Attendance Report ({date_range_str}) - Generated on {datetime.now().strftime('%Y-%m-%d %H:%M')}"
    ws["A2"].font = Font(name="Calibri", size=10, italic=True, color="FFFFFF")
    ws["A2"].fill = PatternFill(start_color="334155", end_color="334155", fill_type="solid")
    ws["A2"].alignment = Alignment(horizontal="center", vertical="center")

    headers = ["Date", "Student ID", "Student Name", "Subject", "Status", "Time", "Teacher"]
    ws.append([])
    ws.append(headers)

    header_fill = PatternFill(start_color="475569", end_color="475569", fill_type="solid")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    thin_border = Border(
        left=Side(style='thin', color='CBD5E1'),
        right=Side(style='thin', color='CBD5E1'),
        top=Side(style='thin', color='CBD5E1'),
        bottom=Side(style='thin', color='CBD5E1')
    )

    for col in range(1, 8):
        cell = ws.cell(row=4, column=col)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center")

    row_idx = 5
    total = len(records)
    present, absent, late = 0, 0, 0

    for r in records:
        t_name = r.subject.teacher.name if (r.subject and r.subject.teacher) else "-"
        s_name = r.student.name if r.student else f"ID: {r.student_id}"
        sub_name = r.subject.name if r.subject else "-"
        d_str = r.timestamp.strftime("%Y-%m-%d") if r.timestamp else "-"
        tm_str = r.class_time or (r.timestamp.strftime("%H:%M") if r.timestamp else "-")
        st_str = (r.status or "").capitalize()

        if st_str.lower() == "present":
            present += 1
        elif st_str.lower() == "absent":
            absent += 1
        elif st_str.lower() == "late":
            late += 1

        ws.append([d_str, r.student_id, s_name, sub_name, st_str, tm_str, t_name])

        for col in range(1, 8):
            c = ws.cell(row=row_idx, column=col)
            c.border = thin_border
            c.font = Font(name="Calibri", size=10)
            if col in [1, 2, 5, 6]:
                c.alignment = Alignment(horizontal="center")
        row_idx += 1

    summary_start = row_idx + 1
    pct = round(((present + late * 0.5) / total * 100), 1) if total > 0 else 0.0

    ws.cell(row=summary_start, column=1, value="SUMMARY METRICS").font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    ws.cell(row=summary_start, column=1).fill = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")
    ws.merge_cells(start_row=summary_start, start_column=1, end_row=summary_start, end_column=7)

    summary_metrics = [
        ("Total Classes", total),
        ("Present", present),
        ("Absent", absent),
        ("Late", late),
        ("Attendance Percentage", f"{pct}%")
    ]

    cur_row = summary_start + 1
    for label, val in summary_metrics:
        ws.cell(row=cur_row, column=1, value=label).font = Font(name="Calibri", size=10, bold=True)
        ws.cell(row=cur_row, column=2, value=val).font = Font(name="Calibri", size=10, bold=True)
        ws.cell(row=cur_row, column=1).border = thin_border
        ws.cell(row=cur_row, column=2).border = thin_border
        cur_row += 1

    for col in ws.columns:
        max_len = 0
        col_letter = openpyxl.utils.get_column_letter(col[0].column)
        for cell in col:
            if cell.value and cell.row > 2 and not isinstance(cell, openpyxl.cell.cell.MergedCell):
                max_len = max(max_len, len(str(cell.value)))
        ws.column_dimensions[col_letter].width = max(max_len + 4, 12)

    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    return buffer.getvalue()


# REPORT ENDPOINTS
@app.get("/api/reports/attendance")
def get_attendance_report(
    student_id: Optional[int] = None,
    teacher_id: Optional[int] = None,
    subject_id: Optional[int] = None,
    course: Optional[str] = None,
    department: Optional[str] = None,
    semester: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    month: Optional[str] = None,
    db: Session = Depends(get_db)
):
    records = query_filtered_attendance(db, student_id, teacher_id, subject_id, course, department, semester, date_from, date_to, month)

    total = len(records)
    present = sum(1 for r in records if r.status and r.status.lower() == 'present')
    absent = sum(1 for r in records if r.status and r.status.lower() == 'absent')
    late = sum(1 for r in records if r.status and r.status.lower() == 'late')
    pct = round(((present + late * 0.5) / total * 100), 1) if total > 0 else 0.0

    items = []
    for r in records:
        items.append({
            "id": r.id,
            "date": r.timestamp.strftime("%Y-%m-%d") if r.timestamp else "",
            "timestamp": r.timestamp.isoformat() if r.timestamp else "",
            "student_id": r.student_id,
            "student_name": r.student.name if r.student else f"Student #{r.student_id}",
            "student_username": r.student.username if r.student else "",
            "course": r.student.course if r.student else "",
            "semester": r.student.semester if r.student else "",
            "subject_id": r.subject_id,
            "subject_name": r.subject.name if r.subject else "",
            "subject_code": r.subject.code if r.subject else "",
            "teacher_name": r.subject.teacher.name if (r.subject and r.subject.teacher) else "",
            "status": r.status,
            "class_time": r.class_time,
            "confidence": r.confidence,
        })

    return {
        "summary": {
            "total_classes": total,
            "present": present,
            "absent": absent,
            "late": late,
            "attendance_percentage": pct
        },
        "records": items
    }


@app.get("/api/reports/attendance/pdf")
def get_attendance_report_pdf(
    student_id: Optional[int] = None,
    teacher_id: Optional[int] = None,
    subject_id: Optional[int] = None,
    course: Optional[str] = None,
    department: Optional[str] = None,
    semester: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    month: Optional[str] = None,
    db: Session = Depends(get_db)
):
    records = query_filtered_attendance(db, student_id, teacher_id, subject_id, course, department, semester, date_from, date_to, month)

    student_name = "All Students"
    if student_id:
        st = db.query(Student).filter(Student.id == student_id).first()
        if st:
            student_name = f"{st.name} (ID: {st.id})"

    subject_name = "All Subjects"
    if subject_id:
        sub = db.query(Subject).filter(Subject.id == subject_id).first()
        if sub:
            subject_name = f"{sub.name} ({sub.code})"

    date_range_str = "All Time"
    if date_from and date_to:
        date_range_str = f"{date_from} to {date_to}"
    elif date_from:
        date_range_str = f"From {date_from}"
    elif date_to:
        date_range_str = f"Until {date_to}"
    elif month:
        date_range_str = f"Month: {month}"

    pdf_bytes = generate_pdf_report_bytes(records, student_name=student_name, subject_name=subject_name, date_range_str=date_range_str)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=attendance_report.pdf"}
    )


@app.get("/api/reports/attendance/excel")
def get_attendance_report_excel(
    student_id: Optional[int] = None,
    teacher_id: Optional[int] = None,
    subject_id: Optional[int] = None,
    course: Optional[str] = None,
    department: Optional[str] = None,
    semester: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    month: Optional[str] = None,
    db: Session = Depends(get_db)
):
    records = query_filtered_attendance(db, student_id, teacher_id, subject_id, course, department, semester, date_from, date_to, month)

    date_range_str = "All Time"
    if date_from and date_to:
        date_range_str = f"{date_from} to {date_to}"
    elif date_from:
        date_range_str = f"From {date_from}"
    elif date_to:
        date_range_str = f"Until {date_to}"
    elif month:
        date_range_str = f"Month: {month}"

    excel_bytes = generate_excel_report_bytes(records, date_range_str=date_range_str)
    return Response(
        content=excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=attendance_report.xlsx"}
    )


# ATTENDANCE HEATMAP ANALYTICS ENDPOINT
@app.get("/api/analytics/heatmap")
def get_attendance_heatmap(
    student_id: Optional[int] = None,
    subject_id: Optional[int] = None,
    teacher_id: Optional[int] = None,
    course: Optional[str] = None,
    department: Optional[str] = None,
    year: Optional[int] = None,
    month: Optional[int] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Attendance).join(Student, Attendance.student_id == Student.id).join(Subject, Attendance.subject_id == Subject.id)

    if student_id:
        query = query.filter(Attendance.student_id == student_id)
    if subject_id:
        query = query.filter(Attendance.subject_id == subject_id)
    if teacher_id:
        query = query.filter(Subject.teacher_id == teacher_id)
    if course:
        query = query.filter(Student.course.ilike(f"%{course}%"))
    if date_from:
        try:
            df = datetime.strptime(date_from, "%Y-%m-%d")
            query = query.filter(Attendance.timestamp >= df)
        except ValueError:
            pass
    if date_to:
        try:
            dt = datetime.strptime(date_to, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
            query = query.filter(Attendance.timestamp <= dt)
        except ValueError:
            pass
    if year:
        query = query.filter(extract('year', Attendance.timestamp) == year)
    if month:
        query = query.filter(extract('month', Attendance.timestamp) == month)

    records = query.all()

    grouped = {}
    for r in records:
        if not r.timestamp:
            continue
        d_str = r.timestamp.strftime("%Y-%m-%d")
        if d_str not in grouped:
            grouped[d_str] = {"total": 0, "present": 0, "absent": 0, "late": 0}
        grouped[d_str]["total"] += 1
        st = (r.status or "").lower()
        if st == "present":
            grouped[d_str]["present"] += 1
        elif st == "absent":
            grouped[d_str]["absent"] += 1
        elif st == "late":
            grouped[d_str]["late"] += 1

    daily_data = []
    for d_str, counts in sorted(grouped.items()):
        total = counts["total"]
        present = counts["present"]
        absent = counts["absent"]
        late = counts["late"]
        pct = round(((present + late * 0.5) / total * 100), 1) if total > 0 else 0.0

        if pct >= 85:
            level = "high"
        elif pct >= 60:
            level = "medium"
        elif pct > 0 or total > 0:
            level = "low"
        else:
            level = "none"

        daily_data.append({
            "date": d_str,
            "total_classes": total,
            "present_count": present,
            "absent_count": absent,
            "late_count": late,
            "attendance_percentage": pct,
            "level": level
        })

    tot_classes = sum(d["total_classes"] for d in daily_data)
    tot_present = sum(d["present_count"] for d in daily_data)
    tot_absent = sum(d["absent_count"] for d in daily_data)
    tot_late = sum(d["late_count"] for d in daily_data)
    overall_pct = round(((tot_present + tot_late * 0.5) / tot_classes * 100), 1) if tot_classes > 0 else 0.0

    return {
        "daily": daily_data,
        "summary": {
            "total_days": len(daily_data),
            "total_classes": tot_classes,
            "total_present": tot_present,
            "total_absent": tot_absent,
            "total_late": tot_late,
            "overall_percentage": overall_pct
        }
    }
