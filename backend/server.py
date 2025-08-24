from fastapi import FastAPI, APIRouter, HTTPException, Depends, File, UploadFile, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import bcrypt
import jwt
from datetime import datetime, timedelta, timezone
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT settings
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24 * 7  # 7 days

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User

class Habit(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    description: Optional[str] = None
    color: str = "#3B82F6"  # Default blue
    icon: str = "Target"  # Lucide icon name
    target_frequency: int = 1  # Times per day
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class HabitCreate(BaseModel):
    name: str
    description: Optional[str] = None
    color: str = "#3B82F6"
    icon: str = "Target"
    target_frequency: int = 1

class HabitLog(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    habit_id: str
    photo_data: Optional[str] = None  # Base64 encoded image
    notes: Optional[str] = None
    logged_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    date: str = Field(default_factory=lambda: datetime.now(timezone.utc).date().isoformat())

class HabitLogCreate(BaseModel):
    habit_id: str
    photo_data: Optional[str] = None
    notes: Optional[str] = None

class HabitProgress(BaseModel):
    habit_id: str
    habit_name: str
    current_streak: int
    longest_streak: int
    completion_rate: float
    logs_this_week: int
    logs_today: int

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user_data = await db.users.find_one({"id": user_id})
        if user_data is None:
            raise HTTPException(status_code=401, detail="User not found")
        
        return User(**user_data)
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

def prepare_for_mongo(data):
    """Convert datetime objects to ISO strings for MongoDB storage"""
    if isinstance(data, dict):
        for key, value in data.items():
            if isinstance(value, datetime):
                data[key] = value.isoformat()
    return data

def calculate_streak(logs: List[dict], target_frequency: int = 1) -> tuple[int, int]:
    """Calculate current and longest streak from habit logs"""
    if not logs:
        return 0, 0
    
    # Group logs by date
    daily_counts = {}
    for log in logs:
        date = log['date']
        daily_counts[date] = daily_counts.get(date, 0) + 1
    
    # Sort dates
    sorted_dates = sorted(daily_counts.keys(), reverse=True)
    
    current_streak = 0
    longest_streak = 0
    temp_streak = 0
    
    # Calculate current streak (from today backwards)
    today = datetime.now(timezone.utc).date().isoformat()
    current_date = today
    
    for i, date in enumerate(sorted_dates):
        if date == current_date and daily_counts[date] >= target_frequency:
            if i == 0:  # Starting from today
                current_streak += 1
            temp_streak += 1
            # Move to previous day
            prev_date = (datetime.fromisoformat(current_date).date() - timedelta(days=1)).isoformat()
            current_date = prev_date
        else:
            if i == 0:  # Today is not completed
                current_streak = 0
            break
    
    # Calculate longest streak
    temp_streak = 0
    for i, date in enumerate(sorted_dates):
        if daily_counts[date] >= target_frequency:
            temp_streak += 1
            longest_streak = max(longest_streak, temp_streak)
        else:
            temp_streak = 0
    
    return current_streak, longest_streak

# Auth Routes
@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    hashed_password = hash_password(user_data.password)
    user = User(email=user_data.email, name=user_data.name)
    
    user_dict = prepare_for_mongo(user.dict())
    user_dict['password'] = hashed_password
    
    await db.users.insert_one(user_dict)
    
    # Create token
    access_token = create_token(data={"sub": user.id})
    
    return Token(access_token=access_token, user=user)

@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    # Find user
    user_record = await db.users.find_one({"email": user_data.email})
    if not user_record or not verify_password(user_data.password, user_record['password']):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    user = User(**user_record)
    access_token = create_token(data={"sub": user.id})
    
    return Token(access_token=access_token, user=user)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# Habit Routes
@api_router.post("/habits", response_model=Habit)
async def create_habit(habit_data: HabitCreate, current_user: User = Depends(get_current_user)):
    habit = Habit(user_id=current_user.id, **habit_data.dict())
    habit_dict = prepare_for_mongo(habit.dict())
    await db.habits.insert_one(habit_dict)
    return habit

@api_router.get("/habits", response_model=List[Habit])
async def get_habits(current_user: User = Depends(get_current_user)):
    habits = await db.habits.find({"user_id": current_user.id}).to_list(length=None)
    return [Habit(**habit) for habit in habits]

@api_router.put("/habits/{habit_id}", response_model=Habit)
async def update_habit(habit_id: str, habit_data: HabitCreate, current_user: User = Depends(get_current_user)):
    # Check if habit belongs to user
    existing_habit = await db.habits.find_one({"id": habit_id, "user_id": current_user.id})
    if not existing_habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    
    update_data = habit_data.dict()
    await db.habits.update_one({"id": habit_id}, {"$set": update_data})
    
    updated_habit = await db.habits.find_one({"id": habit_id})
    return Habit(**updated_habit)

@api_router.delete("/habits/{habit_id}")
async def delete_habit(habit_id: str, current_user: User = Depends(get_current_user)):
    # Check if habit belongs to user
    existing_habit = await db.habits.find_one({"id": habit_id, "user_id": current_user.id})
    if not existing_habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    
    # Delete habit and its logs
    await db.habits.delete_one({"id": habit_id})
    await db.habit_logs.delete_many({"habit_id": habit_id})
    
    return {"message": "Habit deleted successfully"}

# Habit Logging Routes
@api_router.post("/habits/{habit_id}/log", response_model=HabitLog)
async def log_habit(habit_id: str, log_data: HabitLogCreate, current_user: User = Depends(get_current_user)):
    # Check if habit belongs to user
    habit = await db.habits.find_one({"id": habit_id, "user_id": current_user.id})
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    
    habit_log = HabitLog(user_id=current_user.id, habit_id=habit_id, **log_data.dict())
    log_dict = prepare_for_mongo(habit_log.dict())
    await db.habit_logs.insert_one(log_dict)
    
    return habit_log

@api_router.get("/habits/{habit_id}/logs", response_model=List[HabitLog])
async def get_habit_logs(habit_id: str, current_user: User = Depends(get_current_user)):
    # Check if habit belongs to user
    habit = await db.habits.find_one({"id": habit_id, "user_id": current_user.id})
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    
    logs = await db.habit_logs.find({"habit_id": habit_id}).sort("logged_at", -1).to_list(length=None)
    return [HabitLog(**log) for log in logs]

@api_router.get("/habits/{habit_id}/progress", response_model=HabitProgress)
async def get_habit_progress(habit_id: str, current_user: User = Depends(get_current_user)):
    # Check if habit belongs to user
    habit = await db.habits.find_one({"id": habit_id, "user_id": current_user.id})
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")
    
    # Get all logs for this habit
    logs = await db.habit_logs.find({"habit_id": habit_id}).sort("logged_at", 1).to_list(length=None)
    
    # Calculate streaks
    current_streak, longest_streak = calculate_streak(logs, habit.get('target_frequency', 1))
    
    # Calculate completion rate (last 30 days)
    thirty_days_ago = (datetime.now(timezone.utc) - timedelta(days=30)).date().isoformat()
    recent_logs = [log for log in logs if log['date'] >= thirty_days_ago]
    
    # Group by date
    daily_counts = {}
    for log in recent_logs:
        date = log['date']
        daily_counts[date] = daily_counts.get(date, 0) + 1
    
    completed_days = sum(1 for count in daily_counts.values() if count >= habit.get('target_frequency', 1))
    completion_rate = (completed_days / 30) * 100 if completed_days > 0 else 0
    
    # This week's logs
    week_ago = (datetime.now(timezone.utc) - timedelta(days=7)).date().isoformat()
    logs_this_week = len([log for log in logs if log['date'] >= week_ago])
    
    # Today's logs
    today = datetime.now(timezone.utc).date().isoformat()
    logs_today = len([log for log in logs if log['date'] == today])
    
    return HabitProgress(
        habit_id=habit_id,
        habit_name=habit['name'],
        current_streak=current_streak,
        longest_streak=longest_streak,
        completion_rate=completion_rate,
        logs_this_week=logs_this_week,
        logs_today=logs_today
    )

@api_router.get("/dashboard")
async def get_dashboard(current_user: User = Depends(get_current_user)):
    # Get all user habits
    habits = await db.habits.find({"user_id": current_user.id}).to_list(length=None)
    
    dashboard_data = []
    total_streaks = 0
    
    for habit in habits:
        # Get progress for each habit
        logs = await db.habit_logs.find({"habit_id": habit['id']}).sort("logged_at", 1).to_list(length=None)
        current_streak, longest_streak = calculate_streak(logs, habit.get('target_frequency', 1))
        
        # Today's completion
        today = datetime.now(timezone.utc).date().isoformat()
        logs_today = len([log for log in logs if log['date'] == today])
        completed_today = logs_today >= habit.get('target_frequency', 1)
        
        dashboard_data.append({
            "habit": Habit(**habit),
            "current_streak": current_streak,
            "longest_streak": longest_streak,
            "completed_today": completed_today,
            "logs_today": logs_today,
            "target_frequency": habit.get('target_frequency', 1)
        })
        
        total_streaks += current_streak
    
    return {
        "habits": dashboard_data,
        "total_active_streaks": len([h for h in dashboard_data if h['current_streak'] > 0]),
        "total_streak_days": total_streaks,
        "habits_completed_today": len([h for h in dashboard_data if h['completed_today']])
    }

# Test route
@api_router.get("/")
async def root():
    return {"message": "Habit Tracker API is running!"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()