from flask import Flask, request, jsonify, session
from flask_sqlalchemy import SQLAlchemy
from flask_bcrypt import Bcrypt
from flask_cors import CORS
import re
import requests
from pdfminer.high_level import extract_text
import tempfile
from datetime import datetime, timedelta
from functools import wraps
from sqlalchemy import text

app = Flask(__name__)
app.secret_key = 'your_secret_key'
app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://root:root@localhost/interview'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
bcrypt = Bcrypt(app)
CORS(app)

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(150), unique=True, nullable=False)
    password = db.Column(db.String(128), nullable=False)
    role = db.Column(db.String(20), default='user')  # 'user' or 'admin'
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=True)
    last_login = db.Column(db.DateTime, nullable=True)

class InterviewSession(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    skill = db.Column(db.String(100), nullable=False)
    questions = db.Column(db.Text)  # JSON string of questions
    answers = db.Column(db.Text)    # JSON string of answers
    feedback = db.Column(db.Text)
    score = db.Column(db.Float)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    user = db.relationship('User', backref=db.backref('interview_sessions', lazy=True))

class SystemSettings(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    key = db.Column(db.String(100), unique=True, nullable=False)
    value = db.Column(db.Text, nullable=False)
    description = db.Column(db.String(255))
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

LLM_API_URL = "http://localhost:1236/v1/completions"
HEADERS = {"Content-Type": "application/json"}

def query_llm(prompt, max_tokens=400, temperature=0.7):
    payload = {
        "model": "openai/gpt-oss-20b",
        "prompt": prompt,
        "max_tokens": max_tokens,
        "temperature": temperature,
        "n": 1
    }
    response = requests.post(LLM_API_URL, json=payload, headers=HEADERS)
    response.raise_for_status()
    data = response.json()
    return data["choices"][0]["text"].strip()

def clean_questions(text):
    """Extract up to 5 numbered questions from LLM output.

    Handles multi-line items and removes lightweight markdown such as
    bold/italics and inline channel tags. Collapses whitespace so the
    UI receives a single, complete sentence per question.
    """
    if not text:
        return []

    # Remove special channel markers like <|channel|>analysis etc.
    cleaned = re.sub(r"<\|[^>]+\|>", " ", text)

    # Split on lines that begin with a number and a period (e.g., "1. ")
    # Use MULTILINE so ^ matches the beginning of any line.
    parts = re.split(r"(?m)^\s*\d+\.\s+", cleaned)

    # The first part is any preamble before the first numbered item; drop it.
    items = []
    for block in parts[1:]:
        # Stop this block at the next numbered item boundary if residual text leaked through
        # (re.split already separates, so typically unnecessary, but safe for odd formats).
        block = re.split(r"(?m)^\s*\d+\.\s+", block)[0]

        # Remove markdown bold/italics markers and stray backticks.
        block = re.sub(r"[*_`]{1,2}", "", block)

        # Collapse newlines and excessive whitespace into single spaces.
        block = re.sub(r"\s+", " ", block).strip()

        # Ignore empty blocks
        if block:
            items.append(block)

        if len(items) >= 5:
            break

    return items

def get_setting(key, default_value=""):
    """Get a system setting value"""
    setting = SystemSettings.query.filter_by(key=key).first()
    return setting.value if setting else default_value

def set_setting(key, value, description=""):
    """Set a system setting value"""
    setting = SystemSettings.query.filter_by(key=key).first()
    if setting:
        setting.value = value
        setting.description = description
        setting.updated_at = datetime.utcnow()
    else:
        setting = SystemSettings(key=key, value=value, description=description)
        db.session.add(setting)
    db.session.commit()
    return setting

def admin_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        # Check for session-based auth first
        if 'role' in session and session['role'] == 'admin':
            return f(*args, **kwargs)
        
        # Check for token-based auth in headers
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            # For now, we'll use a simple approach - check if user is logged in
            # In a real app, you'd validate the JWT token here
            user_id = request.headers.get('X-User-ID')
            user_role = request.headers.get('X-User-Role')
            if user_role == 'admin':
                return f(*args, **kwargs)
        
        return jsonify({'error': 'Admin access required'}), 403
    return decorated_function

@app.route('/register', methods=['POST'])
def register():
    data = request.json
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already registered'}), 409
    hashed_password = bcrypt.generate_password_hash(data['password']).decode('utf-8')
    user = User(email=data['email'], password=hashed_password, role=data.get('role', 'user'))
    db.session.add(user)
    db.session.commit()
    return jsonify({'message': 'User registered successfully!'})

@app.route('/login', methods=['POST'])
def login():
    data = request.json
    user = User.query.filter_by(email=data['email']).first()
    if user and bcrypt.check_password_hash(user.password, data['password']):
        session['user_id'] = user.id
        session['email'] = user.email
        session['role'] = user.role
        user.last_login = datetime.utcnow()
        db.session.commit()
        return jsonify({'email': user.email, 'role': user.role, 'id': user.id})
    return jsonify({'error': 'Invalid credentials'}), 401

@app.route("/upload_resume", methods=["POST"])
def upload_resume():
    file = request.files.get("file")
    if not file:
        return jsonify({"error": "No file uploaded"}), 400
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp_file:
        file.save(tmp_file.name)
        resume_text = extract_text(tmp_file.name)
    skills_list = ['Laboratory Techniques', 'Experimental Design', 'Scientific Writing', 'Bioinformatics', 
    'Genetics', 'Chemistry', 'Physics', 'Electronics', 'Mathematics', 'Statistical Analysis', 
    'Field Research', 'Data Collection', 'Research Methodology','Curriculum Development', 'Training', 'e-Learning', 'Instructional Design', 'Lesson Planning', 
    'Tutoring', 'Classroom Management', 'Educational Technology', 'Assessment Design','Graphic Design', 'UI/UX Design', 'Adobe Photoshop', 'Illustrator', 'Figma', 'Sketch', 
    'Video Editing', 'Animation', '3D Modeling', 'Game Design', 'Wireframing', 'Branding', 
    'Motion Graphics', 'Sound Editing', 'Photography', 'Visual Communication','Project Management', 'Agile Methodologies', 'Scrum', 'Business Analysis', 'Product Management', 
    'Marketing', 'Financial Analysis', 'Sales', 'Negotiation', 'Leadership', 'Teamwork', 
    'Communication', 'Presentation', 'Critical Thinking', 'Problem Solving', 'Time Management','Network Security', 'Application Security', 'Penetration Testing', 'Vulnerability Assessment', 
    'Ethical Hacking', 'Cryptography', 'Security Auditing', 'Risk Management', 'Incident Response', 
    'Firewalls', 'IDS/IPS', 'Malware Analysis', 'Security Compliance','AWS', 'Azure', 'Google Cloud Platform', 'DevOps', 'Docker', 'Kubernetes', 
    'CI/CD', 'Jenkins', 'Git', 'Terraform', 'Cloud Security', 'Linux System Administration', 
    'Ansible', 'Prometheus', 'Cloud Architecture', 'Monitoring & Logging', 'Virtualization','Frontend Development', 'Backend Development', 'Full Stack Development', 'React', 'Angular', 
    'Vue.js', 'Django', 'Flask', 'Ruby on Rails', 'Spring Boot', 'Express.js', 'Node.js',
    'iOS Development', 'Android Development', 'Flutter', 'React Native', 'API Development', 
    'REST', 'GraphQL', 'Web Security', 'Responsive Design','Machine Learning', 'Deep Learning', 'Neural Networks', 'Computer Vision', 'NLP', 
    'Reinforcement Learning', 'Speech Recognition', 'Generative AI', 'AI Ethics', 
    'Recommendation Systems', 'Predictive Analytics', 'TensorFlow', 'Keras', 'PyTorch','Data Analysis', 'Data Visualization', 'Machine Learning', 'Deep Learning', 'Natural Language Processing',
    'Statistics', 'R Programming', 'Python Data Science', 'Pandas', 'NumPy', 'Matplotlib', 'Seaborn', 
    'Scikit-learn', 'TensorFlow', 'PyTorch', 'Data Mining', 'Big Data', 'Apache Spark', 'Data Engineering',
    'SQL', 'ETL', 'Data Modeling','Python', 'Java', 'C++', 'JavaScript', 'TypeScript', 'C#', 'Go', 'Ruby', 'PHP', 'Swift', 'Kotlin', 
    'Rust', 'Scala', 'R', 'Perl', 'MATLAB', 'SQL', 'HTML', 'CSS', 'Shell Scripting', 'Assembly']
    found_skills = [skill for skill in skills_list if skill.lower() in resume_text.lower()]
    return jsonify({"skills": found_skills})

@app.route("/generate_questions", methods=["POST"])
def generate_questions():
    skill = request.json.get("skill")
    question_type = request.json.get("question_type", "technical").lower()
    # Only require skill for technical questions
    if question_type != "behavioral" and not skill:
        return jsonify({"error": "Skill not provided"}), 400

    # Select prompt template based on requested question type
    if question_type == "behavioral":
        prompt_template = get_setting(
            "question_prompt_template_behavioral",
            (
                "Generate exactly 5 unique, behavioral interview questions related to {skill}. "
                "Focus on past experiences, STAR format, collaboration, conflict resolution, "
                "leadership, and communication. Provide only a numbered list of complete questions."
            ),
        )
    else:
        prompt_template = get_setting(
            "question_prompt_template",
            (
                "Generate exactly 5 unique, fully-formed interview questions to test skills in {skill}. "
                "Provide only a numbered list of complete questions."
            ),
        )

    # Format prompt; behavioral template may not use {skill}
    try:
        prompt = prompt_template.format(skill=skill or "")
    except Exception:
        prompt = prompt_template
    raw = query_llm(prompt)
    questions = clean_questions(raw)

    # Time limit setting (in seconds) for answering each question
    try:
        time_limit_seconds = int(get_setting("answer_time_limit_seconds", "120"))
    except Exception:
        time_limit_seconds = 120

    # Warning threshold (seconds) and timeout behavior
    try:
        warn_threshold_seconds = int(get_setting("answer_time_warn_threshold_seconds", "30"))
    except Exception:
        warn_threshold_seconds = 30
    auto_lock_on_timeout = get_setting("auto_lock_on_timeout", "true").lower() == "true"

    return jsonify({
        "questions": questions,
        "time_limit_seconds": time_limit_seconds,
        "warn_threshold_seconds": warn_threshold_seconds,
        "auto_lock_on_timeout": auto_lock_on_timeout
    })

@app.route("/evaluate_answers", methods=["POST"])
def evaluate_answers():
    data = request.json
    questions = data.get("questions", [])
    answers = data.get("answers", [])
    skill = data.get("skill", "Unknown")

    if len(questions) != len(answers):
        return jsonify({"error": "Questions and answers count mismatch"}), 400

    prompt = "You are an interviewer assessing candidate answers below. Provide a score out of 10 and brief feedback for each:\n\n"
    for i, (q, a) in enumerate(zip(questions, answers), start=1):
        prompt += f"Q{i}: {q}\nA{i}: {a}\n\n"
    prompt += "Provide evaluation as:\nQ1 Score: X/10\nQ1 Feedback: ...\nQ2 Score: ... and so on."
    
    feedback = query_llm(prompt, max_tokens=500)

    # Also generate ideal/model answers for each question
    model_prompt = (
        "For the following interview questions, provide a concise, high-quality model answer "
        "for each question. Keep each answer under 6-8 sentences and focus on the most "
        "important points. Return answers as a numbered list (1..N), one item per question, "
        "matching order. Questions: \n" +
        "\n".join(f"{i}. {q}" for i, q in enumerate(questions, start=1))
    )
    model_raw = query_llm(model_prompt, max_tokens=900)
    ideal_answers = clean_questions(model_raw)
    
    # Get user_id from session or headers
    user_id = None
    if 'user_id' in session:
        user_id = session['user_id']
    else:
        # Try to get from headers (for frontend requests)
        user_id = request.headers.get('X-User-ID')
        if user_id:
            try:
                user_id = int(user_id)
            except ValueError:
                user_id = None
    
    # Save session if user is identified
    if user_id:
        try:
            # Extract average score from feedback
            import re
            scores = re.findall(r'(\d+)/10', feedback)
            avg_score = sum(int(s) for s in scores) / len(scores) if scores else 0
            
            session_data = InterviewSession(
                user_id=user_id,
                skill=skill,
                questions='|'.join(questions),
                answers='|'.join(answers),
                feedback=feedback,
                score=avg_score
            )
            db.session.add(session_data)
            db.session.commit()
            print(f"Interview session saved for user {user_id} with skill {skill}")
        except Exception as e:
            print(f"Error saving interview session: {e}")
    else:
        print("No user_id found, skipping session save")
    
    return jsonify({"feedback": feedback, "ideal_answers": ideal_answers})

# Admin endpoints
@app.route('/admin/users', methods=['GET'])
@admin_required
def get_all_users():
    users = User.query.all()
    return jsonify([{
        'id': user.id,
        'email': user.email,
        'role': user.role,
        'created_at': user.created_at.isoformat() if user.created_at else None,
        'last_login': user.last_login.isoformat() if user.last_login else None,
        'interview_count': len(user.interview_sessions)
    } for user in users])

@app.route('/admin/users/<int:user_id>', methods=['DELETE'])
@admin_required
def delete_user(user_id):
    user = User.query.get_or_404(user_id)
    if user.role == 'admin':
        return jsonify({'error': 'Cannot delete admin user'}), 400
    db.session.delete(user)
    db.session.commit()
    return jsonify({'message': 'User deleted successfully'})

@app.route('/admin/users/<int:user_id>/role', methods=['PUT'])
@admin_required
def update_user_role(user_id):
    user = User.query.get_or_404(user_id)
    data = request.json
    new_role = data.get('role')
    if new_role not in ['user', 'admin']:
        return jsonify({'error': 'Invalid role'}), 400
    user.role = new_role
    db.session.commit()
    return jsonify({'message': 'User role updated successfully'})

@app.route('/admin/sessions', methods=['GET'])
@admin_required
def get_all_sessions():
    sessions = InterviewSession.query.order_by(InterviewSession.created_at.desc()).all()
    return jsonify([{
        'id': session.id,
        'user_email': session.user.email,
        'skill': session.skill,
        'score': session.score,
        'created_at': session.created_at.isoformat(),
        'questions_count': len(session.questions.split('|')) if session.questions else 0
    } for session in sessions])

@app.route('/admin/analytics', methods=['GET'])
@admin_required
def get_analytics():
    total_users = User.query.count()
    total_sessions = InterviewSession.query.count()
    admin_users = User.query.filter_by(role='admin').count()
    
    # Recent activity (last 7 days)
    week_ago = datetime.utcnow() - timedelta(days=7)
    recent_sessions = InterviewSession.query.filter(InterviewSession.created_at >= week_ago).count()
    recent_users = User.query.filter(User.created_at >= week_ago).count()
    
    # Top skills
    skill_counts = db.session.query(InterviewSession.skill, db.func.count(InterviewSession.id)).group_by(InterviewSession.skill).all()
    top_skills = [{'skill': skill, 'count': count} for skill, count in skill_counts[:5]]
    
    # Average scores
    avg_score = db.session.query(db.func.avg(InterviewSession.score)).scalar() or 0
    
    return jsonify({
        'total_users': total_users,
        'total_sessions': total_sessions,
        'admin_users': admin_users,
        'recent_sessions': recent_sessions,
        'recent_users': recent_users,
        'top_skills': top_skills,
        'average_score': round(avg_score, 2)
    })

@app.route('/admin/sessions/<int:session_id>', methods=['GET'])
@admin_required
def get_session_details(session_id):
    session = InterviewSession.query.get_or_404(session_id)
    return jsonify({
        'id': session.id,
        'user_email': session.user.email,
        'skill': session.skill,
        'questions': session.questions.split('|') if session.questions else [],
        'answers': session.answers.split('|') if session.answers else [],
        'feedback': session.feedback,
        'score': session.score,
        'created_at': session.created_at.isoformat()
    })

@app.route('/admin/sessions/<int:session_id>', methods=['DELETE'])
@admin_required
def delete_session(session_id):
    session = InterviewSession.query.get_or_404(session_id)
    db.session.delete(session)
    db.session.commit()
    return jsonify({'message': 'Session deleted successfully'})

@app.route('/admin/settings', methods=['GET'])
@admin_required
def get_settings():
    settings = SystemSettings.query.all()
    return jsonify([{
        'key': setting.key,
        'value': setting.value,
        'description': setting.description,
        'updated_at': setting.updated_at.isoformat() if setting.updated_at else None
    } for setting in settings])

@app.route('/admin/settings', methods=['POST'])
@admin_required
def update_setting():
    data = request.json
    key = data.get('key')
    value = data.get('value')
    description = data.get('description', '')
    
    if not key or value is None:
        return jsonify({'error': 'Key and value are required'}), 400
    
    setting = set_setting(key, value, description)
    return jsonify({
        'message': 'Setting updated successfully',
        'setting': {
            'key': setting.key,
            'value': setting.value,
            'description': setting.description,
            'updated_at': setting.updated_at.isoformat()
        }
    })

@app.route('/admin/settings/<string:key>', methods=['DELETE'])
@admin_required
def delete_setting(key):
    setting = SystemSettings.query.filter_by(key=key).first()
    if not setting:
        return jsonify({'error': 'Setting not found'}), 404
    
    db.session.delete(setting)
    db.session.commit()
    return jsonify({'message': 'Setting deleted successfully'})

def add_missing_columns():
    """Add missing columns to existing database tables"""
    try:
        # Add created_at column if it doesn't exist
        with db.engine.connect() as conn:
            conn.execute(text("ALTER TABLE user ADD COLUMN created_at DATETIME DEFAULT CURRENT_TIMESTAMP"))
            conn.commit()
        print("Added created_at column to user table")
    except Exception as e:
        if "Duplicate column name" in str(e):
            print("created_at column already exists")
        else:
            print(f"Error adding created_at: {e}")
    
    try:
        # Add last_login column if it doesn't exist
        with db.engine.connect() as conn:
            conn.execute(text("ALTER TABLE user ADD COLUMN last_login DATETIME"))
            conn.commit()
        print("Added last_login column to user table")
    except Exception as e:
        if "Duplicate column name" in str(e):
            print("last_login column already exists")
        else:
            print(f"Error adding last_login: {e}")

def check_tables():
    """Check if all required tables exist"""
    try:
        with db.engine.connect() as conn:
            result = conn.execute(text("SHOW TABLES"))
            tables = [row[0] for row in result]
            print(f"Existing tables: {tables}")
            
            if 'interview_session' not in tables:
                print("Creating interview_session table...")
                conn.execute(text("""
                    CREATE TABLE interview_session (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        user_id INT NOT NULL,
                        skill VARCHAR(100) NOT NULL,
                        questions TEXT,
                        answers TEXT,
                        feedback TEXT,
                        score FLOAT,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        FOREIGN KEY (user_id) REFERENCES user(id)
                    )
                """))
                conn.commit()
                print("Created interview_session table")
            
            if 'system_settings' not in tables:
                print("Creating system_settings table...")
                conn.execute(text("""
                    CREATE TABLE system_settings (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        key VARCHAR(100) UNIQUE NOT NULL,
                        value TEXT NOT NULL,
                        description VARCHAR(255),
                        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                    )
                """))
                conn.commit()
                print("Created system_settings table")
                
    except Exception as e:
        print(f"Error checking/creating tables: {e}")

def initialize_default_settings():
    """Initialize default system settings"""
    try:
        # Check if question prompt template exists
        existing = SystemSettings.query.filter_by(key="question_prompt_template").first()
        if not existing:
            default_prompt = (
                "Generate exactly 5 unique, fully-formed interview questions to test skills in {skill}. "
                "The questions should be:\n"
                "- Technical and practical\n"
                "- Progressive in difficulty\n"
                "- Relevant to real-world scenarios\n"
                "- Clear and specific\n\n"
                "Provide only a numbered list of complete questions."
            )
            set_setting(
                "question_prompt_template", 
                default_prompt,
                "Template for generating interview questions. Use {skill} placeholder for the skill name."
            )
            print("Initialized default question prompt template")
        else:
            print("Question prompt template already exists")

        # Behavioral questions template
        existing_behavioral = SystemSettings.query.filter_by(key="question_prompt_template_behavioral").first()
        if not existing_behavioral:
            behavioral_prompt = (
                "Generate exactly 5 unique behavioral interview questions related to {skill}. "
                "Questions should encourage candidates to use the STAR method (Situation, Task, Action, Result) "
                "and assess teamwork, conflict resolution, leadership, accountability, communication, and ownership. "
                "Provide only a numbered list of complete questions."
            )
            set_setting(
                "question_prompt_template_behavioral",
                behavioral_prompt,
                "Template for generating behavioral interview questions. Use {skill} placeholder.",
            )
            print("Initialized behavioral question prompt template")
        else:
            print("Behavioral question prompt template already exists")

        # Time limit per question (seconds)
        existing_time = SystemSettings.query.filter_by(key="answer_time_limit_seconds").first()
        if not existing_time:
            set_setting(
                "answer_time_limit_seconds",
                "120",
                "Time limit in seconds allowed for each answer.",
            )
            print("Initialized default answer time limit (120s)")
        else:
            print("Answer time limit already exists")

        # Timer warn threshold
        existing_warn = SystemSettings.query.filter_by(key="answer_time_warn_threshold_seconds").first()
        if not existing_warn:
            set_setting(
                "answer_time_warn_threshold_seconds",
                "30",
                "Seconds remaining at which the timer turns red and warns the user.",
            )
            print("Initialized timer warn threshold (30s)")
        else:
            print("Timer warn threshold already exists")

        # Auto lock on timeout flag
        existing_lock = SystemSettings.query.filter_by(key="auto_lock_on_timeout").first()
        if not existing_lock:
            set_setting(
                "auto_lock_on_timeout",
                "true",
                "If true, inputs are locked at timer expiration.",
            )
            print("Initialized auto_lock_on_timeout = true")
        else:
            print("auto_lock_on_timeout already exists")
    except Exception as e:
        print(f"Error initializing default settings: {e}")

if __name__ == "__main__":
    with app.app_context():
        db.create_all()
        add_missing_columns()
        check_tables()
        initialize_default_settings()
    app.run(port=5000, debug=True)
