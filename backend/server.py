from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
import base64
from io import BytesIO
from PIL import Image
import hashlib

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Pydantic Models
class UserRegister(BaseModel):
    phone: str
    password: str
    name: str
    role: str  # admin, store_owner, buyer

class UserLogin(BaseModel):
    phone: str
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    phone: str
    name: str
    role: str
    approved: bool = True
    language_preference: str = "en"
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class CarPart(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    store_owner_id: str
    store_owner_name: str
    car_model: str
    part_type: str
    title: str
    description: str
    price: float
    images: List[str] = []
    category: str = "Other"  # Cooling, Engine, Brakes, Tires, Electrical, Body, Maintenance, Other
    status: str = "pending"  # pending, approved, rejected
    quality_score: float = 0.0
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class CarPartCreate(BaseModel):
    car_model: str
    part_type: str
    title: str
    description: str
    price: float
    category: str = "Other"

class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    buyer_id: str
    buyer_name: str
    items: List[dict]
    total_amount: float
    status: str = "pending"  # pending, confirmed, completed
    payment_status: str = "held"  # held, released
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    confirmed_at: Optional[str] = None

class Transaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_id: str
    store_owner_id: str
    store_owner_name: str
    amount: float
    status: str = "held"  # held, released
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    released_at: Optional[str] = None

class UserCar(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    car_name: str
    car_model: str
    car_year: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class UserCarCreate(BaseModel):
    car_name: str
    car_model: str
    car_year: str

# Helper Functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_token(user_id: str, role: str) -> str:
    payload = {
        "user_id": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = decode_token(token)
    user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

def calculate_image_quality(image_data: str) -> float:
    """Calculate image quality score based on size and dimensions"""
    try:
        image_bytes = base64.b64decode(image_data.split(',')[1])
        img = Image.open(BytesIO(image_bytes))
        width, height = img.size
        
        # Quality criteria
        min_dimension = min(width, height)
        max_dimension = max(width, height)
        
        # Score based on resolution
        if min_dimension < 300:
            size_score = 0.3
        elif min_dimension < 600:
            size_score = 0.6
        else:
            size_score = 1.0
        
        # Check aspect ratio
        aspect_ratio = max_dimension / min_dimension
        if 1.0 <= aspect_ratio <= 2.0:
            ratio_score = 1.0
        else:
            ratio_score = 0.7
        
        # File size check (not too small)
        file_size = len(image_bytes)
        if file_size < 10000:  # Less than 10KB
            quality_score = 0.3
        elif file_size < 50000:  # Less than 50KB
            quality_score = 0.6
        else:
            quality_score = 1.0
        
        final_score = (size_score + ratio_score + quality_score) / 3
        return round(final_score, 2)
    except:
        return 0.5


# Root Route
@api_router.get("/")
async def root():
    return {"message": "BANKADA - Mercado Digital de Peças Auto API", "status": "active"}

# Authentication Routes
@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists
    existing_user = await db.users.find_one({"phone": user_data.phone}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Phone number already registered")
    
    # Create user
    user = User(
        phone=user_data.phone,
        name=user_data.name,
        role=user_data.role
    )
    user_dict = user.model_dump()
    user_dict["password_hash"] = hash_password(user_data.password)
    
    await db.users.insert_one(user_dict)
    
    token = create_token(user.id, user.role)
    return {"token": token, "user": user.model_dump()}

@api_router.post("/auth/login")
async def login(login_data: UserLogin):
    user = await db.users.find_one({"phone": login_data.phone}, {"_id": 0})
    if not user or not verify_password(login_data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["role"])
    user_obj = User(**user)
    return {"token": token, "user": user_obj.model_dump()}

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    return User(**current_user)

# Car Parts Routes
@api_router.post("/car-parts", response_model=CarPart)
async def create_car_part(
    car_model: str = Form(...),
    part_type: str = Form(...),
    title: str = Form(...),
    description: str = Form(...),
    price: float = Form(...),
    images: str = Form(...),
    category: str = Form(default="Other"),
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "store_owner":
        raise HTTPException(status_code=403, detail="Only store owners can add car parts")
    
    # Parse images and calculate quality
    images_list = images.split("|||")
    quality_scores = [calculate_image_quality(img) for img in images_list]
    avg_quality = sum(quality_scores) / len(quality_scores) if quality_scores else 0.0
    
    car_part = CarPart(
        store_owner_id=current_user["id"],
        store_owner_name=current_user["name"],
        car_model=car_model,
        part_type=part_type,
        title=title,
        description=description,
        price=price,
        images=images_list,
        category=category,
        quality_score=avg_quality,
        status="pending" if avg_quality < 0.6 else "approved"
    )
    
    await db.car_parts.insert_one(car_part.model_dump())
    return car_part

@api_router.get("/car-parts", response_model=List[CarPart])
async def get_car_parts(
    status: Optional[str] = None,
    car_model: Optional[str] = None,
    part_type: Optional[str] = None,
    store_owner_id: Optional[str] = None
):
    query = {}
    if status:
        query["status"] = status
    if car_model:
        query["car_model"] = car_model
    if part_type:
        query["part_type"] = part_type
    if store_owner_id:
        query["store_owner_id"] = store_owner_id
    
    parts = await db.car_parts.find(query, {"_id": 0}).to_list(1000)
    return [CarPart(**part) for part in parts]

@api_router.patch("/car-parts/{part_id}/status")
async def update_part_status(
    part_id: str,
    status: str,
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admins can update part status")
    
    result = await db.car_parts.update_one(
        {"id": part_id},
        {"$set": {"status": status}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Car part not found")
    
    return {"message": "Status updated successfully"}

# Order Routes
@api_router.post("/orders", response_model=Order)
async def create_order(
    items: List[dict],
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "buyer":
        raise HTTPException(status_code=403, detail="Only buyers can create orders")
    
    total_amount = sum(item["price"] * item["quantity"] for item in items)
    
    order = Order(
        buyer_id=current_user["id"],
        buyer_name=current_user["name"],
        items=items,
        total_amount=total_amount
    )
    
    await db.orders.insert_one(order.model_dump())
    
    # Create transactions for each store owner
    store_transactions = {}
    for item in items:
        store_id = item["store_owner_id"]
        if store_id not in store_transactions:
            store_transactions[store_id] = {
                "amount": 0.0,
                "store_owner_name": item["store_owner_name"]
            }
        store_transactions[store_id]["amount"] += item["price"] * item["quantity"]
    
    for store_id, data in store_transactions.items():
        transaction = Transaction(
            order_id=order.id,
            store_owner_id=store_id,
            store_owner_name=data["store_owner_name"],
            amount=data["amount"]
        )
        await db.transactions.insert_one(transaction.model_dump())
    
    return order

@api_router.get("/orders", response_model=List[Order])
async def get_orders(
    buyer_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if current_user["role"] == "buyer":
        query["buyer_id"] = current_user["id"]
    elif buyer_id:
        query["buyer_id"] = buyer_id
    
    orders = await db.orders.find(query, {"_id": 0}).to_list(1000)
    return [Order(**order) for order in orders]

@api_router.patch("/orders/{order_id}/confirm")
async def confirm_order(
    order_id: str,
    current_user: dict = Depends(get_current_user)
):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order["buyer_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Update order status
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {
            "status": "confirmed",
            "payment_status": "released",
            "confirmed_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Release payments to store owners
    await db.transactions.update_many(
        {"order_id": order_id},
        {"$set": {
            "status": "released",
            "released_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"message": "Order confirmed and payments released"}

# Transaction Routes
@api_router.get("/transactions", response_model=List[Transaction])
async def get_transactions(
    store_owner_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if current_user["role"] == "store_owner":
        query["store_owner_id"] = current_user["id"]
    elif store_owner_id:
        query["store_owner_id"] = store_owner_id
    
    transactions = await db.transactions.find(query, {"_id": 0}).to_list(1000)
    return [Transaction(**txn) for txn in transactions]

# Virtual Garage Routes
@api_router.post("/garage/cars", response_model=UserCar)
async def add_car_to_garage(
    car_data: UserCarCreate,
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "buyer":
        raise HTTPException(status_code=403, detail="Only buyers can add cars to garage")
    
    user_car = UserCar(
        user_id=current_user["id"],
        car_name=car_data.car_name,
        car_model=car_data.car_model,
        car_year=car_data.car_year
    )
    
    await db.user_cars.insert_one(user_car.model_dump())
    return user_car

@api_router.get("/garage/cars", response_model=List[UserCar])
async def get_garage_cars(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "buyer":
        raise HTTPException(status_code=403, detail="Only buyers can view garage")
    
    cars = await db.user_cars.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(100)
    return [UserCar(**car) for car in cars]

@api_router.delete("/garage/cars/{car_id}")
async def delete_car_from_garage(
    car_id: str,
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "buyer":
        raise HTTPException(status_code=403, detail="Only buyers can delete cars")
    
    result = await db.user_cars.delete_one({"id": car_id, "user_id": current_user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Car not found")
    
    return {"message": "Car deleted successfully"}

# Admin Stats
@api_router.get("/admin/stats")
async def get_admin_stats(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    total_users = await db.users.count_documents({})
    total_parts = await db.car_parts.count_documents({})
    pending_parts = await db.car_parts.count_documents({"status": "pending"})
    total_orders = await db.orders.count_documents({})
    total_transactions = await db.transactions.count_documents({})
    held_amount = sum([t["amount"] for t in await db.transactions.find({"status": "held"}, {"_id": 0}).to_list(1000)])
    released_amount = sum([t["amount"] for t in await db.transactions.find({"status": "released"}, {"_id": 0}).to_list(1000)])
    
    return {
        "total_users": total_users,
        "total_parts": total_parts,
        "pending_parts": pending_parts,
        "total_orders": total_orders,
        "total_transactions": total_transactions,
        "held_amount": held_amount,
        "released_amount": released_amount
    }

# Include the router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()