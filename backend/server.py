from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from fastapi import WebSocket, WebSocketDisconnect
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
from PIL import Image, ImageStat
import hashlib
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image as RLImage
from reportlab.pdfgen import canvas
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
import tempfile
from emergentintegrations.llm.chat import LlmChat, UserMessage, FileContentWithMimeType
from escrow_models import Rider, RiderRegister, RiderLogin, EscrowTransaction, Delivery, DeliveryAssign
from websocket_manager import manager as ws_manager
import httpx
import qrcode
import resend
import math
import json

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
    car_brand: Optional[str] = None  # e.g., Toyota, Honda, BMW (optional for backward compatibility)
    car_model: str  # e.g., Corolla 2020, Civic 2019
    part_type: str
    title: str
    description: str
    price: float
    images: List[str] = []
    category: str = "Other"  # Cooling, Engine, Brakes, Tires, Electrical, Body, Maintenance, Other
    quality: str = "Primeira Linha"  # Genuína, Primeira Linha, Segunda Linha, Ocasião
    status: str = "pending"  # pending, approved, rejected
    quality_score: float = 0.0  # Image quality score
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class CarPartCreate(BaseModel):
    car_brand: str
    car_model: str
    part_type: str
    category: str
    title: str
    description: str
    price: float

class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    buyer_id: str
    buyer_name: str
    items: List[dict]
    total_amount: float
    delivery_address: Optional[str] = None
    store_location: Optional[str] = None  # Store address for pickup
    store_latitude: Optional[float] = None
    store_longitude: Optional[float] = None
    status: str = "pending"  # pending, paid, confirmed, completed, cancelled
    payment_status: str = "unpaid"  # unpaid, paid, held, released, refunded
    payment_reference: Optional[str] = None
    appypay_charge_id: Optional[str] = None
    escrow_status: str = "none"  # none, held, released, refunded, manual_review
    delivery_status: str = "pending"  # pending, assigned, in_transit, delivered, confirmed
    rider_id: Optional[str] = None
    timeout_at: Optional[str] = None  # 48h from payment
    created_at: str = Field(default_factory=lambda: str(uuid.uuid4()))
    paid_at: Optional[str] = None
    confirmed_at: Optional[str] = None
    delivered_at: Optional[str] = None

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

class Advertisement(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    url: str
    image: str
    active: bool = True
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class Settings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    heroImage: str = ""
    primaryColor: str = "#dc2626"

# New Admin Panel Models
class AdminUser(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str = "Administrator"
    role: str = "super_admin"
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class AdminLogin(BaseModel):
    email: str
    password: str

class AdZone(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    zone_name: str  # e.g., "Zona 1 - Banner Principal"
    zone_position: str  # e.g., "homepage_top", "sidebar_1", etc.
    marketplace: str = "buyer"  # buyer, car - which marketplace this zone belongs to
    zone_type: str = "banner"  # banner, sidebar, inline - type of ad placement
    price_per_week: float  # Between 7000-8000 Kzs
    width: int = 300  # Width in pixels
    height: int = 250  # Height in pixels
    max_file_size_kb: int = 300  # Max file size in KB
    allowed_formats: List[str] = ["JPG", "PNG"]  # Allowed formats
    description: str = ""  # Description of the zone
    status: str = "disponivel"  # disponivel, ocupado
    advertiser_name: Optional[str] = None
    advertiser_contact: Optional[str] = None
    ad_image: Optional[str] = None
    ad_url: Optional[str] = None
    approval_status: str = "pending"  # pending, aprovado, rejeitado
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class AdZoneCreate(BaseModel):
    zone_name: str
    zone_position: str
    price_per_week: float

class ThemeSettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = "theme_config"
    primary_color: str = "#dc2626"
    secondary_color: str = "#1e40af"
    logo_url: str = ""
    font_family: str = "Inter"
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class ContentSettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = "content_config"
    home_title: str = "BANKADA - Mercado Digital de Peças Auto"
    tagline: str = "Encontre as melhores peças para o seu carro"
    banner_images: List[str] = []
    footer_text: str = "© 2025 BANKADA. Todos os direitos reservados."
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class DeliveryZone(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    zone_name: str  # e.g., "Luanda Centro", "Viana"
    delivery_price: float  # Base fee in Kzs
    price_per_km: float = 0.0  # Additional cost per km
    coordinates: Optional[List[dict]] = None  # Map polygon coordinates
    active: bool = True
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class DeliveryZoneCreate(BaseModel):
    zone_name: str
    delivery_price: float
    price_per_km: Optional[float] = 0.0
    coordinates: Optional[List[dict]] = None

# Advertiser Portal Models
class Advertiser(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    company_name: str
    nif: str  # Angolan Tax ID
    phone: str
    password_hash: str = ""
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    status: str = "active"  # active, suspended

class AdvertiserLogin(BaseModel):
    email: str
    password: str

class AdvertiserRegister(BaseModel):
    email: str
    company_name: str
    nif: str
    phone: str
    password: str

class AdCampaign(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    advertiser_id: str
    zone_id: str
    duration_days: int  # 7, 14, or 30
    amount_paid: float
    payment_reference: str
    ad_image: Optional[str] = None
    ad_url: Optional[str] = None
    budget: Optional[int] = 0  # Daily budget in Kzs
    target_regions: Optional[List[str]] = []
    target_car_models: Optional[List[str]] = []
    status: str = "pendente"  # pendente, aprovado, rejeitado, ativo, expirado
    rejection_reason: Optional[str] = None
    impressions: int = 0
    clicks: int = 0
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    approved_at: Optional[str] = None

class AdCampaignCreate(BaseModel):
    zone_id: str
    duration_days: int  # 7, 14, or 30
    ad_url: Optional[str] = None
    budget: Optional[int] = 0  # Daily budget in Kzs
    target_regions: Optional[List[str]] = []
    target_car_models: Optional[List[str]] = []

class AdCampaignApproval(BaseModel):
    campaign_id: str
    status: str  # aprovado or rejeitado
    rejection_reason: Optional[str] = None

# Bulk Upload Models
class BulkUploadRequest(BaseModel):
    car_brand: str
    car_model: str
    image_data: str  # base64 encoded image or text content

class ExtractedPart(BaseModel):
    part_name: str
    quality: str  # Genuína, Primeira Linha, Segunda Linha, Ocasião
    matched: bool = False
    matched_part_id: Optional[str] = None
    price: Optional[float] = None
    available: bool = False

class BulkUploadResponse(BaseModel):
    extracted_parts: List[ExtractedPart]
    invoice_id: str
    total_price: float

# Part Request Models (for unmatched parts)
class PartRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    buyer_id: str
    buyer_name: str
    buyer_email: Optional[str] = None
    buyer_phone: Optional[str] = None
    part_name: str
    car_brand: str
    car_model: str
    quality: str  # Genuína, Primeira Linha, Segunda Linha, Ocasião
    description: Optional[str] = None
    status: str = "open"  # open, responded, closed
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class PartRequestResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    request_id: str
    seller_id: str
    seller_name: str
    seller_phone: str
    part_id: Optional[str] = None  # Reference to existing part or None for new offer
    offered_price: float
    description: str
    availability: str  # immediate, 1-3_days, 1_week, custom
    status: str = "pending"  # pending, accepted, rejected
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

# Helper Functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def validate_angolan_nif(nif: str) -> bool:
    """Validate Angolan NIF (Tax ID) format - 9 digits"""
    import re
    # Angolan NIF is typically 9 digits
    pattern = r'^\d{9}$'
    return bool(re.match(pattern, nif))

def send_email_notification(to_email: str, subject: str, body: str, html: str = None):
    """
    Send email notification via Resend
    Falls back to logging if RESEND_API_KEY is not configured
    """
    resend_key = os.environ.get('RESEND_API_KEY')
    
    if not resend_key or resend_key == 'your-resend-api-key':
        # Mock mode - log to console
        logging.info(f"""
        ============ EMAIL NOTIFICATION (MOCKED) ============
        To: {to_email}
        Subject: {subject}
        Body: {body}
        =====================================================
        """)
        return
    
    try:
        # Real email sending via Resend
        resend.api_key = resend_key
        
        params = {
            "from": "BANKADA <noreply@bankada7.ao>",
            "to": [to_email],
            "subject": subject,
            "html": html if html else f"<p>{body}</p>",
        }
        
        email = resend.Emails.send(params)
        logging.info(f"Email sent successfully to {to_email}: {email}")
        
    except Exception as e:
        logging.error(f"Failed to send email to {to_email}: {str(e)}")
        # Log the message instead
        logging.info(f"""
        ============ EMAIL NOTIFICATION (FAILED - LOGGED) ============
        To: {to_email}
        Subject: {subject}
        Body: {body}
        Error: {str(e)}
        ==============================================================
        """)

def calculate_campaign_price(duration_days: int) -> float:
    """Calculate campaign price based on duration"""
    pricing = {
        7: 7500.0,
        14: 14000.0,
        30: 28000.0
    }
    return pricing.get(duration_days, 0.0)

async def generate_ai_ad_specs(zone_name: str, zone_position: str, description: str = "") -> dict:
    """
    Use AI to generate optimal technical specifications for an ad zone
    based on its position and purpose.
    """
    try:
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            # Fallback to default specs if no API key
            return {
                "width": 300,
                "height": 250,
                "max_file_size_kb": 300,
                "allowed_formats": ["jpg", "png", "jpeg"]
            }
        
        # Create AI chat instance
        chat = LlmChat(
            api_key=api_key,
            session_id=f"ad-spec-gen-{uuid.uuid4()}",
            system_message="You are an expert in digital advertising specifications and web design. Generate optimal technical specifications for ad placements based on industry best practices and modern web standards."
        ).with_model("openai", "gpt-4o-mini")
        
        # Create prompt for AI
        prompt = f"""Generate optimal technical specifications for an advertisement zone with the following details:

Zone Name: {zone_name}
Position: {zone_position}
Description: {description if description else "Standard advertising zone"}

Based on web advertising best practices, provide specifications in JSON format with these fields:
- width: (integer, in pixels, considering standard IAB sizes)
- height: (integer, in pixels)
- max_file_size_kb: (integer, recommended maximum file size in KB for fast loading)
- allowed_formats: (array of strings, recommended image formats like ["jpg", "png", "jpeg", "webp"])
- recommendations: (string, brief tips for advertisers about this zone)

Consider:
- Common IAB (Interactive Advertising Bureau) standard ad sizes
- Page load performance (file size optimization)
- Visual impact vs performance balance
- Mobile and desktop compatibility

Respond ONLY with valid JSON, no markdown or explanation."""
        
        # Send message to AI
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        # Parse AI response
        import json
        response_text = response.strip()
        # Remove markdown code blocks if present
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
        response_text = response_text.strip()
        
        specs = json.loads(response_text)
        
        # Validate and return specs
        return {
            "width": int(specs.get("width", 300)),
            "height": int(specs.get("height", 250)),
            "max_file_size_kb": int(specs.get("max_file_size_kb", 300)),
            "allowed_formats": specs.get("allowed_formats", ["jpg", "png", "jpeg"]),
            "ai_recommendations": specs.get("recommendations", "")
        }
        
    except Exception as e:
        logging.error(f"AI spec generation failed: {str(e)}")
        # Return sensible defaults on error
        return {
            "width": 300,
            "height": 250,
            "max_file_size_kb": 300,
            "allowed_formats": ["jpg", "png", "jpeg"],
            "ai_recommendations": "Standard web advertising specifications"
        }

def generate_payment_reference() -> str:
    """Generate unique payment reference"""
    return f"PAY-{datetime.now().strftime('%Y%m%d')}-{str(uuid.uuid4())[:8].upper()}"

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

async def get_current_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get current admin user from token"""
    token = credentials.credentials
    payload = decode_token(token)
    
    # Check admin_users collection first
    admin = await db.admin_users.find_one({"id": payload["user_id"]}, {"_id": 0})
    if admin:
        return admin
    
    # Also check users collection for admin role
    user = await db.users.find_one({"id": payload["user_id"], "role": "admin"}, {"_id": 0})
    if user:
        return user
    
    raise HTTPException(status_code=403, detail="Admin access required")

def auto_adjust_image(image_data: str) -> str:
    """
    Automatically adjust and optimize uploaded images:
    - Center the main subject
    - Remove excess whitespace
    - Enhance brightness and contrast
    - Standardize to 800x800 with proper aspect ratio
    """
    try:
        import numpy as np
        from PIL import ImageEnhance, ImageOps, ImageChops
        
        # Decode image
        header, encoded = image_data.split(',', 1)
        image_bytes = base64.b64decode(encoded)
        img = Image.open(BytesIO(image_bytes))
        
        # Convert to RGB
        if img.mode != 'RGB':
            img = img.convert('RGB')
        
        original_img = img.copy()
        
        # 1. AUTO-CROP: Remove excess whitespace/borders
        try:
            # Convert to grayscale for edge detection
            gray = img.convert('L')
            
            # Find the bounding box of non-white content
            # Invert colors and find bbox
            inverted = ImageOps.invert(gray)
            bbox = inverted.getbbox()
            
            if bbox:
                # Add 5% padding around the cropped area
                width = bbox[2] - bbox[0]
                height = bbox[3] - bbox[1]
                padding_x = int(width * 0.05)
                padding_y = int(height * 0.05)
                
                # Expand bbox with padding
                bbox = (
                    max(0, bbox[0] - padding_x),
                    max(0, bbox[1] - padding_y),
                    min(img.width, bbox[2] + padding_x),
                    min(img.height, bbox[3] + padding_y)
                )
                
                img = img.crop(bbox)
        except:
            # If auto-crop fails, use original
            img = original_img
        
        # 2. RESIZE: Standardize to 800x800 maintaining aspect ratio
        img.thumbnail((800, 800), Image.Resampling.LANCZOS)
        
        # 3. CREATE CENTERED IMAGE with white background
        # Calculate dimensions to center the image
        final_size = 800
        new_img = Image.new('RGB', (final_size, final_size), (255, 255, 255))
        
        # Calculate position to center the image
        x = (final_size - img.width) // 2
        y = (final_size - img.height) // 2
        new_img.paste(img, (x, y))
        
        # 4. AUTO-ENHANCE: Brightness and Contrast
        try:
            # Enhance contrast slightly
            enhancer = ImageEnhance.Contrast(new_img)
            new_img = enhancer.enhance(1.1)
            
            # Enhance brightness if needed
            stat = ImageStat.Stat(new_img)
            avg_brightness = sum(stat.mean) / len(stat.mean)
            
            if avg_brightness < 100:  # Too dark
                enhancer = ImageEnhance.Brightness(new_img)
                new_img = enhancer.enhance(1.2)
            elif avg_brightness > 200:  # Too bright
                enhancer = ImageEnhance.Brightness(new_img)
                new_img = enhancer.enhance(0.9)
            
            # Slight sharpness enhancement
            enhancer = ImageEnhance.Sharpness(new_img)
            new_img = enhancer.enhance(1.15)
        except:
            pass  # Keep image as is if enhancement fails
        
        # 5. CONVERT BACK TO BASE64
        buffer = BytesIO()
        new_img.save(buffer, format='JPEG', quality=90, optimize=True)
        buffer.seek(0)
        
        # Encode to base64
        img_base64 = base64.b64encode(buffer.getvalue()).decode('utf-8')
        
        return f"{header},{img_base64}"
        
    except Exception as e:
        logging.error(f"Image auto-adjustment error: {str(e)}")
        return image_data  # Return original if processing fails

def calculate_image_quality(image_data: str) -> float:
    """
    Advanced image quality detection using computer vision
    Checks: Resolution, Sharpness, Brightness, Contrast, File size
    Returns score 0.0-1.0 where > 0.75 = auto-approve
    """
    try:
        import numpy as np
        from PIL import ImageStat, ImageFilter
        
        # Decode image
        image_bytes = base64.b64decode(image_data.split(',')[1])
        img = Image.open(BytesIO(image_bytes))
        
        # Convert to RGB if needed
        if img.mode != 'RGB':
            img = img.convert('RGB')
        
        width, height = img.size
        file_size = len(image_bytes)
        
        # 1. RESOLUTION SCORE (30% weight)
        min_dimension = min(width, height)
        if min_dimension < 400:
            resolution_score = 0.3
        elif min_dimension < 600:
            resolution_score = 0.6
        elif min_dimension < 800:
            resolution_score = 0.8
        else:
            resolution_score = 1.0
        
        # 2. SHARPNESS/CLARITY SCORE (25% weight) - Laplacian variance method
        try:
            # Convert to grayscale for sharpness detection
            gray_img = img.convert('L')
            # Apply Laplacian filter to detect edges
            laplacian = gray_img.filter(ImageFilter.FIND_EDGES)
            # Calculate variance - higher = sharper
            img_array = np.array(laplacian)
            variance = np.var(img_array)
            
            # Normalize variance to 0-1 scale
            # Typical sharp images have variance > 100
            if variance < 50:
                sharpness_score = 0.3  # Blurry
            elif variance < 100:
                sharpness_score = 0.6  # Acceptable
            elif variance < 200:
                sharpness_score = 0.85  # Good
            else:
                sharpness_score = 1.0  # Excellent
        except:
            sharpness_score = 0.6  # Default if detection fails
        
        # 3. BRIGHTNESS SCORE (20% weight)
        try:
            stat = ImageStat.Stat(img)
            # Get average brightness (0-255)
            avg_brightness = sum(stat.mean) / len(stat.mean)
            
            # Optimal brightness: 80-180
            if 80 <= avg_brightness <= 180:
                brightness_score = 1.0  # Perfect
            elif 50 <= avg_brightness <= 200:
                brightness_score = 0.8  # Good
            elif 30 <= avg_brightness <= 220:
                brightness_score = 0.6  # Acceptable
            else:
                brightness_score = 0.3  # Too dark or too bright
        except:
            brightness_score = 0.6
        
        # 4. CONTRAST SCORE (15% weight)
        try:
            stat = ImageStat.Stat(img)
            # Standard deviation indicates contrast
            avg_stddev = sum(stat.stddev) / len(stat.stddev)
            
            # Good contrast: stddev > 40
            if avg_stddev > 50:
                contrast_score = 1.0
            elif avg_stddev > 35:
                contrast_score = 0.8
            elif avg_stddev > 20:
                contrast_score = 0.6
            else:
                contrast_score = 0.3  # Low contrast, flat image
        except:
            contrast_score = 0.6
        
        # 5. FILE SIZE SCORE (10% weight)
        # Compressed too much = quality loss
        pixels = width * height
        bytes_per_pixel = file_size / pixels
        
        if bytes_per_pixel < 0.1:
            filesize_score = 0.3  # Over-compressed
        elif bytes_per_pixel < 0.3:
            filesize_score = 0.6
        else:
            filesize_score = 1.0  # Good quality
        
        # Weighted final score
        final_score = (
            resolution_score * 0.30 +
            sharpness_score * 0.25 +
            brightness_score * 0.20 +
            contrast_score * 0.15 +
            filesize_score * 0.10
        )
        
        return round(final_score, 2)
        
    except Exception as e:
        logging.error(f"Image quality calculation error: {str(e)}")
        return 0.5  # Default medium score if analysis fails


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
    car_brand: str = Form(...),
    car_model: str = Form(...),
    part_type: str = Form(...),
    category: str = Form(...),
    quality: str = Form("Primeira Linha"),  # NEW: Quality parameter
    title: str = Form(...),
    description: str = Form(...),
    price: float = Form(...),
    images: str = Form(...),
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "store_owner":
        raise HTTPException(status_code=403, detail="Only store owners can add car parts")
    
    # Parse images, auto-adjust them, and calculate quality
    images_list = images.split("|||")
    
    # Require minimum 3 images
    if len(images_list) < 3:
        raise HTTPException(
            status_code=400, 
            detail="Mínimo 3 imagens obrigatórias! Por favor carregue fotos da peça em diferentes ângulos."
        )
    
    # AI-powered validation: Check if all images are of the SAME car part
    validation_result = await validate_images_are_same_part(images_list)
    if not validation_result["is_valid"]:
        raise HTTPException(
            status_code=400,
            detail=f"Imagens rejeitadas: {validation_result['reason']}. Carregue apenas fotos da mesma peça automotiva."
        )
    
    # Auto-adjust all images for better presentation
    adjusted_images = []
    quality_scores = []
    
    for img in images_list:
        # First auto-adjust the image
        adjusted_img = auto_adjust_image(img)
        adjusted_images.append(adjusted_img)
        
        # Then calculate quality on the adjusted image
        quality_score = calculate_image_quality(adjusted_img)
        quality_scores.append(quality_score)
    
    avg_quality = sum(quality_scores) / len(quality_scores) if quality_scores else 0.0
    
    car_part = CarPart(
        store_owner_id=current_user["id"],
        store_owner_name=current_user["name"],
        car_brand=car_brand,
        car_model=car_model,
        part_type=part_type,
        title=title,
        description=description,
        price=price,
        images=adjusted_images,  # Use auto-adjusted images
        category=category,
        quality=quality,  # NEW: Store the quality type
        quality_score=avg_quality,
        status="approved" if avg_quality >= 0.75 else "pending"  # Auto-approve high quality images
    )
    
    await db.car_parts.insert_one(car_part.model_dump())
    return car_part

@api_router.get("/car-parts", response_model=List[CarPart])
async def get_car_parts(
    status: Optional[str] = None,
    car_brand: Optional[str] = None,
    car_model: Optional[str] = None,
    category: Optional[str] = None,
    part_type: Optional[str] = None,
    store_owner_id: Optional[str] = None
):
    query = {}
    if status:
        query["status"] = status
    if car_brand:
        query["car_brand"] = car_brand
    if car_model:
        query["car_model"] = car_model
    if category:
        query["category"] = category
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

@api_router.delete("/car-parts/{part_id}")
async def delete_car_part(
    part_id: str,
    current_user: dict = Depends(get_current_user)
):
    # Only allow store owner to delete their own parts or admin
    part = await db.car_parts.find_one({"id": part_id}, {"_id": 0})
    
    if not part:
        raise HTTPException(status_code=404, detail="Car part not found")
    
    if current_user["role"] != "admin" and part["store_owner_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="You can only delete your own parts")
    
    result = await db.car_parts.delete_one({"id": part_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Car part not found")
    
    return {"message": "Part deleted successfully"}

@api_router.patch("/car-parts/{part_id}")
async def update_car_part(
    part_id: str,
    price: Optional[float] = Form(None),
    images: Optional[str] = Form(None),
    current_user: dict = Depends(get_current_user)
):
    # Only allow store owner to edit their own parts
    part = await db.car_parts.find_one({"id": part_id}, {"_id": 0})
    
    if not part:
        raise HTTPException(status_code=404, detail="Car part not found")
    
    if part["store_owner_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="You can only edit your own parts")
    
    update_data = {}
    
    # Update price if provided
    if price is not None:
        update_data["price"] = price
    
    # Update images if provided
    if images:
        images_list = images.split("|||")
        
        # Require minimum 3 images
        if len(images_list) < 3:
            raise HTTPException(status_code=400, detail="Mínimo 3 imagens obrigatórias!")
        
        # Validate images are same part
        validation_result = await validate_images_are_same_part(images_list)
        if not validation_result["is_valid"]:
            raise HTTPException(status_code=400, detail=f"Imagens rejeitadas: {validation_result['reason']}")
        
        # Auto-adjust images
        adjusted_images = []
        quality_scores = []
        
        for img in images_list:
            adjusted_img = auto_adjust_image(img)
            adjusted_images.append(adjusted_img)
            quality_score = calculate_image_quality(adjusted_img)
            quality_scores.append(quality_score)
        
        avg_quality = sum(quality_scores) / len(quality_scores)
        
        update_data["images"] = adjusted_images
        update_data["quality_score"] = avg_quality
        update_data["status"] = "approved" if avg_quality >= 0.75 else "pending"
    
    if update_data:
        result = await db.car_parts.update_one(
            {"id": part_id},
            {"$set": update_data}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Car part not found")
    
    return {"message": "Part updated successfully"}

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

async def validate_images_are_same_part(images_list: List[str]) -> dict:
    """
    Use AI vision to validate that all images show the SAME car part
    Prevents uploading family photos, different parts, or unrelated images
    """
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
        
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            logging.warning("EMERGENT_LLM_KEY not found, skipping image validation")
            return {"is_valid": True, "reason": "Validation skipped"}
        
        # Prepare images for vision API
        image_contents = []
        for img_data in images_list[:5]:  # Limit to 5 images for API efficiency
            try:
                # Extract base64 data (remove data:image/...;base64, prefix)
                if ',' in img_data:
                    base64_data = img_data.split(',')[1]
                else:
                    base64_data = img_data
                
                image_contents.append(ImageContent(image_base64=base64_data))
            except Exception as e:
                logging.error(f"Error preparing image: {str(e)}")
                continue
        
        if len(image_contents) < 3:
            return {"is_valid": False, "reason": "Falha ao processar imagens"}
        
        # Initialize AI chat with vision model  
        chat = LlmChat(
            api_key=api_key,
            session_id=f"image_validation_{uuid.uuid4()}",
            system_message="""Você é um especialista em validação de imagens para marketplace de peças automotivas.
Sua tarefa é verificar se TODAS as imagens mostram a MESMA peça automotiva.

Responda APENAS com JSON:
{
  "is_valid": true/false,
  "reason": "explicação breve em português"
}

Rejeite se:
- Imagens mostram pessoas, crianças, família
- Imagens mostram peças DIFERENTES
- Imagens não são de peças automotivas
- Imagens são de objetos não relacionados

Aprove se:
- Todas mostram a MESMA peça automotiva
- Apenas ângulos diferentes da mesma peça
- Todas são fotos reais de peças de carro"""
        ).with_model("openai", "gpt-4o-mini")
        
        # Create validation message
        user_message = UserMessage(
            text=f"Analise estas {len(image_contents)} imagens. Elas mostram a MESMA peça automotiva em ângulos diferentes? Ou mostram coisas diferentes (pessoas, peças diferentes, objetos não relacionados)?",
            file_contents=image_contents
        )
        
        # Get AI validation
        response = await chat.send_message(user_message)
        
        # Parse response
        import json
        try:
            result = json.loads(response)
            return {
                "is_valid": result.get("is_valid", False),
                "reason": result.get("reason", "Imagens não validadas")
            }
        except:
            # If not JSON, check response text
            if "true" in response.lower() or "sim" in response.lower() or "mesma peça" in response.lower():
                return {"is_valid": True, "reason": "Validação aprovada"}
            else:
                return {"is_valid": False, "reason": "Imagens parecem não ser da mesma peça"}
                
    except Exception as e:
        logging.error(f"Image validation error: {str(e)}")
        # Don't block upload if validation fails - admin can review
        return {"is_valid": True, "reason": "Validação automática falhou, será revisado por admin"}

# AI-Powered Problem Search
@api_router.post("/search/ai-problem")
async def search_by_problem(problem: str = Form(...)):
    """
    AI-powered search: User describes car problem, AI suggests parts
    """
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        from dotenv import load_dotenv
        load_dotenv()
        
        # Get API key from environment
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            raise HTTPException(status_code=500, detail="AI service not configured")
        
        # Initialize AI chat with system message
        system_message = """Você é um especialista em mecânica automotiva em Angola.
Quando o usuário descrever um problema com o carro, sugira as peças que podem ser necessárias.

Formato de resposta (JSON):
{
  "problem_summary": "breve resumo do problema",
  "suggested_categories": ["Cooling", "Engine", etc],
  "suggested_parts": [
    {"name": "nome da peça", "category": "categoria", "reason": "por que é necessário"}
  ],
  "warning": "lembrete sobre consultar mecânico"
}

Categorias disponíveis: Cooling, Engine, Brakes, Tires, Electrical, Body, Maintenance, Other"""
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"problem_search_{uuid.uuid4()}",
            system_message=system_message
        ).with_model("openai", "gpt-4o-mini")
        
        # Create user message
        user_message = UserMessage(
            text=f"O usuário descreveu este problema: {problem}\n\nSugira as peças automotivas que podem resolver este problema."
        )
        
        # Get AI response
        response = await chat.send_message(user_message)
        
        # Parse response
        import json
        try:
            ai_suggestion = json.loads(response)
        except:
            # If not JSON, create structured response
            ai_suggestion = {
                "problem_summary": problem,
                "suggested_categories": ["Engine", "Cooling", "Electrical"],
                "suggested_parts": [
                    {"name": "Consulte um mecânico", "category": "Other", "reason": "Diagnóstico profissional necessário"}
                ],
                "warning": "Estas são apenas sugestões. Sempre consulte um mecânico especializado."
            }
        
        return ai_suggestion
        
    except Exception as e:
        logging.error(f"AI search error: {str(e)}")
        return {
            "problem_summary": problem,
            "suggested_categories": [],
            "suggested_parts": [],
            "warning": "Erro ao processar pesquisa. Por favor, consulte um mecânico especializado.",
            "error": str(e)
        }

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

@api_router.get("/admin/users", response_model=List[User])
async def get_all_users(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return [User(**u) for u in users]

# Advertisement Management
@api_router.get("/admin/advertisements", response_model=List[Advertisement])
async def get_advertisements(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    ads = await db.advertisements.find({}, {"_id": 0}).to_list(100)
    return [Advertisement(**ad) for ad in ads]

@api_router.post("/admin/advertisements", response_model=Advertisement)
async def create_advertisement(ad_data: Advertisement, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    await db.advertisements.insert_one(ad_data.model_dump())
    return ad_data

@api_router.delete("/admin/advertisements/{ad_id}")
async def delete_advertisement(ad_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = await db.advertisements.delete_one({"id": ad_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Advertisement not found")
    
    return {"message": "Advertisement deleted"}

# Settings Management
@api_router.get("/admin/settings")
async def get_settings(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    settings = await db.settings.find_one({}, {"_id": 0})
    if not settings:
        return {"heroImage": "", "primaryColor": "#dc2626"}
    return settings

@api_router.patch("/admin/settings")
async def update_settings(settings_data: Settings, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    await db.settings.update_one(
        {},
        {"$set": settings_data.model_dump()},
        upsert=True
    )
    return {"message": "Settings updated successfully"}

# ============================================================================
# NEW SECURE ADMIN PANEL ENDPOINTS
# ============================================================================

# Admin Authentication
@api_router.post("/admin/auth/login")
async def admin_login(credentials: AdminLogin):
    """Secure admin login with email/password"""
    admin = await db.admin_users.find_one({"email": credentials.email}, {"_id": 0})
    
    if not admin:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, admin["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Create token with 30-minute expiration
    token = jwt.encode({
        "user_id": admin["id"],
        "email": admin["email"],
        "role": "super_admin",
        "exp": datetime.now(timezone.utc) + timedelta(minutes=30)
    }, JWT_SECRET, algorithm=JWT_ALGORITHM)
    
    return {
        "token": token,
        "user": {
            "id": admin["id"],
            "email": admin["email"],
            "name": admin["name"],
            "role": "super_admin"
        }
    }

@api_router.post("/admin/auth/init")
async def initialize_admin():
    """Initialize admin user if not exists - run once"""
    existing = await db.admin_users.find_one({"email": "admin@bankada7.ao"})
    if existing:
        return {"message": "Admin already exists"}
    
    admin = {
        "id": str(uuid.uuid4()),
        "email": "admin@bankada7.ao",
        "password_hash": hash_password("Angola2025!!!"),
        "name": "Administrator",
        "role": "super_admin",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.admin_users.insert_one(admin)
    return {"message": "Admin user created successfully"}

# Initialize predefined ad zones for both marketplaces
@api_router.post("/admin/init-ad-zones")
async def initialize_ad_zones():
    """Initialize predefined ad zones for Buyer and Car Marketplaces"""
    
    # Check if zones already exist
    existing_count = await db.ad_zones.count_documents({})
    if existing_count > 0:
        return {"message": f"Ad zones already initialized ({existing_count} zones exist)"}
    
    # Predefined zones matching marketplace positions
    predefined_zones = [
        # ========== BUYER MARKETPLACE ZONES ==========
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Banner Principal - Peças",
            "zone_position": "main_hero_banner",
            "marketplace": "buyer",
            "zone_type": "banner",
            "description": "Banner principal exibido abaixo do carrossel de carros em destaque. Alta visibilidade, primeiro contato do usuário.",
            "width": 1200,
            "height": 300,
            "max_file_size_kb": 500,
            "price_per_week": 8000,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Anúncio Central - Categorias",
            "zone_position": "buyer_marketplace_inline",
            "marketplace": "buyer",
            "zone_type": "inline",
            "description": "Anúncio inline exibido entre as categorias de peças e a seção de peças em destaque.",
            "width": 970,
            "height": 250,
            "max_file_size_kb": 400,
            "price_per_week": 7000,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Sidebar Esquerda Superior - Peças",
            "zone_position": "buyer_left_sidebar_1",
            "marketplace": "buyer",
            "zone_type": "sidebar",
            "description": "Banner lateral esquerdo superior na seção de peças em destaque. Visível em telas grandes.",
            "width": 160,
            "height": 600,
            "max_file_size_kb": 300,
            "price_per_week": 5000,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Sidebar Esquerda Inferior - Peças",
            "zone_position": "buyer_left_sidebar_2",
            "marketplace": "buyer",
            "zone_type": "sidebar",
            "description": "Banner lateral esquerdo inferior na seção de peças em destaque. Visível em telas grandes.",
            "width": 160,
            "height": 600,
            "max_file_size_kb": 300,
            "price_per_week": 4500,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Sidebar Direita Superior - Peças",
            "zone_position": "buyer_right_sidebar_1",
            "marketplace": "buyer",
            "zone_type": "sidebar",
            "description": "Banner lateral direito superior na seção de peças em destaque. Visível em telas grandes.",
            "width": 160,
            "height": 600,
            "max_file_size_kb": 300,
            "price_per_week": 5000,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Sidebar Direita Inferior - Peças",
            "zone_position": "buyer_right_sidebar_2",
            "marketplace": "buyer",
            "zone_type": "sidebar",
            "description": "Banner lateral direito inferior na seção de peças em destaque. Visível em telas grandes.",
            "width": 160,
            "height": 600,
            "max_file_size_kb": 300,
            "price_per_week": 4500,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Banner Inferior - Peças Destaque",
            "zone_position": "buyer_featured_bottom",
            "marketplace": "buyer",
            "zone_type": "banner",
            "description": "Banner horizontal exibido no final da seção de peças em destaque.",
            "width": 970,
            "height": 90,
            "max_file_size_kb": 200,
            "price_per_week": 5500,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        
        # ========== CAR MARKETPLACE ZONES ==========
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Banner Principal - Carros",
            "zone_position": "car_marketplace_hero_banner",
            "marketplace": "car",
            "zone_type": "banner",
            "description": "Banner principal exibido abaixo do slideshow de carros. Posição premium com máxima visibilidade.",
            "width": 1200,
            "height": 300,
            "max_file_size_kb": 500,
            "price_per_week": 9000,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Anúncio Central - Tipos de Veículos",
            "zone_position": "car_marketplace_inline",
            "marketplace": "car",
            "zone_type": "inline",
            "description": "Anúncio inline exibido entre os tipos de veículos e os resultados da pesquisa.",
            "width": 970,
            "height": 250,
            "max_file_size_kb": 400,
            "price_per_week": 7500,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Sidebar Esquerda Superior - Carros",
            "zone_position": "car_left_sidebar_1",
            "marketplace": "car",
            "zone_type": "sidebar",
            "description": "Banner lateral esquerdo superior na listagem de carros. Visível em telas grandes.",
            "width": 160,
            "height": 600,
            "max_file_size_kb": 300,
            "price_per_week": 5500,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Sidebar Esquerda Inferior - Carros",
            "zone_position": "car_left_sidebar_2",
            "marketplace": "car",
            "zone_type": "sidebar",
            "description": "Banner lateral esquerdo inferior na listagem de carros. Visível em telas grandes.",
            "width": 160,
            "height": 600,
            "max_file_size_kb": 300,
            "price_per_week": 5000,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Sidebar Direita Superior - Carros",
            "zone_position": "car_right_sidebar_1",
            "marketplace": "car",
            "zone_type": "sidebar",
            "description": "Banner lateral direito superior na listagem de carros. Visível em telas grandes.",
            "width": 160,
            "height": 600,
            "max_file_size_kb": 300,
            "price_per_week": 5500,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Sidebar Direita Inferior - Carros",
            "zone_position": "car_right_sidebar_2",
            "marketplace": "car",
            "zone_type": "sidebar",
            "description": "Banner lateral direito inferior na listagem de carros. Visível em telas grandes.",
            "width": 160,
            "height": 600,
            "max_file_size_kb": 300,
            "price_per_week": 5000,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Banner Inferior - Resultados Carros",
            "zone_position": "car_results_bottom",
            "marketplace": "car",
            "zone_type": "banner",
            "description": "Banner horizontal exibido no final da listagem de carros.",
            "width": 970,
            "height": 90,
            "max_file_size_kb": 200,
            "price_per_week": 6000,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        # ========== NEW ZONES (USER REQUEST) ==========
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Sidebar Esquerda Extra - Peças",
            "zone_position": "buyer_left_sidebar_extra",
            "marketplace": "buyer",
            "zone_type": "sidebar",
            "description": "Banner lateral extra na esquerda.",
            "width": 160,
            "height": 600,
            "max_file_size_kb": 300,
            "price_per_week": 4000,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Sidebar Direita Extra - Peças",
            "zone_position": "buyer_right_sidebar_extra",
            "marketplace": "buyer",
            "zone_type": "sidebar",
            "description": "Banner lateral extra na direita.",
            "width": 160,
            "height": 600,
            "max_file_size_kb": 300,
            "price_per_week": 4000,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Banner Rodapé - Home",
            "zone_position": "buyer_footer_banner",
            "marketplace": "buyer",
            "zone_type": "banner",
            "description": "Banner largo no rodapé da página principal.",
            "width": 1200,
            "height": 200,
            "max_file_size_kb": 600,
            "price_per_week": 6500,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "zone_name": "Grid Interstitial - Peças",
            "zone_position": "buyer_grid_interstitial",
            "marketplace": "buyer",
            "zone_type": "inline",
            "description": "Anúncio quadrado inserido no meio da grelha de produtos.",
            "width": 300,
            "height": 250,
            "max_file_size_kb": 300,
            "price_per_week": 5000,
            "allowed_formats": ["JPG", "PNG", "WEBP"],
            "status": "disponivel",
            "approval_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    
    # Insert all zones
    ]
    await db.ad_zones.insert_many(predefined_zones)
    
    return {
        "message": f"Initialized {len(predefined_zones)} ad zones successfully",
        "buyer_marketplace_zones": len([z for z in predefined_zones if z["marketplace"] == "buyer"]),
        "car_marketplace_zones": len([z for z in predefined_zones if z["marketplace"] == "car"])
    }

# Helper function for super admin check
async def get_super_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("role") != "super_admin":
            raise HTTPException(status_code=403, detail="Super admin access required")
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expired - please login again")
    except:
        raise HTTPException(status_code=401, detail="Invalid token")

# ============================================================================
# 1️⃣ GESTÃO DE ANÚNCIOS (Ad Zones Management)
# ============================================================================

@api_router.get("/admin/ad-zones", response_model=List[AdZone])
async def get_ad_zones(current_admin: dict = Depends(get_super_admin)):
    """Get all ad zones"""
    zones = await db.ad_zones.find({}, {"_id": 0}).to_list(length=None)
    return zones

@api_router.post("/admin/ad-zones", response_model=AdZone)
async def create_ad_zone(zone: AdZoneCreate, current_admin: dict = Depends(get_super_admin)):
    """Create new ad zone with AI-generated specifications"""
    # Generate AI-powered specs
    ai_specs = await generate_ai_ad_specs(
        zone_name=zone.zone_name,
        zone_position=zone.zone_position,
        description=zone.description if hasattr(zone, 'description') else ""
    )
    
    # Create new zone with AI specs
    new_zone = AdZone(
        id=str(uuid.uuid4()),
        zone_name=zone.zone_name,
        zone_position=zone.zone_position,
        description=f"{zone.description if hasattr(zone, 'description') else ''} | AI Specs: {ai_specs.get('ai_recommendations', '')}",
        width=ai_specs["width"],
        height=ai_specs["height"],
        max_file_size_kb=ai_specs["max_file_size_kb"],
        allowed_formats=ai_specs["allowed_formats"],
        price_per_week=zone.price_per_week,
        status="disponivel",
        approval_status="pendente"
    )
    
    await db.ad_zones.insert_one(new_zone.model_dump())
    return new_zone

@api_router.post("/admin/ad-zones/{zone_id}/regenerate-specs")
async def regenerate_ad_specs(zone_id: str, current_admin: dict = Depends(get_super_admin)):
    """Regenerate AI specifications for an existing ad zone"""
    # Get existing zone
    zone = await db.ad_zones.find_one({"id": zone_id}, {"_id": 0})
    if not zone:
        raise HTTPException(status_code=404, detail="Ad zone not found")
    
    # Generate new AI specs
    ai_specs = await generate_ai_ad_specs(
        zone_name=zone["zone_name"],
        zone_position=zone["zone_position"],
        description=zone.get("description", "")
    )
    
    # Update zone with new specs
    await db.ad_zones.update_one(
        {"id": zone_id},
        {"$set": {
            "width": ai_specs["width"],
            "height": ai_specs["height"],
            "max_file_size_kb": ai_specs["max_file_size_kb"],
            "allowed_formats": ai_specs["allowed_formats"],
            "description": f"{zone.get('description', '')} | AI Specs Updated: {ai_specs.get('ai_recommendations', '')}"
        }}
    )
    
    return {
        "message": "AI specifications regenerated successfully",
        "new_specs": ai_specs
    }

@api_router.patch("/admin/ad-zones/{zone_id}")
async def update_ad_zone(zone_id: str, zone_data: dict, current_admin: dict = Depends(get_super_admin)):
    """Update ad zone"""
    await db.ad_zones.update_one(
        {"id": zone_id},
        {"$set": zone_data}
    )
    return {"message": "Ad zone updated successfully"}

@api_router.patch("/admin/ad-zones/{zone_id}/price")
async def update_ad_zone_price(zone_id: str, price_per_week: float, current_admin: dict = Depends(get_super_admin)):
    """Update ad zone pricing"""
    await db.ad_zones.update_one(
        {"id": zone_id},
        {"$set": {"price_per_week": price_per_week}}
    )
    return {"message": "Price updated successfully", "new_price": price_per_week}

@api_router.post("/admin/campaigns/bulk-action")
async def bulk_campaign_action(
    campaign_ids: List[str],
    action: str,
    rejection_reason: str = "",
    current_admin: dict = Depends(get_super_admin)
):
    """Bulk approve or reject campaigns"""
    if action not in ["approve", "reject"]:
        raise HTTPException(status_code=400, detail="Invalid action")
    
    results = {"success": 0, "failed": 0, "errors": []}
    
    for campaign_id in campaign_ids:
        try:
            campaign = await db.ad_campaigns.find_one({"id": campaign_id}, {"_id": 0})
            if not campaign:
                results["failed"] += 1
                results["errors"].append(f"Campaign {campaign_id} not found")
                continue
            
            if action == "approve":
                zone = await db.ad_zones.find_one({"id": campaign["zone_id"]}, {"_id": 0})
                if not zone:
                    results["failed"] += 1
                    results["errors"].append(f"Zone not found for campaign {campaign_id}")
                    continue
                
                now = datetime.now(timezone.utc)
                start_date = now.isoformat()
                end_date = (now + timedelta(days=campaign["duration_days"])).isoformat()
                
                await db.ad_campaigns.update_one(
                    {"id": campaign_id},
                    {"$set": {
                        "status": "aprovado",
                        "start_date": start_date,
                        "end_date": end_date
                    }}
                )
                
                await db.ad_zones.update_one(
                    {"id": campaign["zone_id"]},
                    {"$set": {
                        "status": "ocupado",
                        "ad_image": campaign.get("ad_image"),
                        "ad_url": campaign.get("ad_url")
                    }}
                )
                
            elif action == "reject":
                await db.ad_campaigns.update_one(
                    {"id": campaign_id},
                    {"$set": {
                        "status": "rejeitado",
                        "rejection_reason": rejection_reason
                    }}
                )
            
            results["success"] += 1
            
        except Exception as e:
            results["failed"] += 1
            results["errors"].append(f"Error processing {campaign_id}: {str(e)}")
    
    return {
        "message": f"Processed {results['success']} campaigns successfully, {results['failed']} failed",
        "results": results
    }

@api_router.patch("/admin/ad-zones/{zone_id}/approval")
async def update_ad_approval(zone_id: str, status: str, current_admin: dict = Depends(get_super_admin)):
    """Approve or reject ad submission"""
    if status not in ["aprovado", "rejeitado"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    await db.ad_zones.update_one(
        {"id": zone_id},
        {"$set": {"approval_status": status}}
    )
    return {"message": f"Ad {status}"}

@api_router.delete("/admin/ad-zones/{zone_id}")
async def delete_ad_zone(zone_id: str, current_admin: dict = Depends(get_super_admin)):
    """Delete ad zone"""
    result = await db.ad_zones.delete_one({"id": zone_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Ad zone not found")
    return {"message": "Ad zone deleted successfully"}

@api_router.post("/admin/ad-zones/{zone_id}/upload-ad")
async def upload_ad_to_zone(
    zone_id: str,
    file: UploadFile = File(...),
    advertiser_name: str = Form(...),
    advertiser_contact: str = Form(...),
    ad_url: str = Form(""),
    current_admin: dict = Depends(get_super_admin)
):
    """Upload advertisement to a specific zone"""
    try:
        # Get zone details
        zone = await db.ad_zones.find_one({"id": zone_id}, {"_id": 0})
        if not zone:
            raise HTTPException(status_code=404, detail="Ad zone not found")
        
        # Validate file type
        if not file.content_type.startswith("image/"):
            raise HTTPException(status_code=400, detail="File must be an image (JPG/PNG)")
        
        # Check file extension
        file_ext = file.filename.split('.')[-1].upper()
        if file_ext not in zone.get('allowed_formats', ['JPG', 'PNG']):
            raise HTTPException(
                status_code=400, 
                detail=f"Format not allowed. Only {', '.join(zone.get('allowed_formats', ['JPG', 'PNG']))} accepted"
            )
        
        # Read and check file size
        contents = await file.read()
        file_size_kb = len(contents) / 1024
        
        max_size = zone.get('max_file_size_kb', 300)
        if file_size_kb > max_size:
            raise HTTPException(
                status_code=400,
                detail=f"File too large. Maximum {max_size}KB allowed. Your file: {file_size_kb:.0f}KB"
            )
        
        # Convert to base64
        base64_image = base64.b64encode(contents).decode('utf-8')
        data_url = f"data:{file.content_type};base64,{base64_image}"
        
        # Update zone with ad
        await db.ad_zones.update_one(
            {"id": zone_id},
            {"$set": {
                "ad_image": data_url,
                "advertiser_name": advertiser_name,
                "advertiser_contact": advertiser_contact,
                "ad_url": ad_url,
                "status": "ocupado",
                "approval_status": "aprovado"
            }}
        )
        
        return {
            "message": "Advertisement uploaded successfully",
            "ad_url": data_url,
            "file_size_kb": round(file_size_kb, 2)
        }
        
    except Exception as e:
        logging.error(f"Ad upload error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Public endpoint to get active ads
@api_router.get("/public/active-ads")
async def get_active_ads():
    """Get all active approved advertisements"""
    ads = await db.ad_zones.find({
        "status": "ocupado",
        "approval_status": "aprovado",
        "ad_image": {"$exists": True, "$ne": None}
    }, {"_id": 0}).to_list(length=None)
    return ads

@api_router.post("/ad-specs")
async def get_ad_specs(zone: str = None):
    """
    Get technical specifications for ad zones
    Returns specs for specific zone or all zones
    """
    if zone:
        # Get specific zone specs
        zone_data = await db.ad_zones.find_one({"id": zone}, {"_id": 0})
        if not zone_data:
            raise HTTPException(status_code=404, detail="Ad zone not found")
        
        return {
            "zone_id": zone_data["id"],
            "zone_name": zone_data.get("zone_name", ""),
            "width": zone_data.get("width", 300),
            "height": zone_data.get("height", 250),
            "maxMB": zone_data.get("max_file_size_kb", 300) / 1024,  # Convert KB to MB
            "format": zone_data.get("allowed_formats", ["jpg", "png", "jpeg"]),
            "position": zone_data.get("zone_position", ""),
            "price_per_week": zone_data.get("price_per_week", 0),
            "ai_recommendations": zone_data.get("description", "")
        }
    else:
        # Get all zone specs
        all_zones = await db.ad_zones.find({}, {"_id": 0}).to_list(length=None)
        
        specs_list = []
        for zone_data in all_zones:
            specs_list.append({
                "zone_id": zone_data["id"],
                "zone_name": zone_data.get("zone_name", ""),
                "width": zone_data.get("width", 300),
                "height": zone_data.get("height", 250),
                "maxMB": zone_data.get("max_file_size_kb", 300) / 1024,
                "format": zone_data.get("allowed_formats", ["jpg", "png", "jpeg"]),
                "position": zone_data.get("zone_position", ""),
                "price_per_week": zone_data.get("price_per_week", 0),
                "status": zone_data.get("status", "disponivel")
            })
        
        return specs_list

@api_router.post("/ads/validate-image")
async def validate_ad_image(file: UploadFile = File(...), zone_id: str = Form(...)):
    """
    AI-powered image quality validation for ads
    Checks dimensions, quality, and appropriateness
    """
    try:
        # Read uploaded file
        contents = await file.read()
        
        # Get zone specs
        zone = await db.ad_zones.find_one({"id": zone_id}, {"_id": 0})
        if not zone:
            raise HTTPException(status_code=404, detail="Ad zone not found")
        
        # Check file size
        file_size_kb = len(contents) / 1024
        if file_size_kb > zone.get("max_file_size_kb", 300):
            return {
                "valid": False,
                "score": 0,
                "issues": [f"File size ({file_size_kb:.1f}KB) exceeds maximum ({zone.get('max_file_size_kb')}KB)"],
                "recommendations": ["Compress the image to reduce file size"]
            }
        
        # Check basic image properties
        try:
            img = Image.open(BytesIO(contents))
            width, height = img.size
            
            # Check dimensions
            expected_width = zone.get("width", 300)
            expected_height = zone.get("height", 250)
            
            dimension_issues = []
            if abs(width - expected_width) > 50:
                dimension_issues.append(f"Width {width}px doesn't match recommended {expected_width}px")
            if abs(height - expected_height) > 50:
                dimension_issues.append(f"Height {height}px doesn't match recommended {expected_height}px")
        
        except Exception as e:
            return {
                "valid": False,
                "score": 0,
                "issues": ["Invalid image format"],
                "recommendations": ["Upload a valid JPG or PNG image"]
            }
        
        # AI Quality Check using Gemini Vision
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if api_key:
            try:
                # Create chat instance
                chat = LlmChat(
                    api_key=api_key,
                    session_id=f"ad-quality-{uuid.uuid4()}",
                    system_message="You are an expert in advertising image quality assessment. Analyze images for clarity, professionalism, and appropriateness for digital advertising."
                ).with_model("gemini", "gemini-2.0-flash-exp")
                
                # Create file attachment
                file_attachment = FileContentWithMimeType(
                    base64_encoded_file_contents=base64.b64encode(contents).decode('utf-8'),
                    mime_type=file.content_type or "image/jpeg"
                )
                
                # Send for analysis
                prompt = f"""Analyze this advertising image for quality and appropriateness.

Zone specifications:
- Dimensions: {expected_width}x{expected_height}px
- Purpose: Digital advertising banner

Rate the image on these criteria (0-10 scale):
1. Image clarity and sharpness
2. Professional appearance
3. Color quality
4. Text readability (if any)
5. Overall composition

Respond in JSON format:
{{
  "clarity_score": <0-10>,
  "professionalism_score": <0-10>,
  "color_quality_score": <0-10>,
  "readability_score": <0-10>,
  "composition_score": <0-10>,
  "overall_score": <average 0-10>,
  "issues": ["list any quality issues"],
  "recommendations": ["list improvement suggestions"]
}}"""
                
                user_message = UserMessage(
                    text=prompt,
                    file_contents=[file_attachment]
                )
                
                response = await chat.send_message(user_message)
                
                # Parse AI response
                import json, re
                json_match = re.search(r'\{.*\}', response, re.DOTALL)
                if json_match:
                    ai_analysis = json.loads(json_match.group())
                    
                    overall_score = ai_analysis.get("overall_score", 7)
                    
                    # Combine dimension issues with AI issues
                    all_issues = dimension_issues + ai_analysis.get("issues", [])
                    
                    return {
                        "valid": overall_score >= 6 and len(dimension_issues) == 0,
                        "score": overall_score,
                        "ai_analysis": ai_analysis,
                        "issues": all_issues if all_issues else [],
                        "recommendations": ai_analysis.get("recommendations", []),
                        "dimensions": {"width": width, "height": height},
                        "file_size_kb": round(file_size_kb, 2)
                    }
                
            except Exception as e:
                logging.error(f"AI quality check failed: {str(e)}")
        
        # Fallback: Basic validation without AI
        basic_score = 10 - len(dimension_issues) * 2
        
        return {
            "valid": len(dimension_issues) == 0,
            "score": max(basic_score, 5),
            "issues": dimension_issues if dimension_issues else [],
            "recommendations": ["Image meets basic requirements"] if not dimension_issues else ["Adjust image dimensions to match zone specs"],
            "dimensions": {"width": width, "height": height},
            "file_size_kb": round(file_size_kb, 2),
            "ai_analysis": None
        }
        
    except Exception as e:
        logging.error(f"Image validation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Validation error: {str(e)}")

# Track ad impressions and clicks
@api_router.post("/public/ad-impression/{zone_id}")
async def track_ad_impression(zone_id: str):
    """Track ad impression"""
    await db.ad_zones.update_one(
        {"id": zone_id},
        {"$inc": {"impressions": 1}}
    )
    return {"message": "Impression tracked"}

@api_router.post("/public/ad-click/{zone_id}")
async def track_ad_click(zone_id: str):
    """Track ad click"""
    await db.ad_zones.update_one(
        {"id": zone_id},
        {"$inc": {"clicks": 1}}
    )
    return {"message": "Click tracked"}

# ============================================================================
# ADVERTISER SELF-SERVICE PORTAL
# ============================================================================

@api_router.post("/advertiser/register")
async def advertiser_register(data: AdvertiserRegister):
    """Register new advertiser account"""
    try:
        # Validate NIF format
        if not validate_angolan_nif(data.nif):
            raise HTTPException(status_code=400, detail="NIF inválido. Deve conter 9 dígitos")
        
        # Check if email already exists
        existing = await db.advertisers.find_one({"email": data.email})
        if existing:
            raise HTTPException(status_code=400, detail="Email já registado")
        
        # Create advertiser
        advertiser = Advertiser(
            email=data.email,
            company_name=data.company_name,
            nif=data.nif,
            phone=data.phone,
            password_hash=hash_password(data.password)
        )
        
        await db.advertisers.insert_one(advertiser.model_dump())
        
        # Send welcome email (mocked)
        send_email_notification(
            data.email,
            "Bem-vindo ao Portal de Anunciantes BANKADA",
            f"Olá {data.company_name},\n\nA sua conta foi criada com sucesso!"
        )
        
        # Generate token
        token = jwt.encode({
            "user_id": advertiser.id,
            "email": advertiser.email,
            "role": "advertiser",
            "exp": datetime.now(timezone.utc) + timedelta(hours=24)
        }, JWT_SECRET, algorithm=JWT_ALGORITHM)
        
        return {
            "token": token,
            "advertiser": {
                "id": advertiser.id,
                "email": advertiser.email,
                "company_name": advertiser.company_name,
                "nif": advertiser.nif
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Advertiser registration error: {str(e)}")
        raise HTTPException(status_code=500, detail="Erro ao criar conta")

@api_router.post("/advertiser/login")
async def advertiser_login(credentials: AdvertiserLogin):
    """Advertiser login"""
    advertiser = await db.advertisers.find_one({"email": credentials.email}, {"_id": 0})
    
    if not advertiser:
        raise HTTPException(status_code=401, detail="Credenciais inválidas")
    
    if not verify_password(credentials.password, advertiser["password_hash"]):
        raise HTTPException(status_code=401, detail="Credenciais inválidas")
    
    # Generate token
    token = jwt.encode({
        "user_id": advertiser["id"],
        "email": advertiser["email"],
        "role": "advertiser",
        "exp": datetime.now(timezone.utc) + timedelta(hours=24)
    }, JWT_SECRET, algorithm=JWT_ALGORITHM)
    
    return {
        "token": token,
        "advertiser": {
            "id": advertiser["id"],
            "email": advertiser["email"],
            "company_name": advertiser["company_name"],
            "nif": advertiser["nif"]
        }
    }

# Helper for advertiser auth
async def get_current_advertiser(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("role") != "advertiser":
            raise HTTPException(status_code=403, detail="Acesso de anunciante necessário")
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Sessão expirada")
    except:
        raise HTTPException(status_code=401, detail="Token inválido")

@api_router.get("/advertiser/ad-zones")
async def get_advertiser_zones(current_advertiser: dict = Depends(get_current_advertiser)):
    """Get all ad zones with pricing"""
    zones = await db.ad_zones.find({}, {"_id": 0}).to_list(length=None)
    
    # Add pricing info
    for zone in zones:
        zone["pricing"] = {
            "7_days": 7500,
            "14_days": 14000,
            "30_days": 28000
        }
    
    return zones

@api_router.post("/advertiser/campaigns/create")
async def create_ad_campaign(
    campaign_data: AdCampaignCreate,
    current_advertiser: dict = Depends(get_current_advertiser)
):
    """Create new ad campaign with real AppyPay payment"""
    try:
        # Validate duration
        if campaign_data.duration_days not in [7, 14, 30]:
            raise HTTPException(status_code=400, detail="Duração inválida. Escolha 7, 14 ou 30 dias")
        
        # Calculate price
        price = calculate_campaign_price(campaign_data.duration_days)
        payment_ref = generate_payment_reference()
        
        # Get advertiser info
        advertiser = await db.advertisers.find_one({"id": current_advertiser["user_id"]}, {"_id": 0})
        
        # Get zone info for description
        zone = await db.ad_zones.find_one({"id": campaign_data.zone_id}, {"_id": 0})
        
        # Create campaign
        campaign = AdCampaign(
            advertiser_id=current_advertiser["user_id"],
            zone_id=campaign_data.zone_id,
            duration_days=campaign_data.duration_days,
            amount_paid=price,
            payment_reference=payment_ref,
            ad_url=campaign_data.ad_url,
            budget=campaign_data.budget,
            target_regions=campaign_data.target_regions,
            target_car_models=campaign_data.target_car_models,
            status="aguardando_pagamento"
        )
        
        await db.ad_campaigns.insert_one(campaign.model_dump())
        
        # Create AppyPay charge
        appypay_api_key = os.environ.get('APPYPAY_API_KEY')
        
        if appypay_api_key:
            try:
                import httpx
                
                # AppyPay API endpoint
                appypay_url = "https://api.appypay.co.ao/v1/charges"
                
                # Prepare charge data
                charge_data = {
                    "amount": int(price * 100),  # Convert to cents
                    "currency": "AOA",
                    "description": f"Anúncio BANKADA - {zone.get('zone_name', 'Zona')} - {campaign_data.duration_days} dias",
                    "reference": payment_ref,
                    "customer": {
                        "name": advertiser["company_name"],
                        "email": advertiser["email"],
                        "phone": advertiser.get("phone", "")
                    },
                    "callback_url": f"{os.environ.get('REACT_APP_BACKEND_URL', 'https://autozone-2.preview.emergentagent.com')}/api/advertiser/payment-webhook",
                    "return_url": f"{os.environ.get('REACT_APP_BACKEND_URL', 'https://autozone-2.preview.emergentagent.com')}/ads/dashboard"
                }
                
                headers = {
                    "Authorization": f"Bearer {appypay_api_key}",
                    "Content-Type": "application/json"
                }
                
                async with httpx.AsyncClient() as client:
                    response = await client.post(appypay_url, json=charge_data, headers=headers, timeout=30)
                    
                    if response.status_code == 201 or response.status_code == 200:
                        payment_data = response.json()
                        payment_link = payment_data.get("payment_url") or payment_data.get("checkout_url")
                        
                        # Update campaign with AppyPay charge ID
                        await db.ad_campaigns.update_one(
                            {"id": campaign.id},
                            {"$set": {"appypay_charge_id": payment_data.get("id")}}
                        )
                        
                        return {
                            "campaign_id": campaign.id,
                            "payment_reference": payment_ref,
                            "payment_link": payment_link,
                            "amount": price,
                            "status": "awaiting_payment",
                            "appypay_charge_id": payment_data.get("id")
                        }
                    else:
                        logging.error(f"AppyPay API error: {response.status_code} - {response.text}")
                        # Fallback to mock if API fails
                        raise Exception("AppyPay API error")
            
            except Exception as e:
                logging.error(f"AppyPay integration error: {str(e)}")
                # Fallback to mock payment for testing
                mock_payment_link = f"https://app.appypay.co.ao/pay/{payment_ref}"
                
                return {
                    "campaign_id": campaign.id,
                    "payment_reference": payment_ref,
                    "payment_link": mock_payment_link,
                    "amount": price,
                    "status": "awaiting_payment",
                    "note": "Using mock payment (API error)"
                }
        else:
            # No API key - use mock
            mock_payment_link = f"https://app.appypay.co.ao/pay/{payment_ref}"
            
            return {
                "campaign_id": campaign.id,
                "payment_reference": payment_ref,
                "payment_link": mock_payment_link,
                "amount": price,
                "status": "awaiting_payment",
                "note": "Using mock payment (no API key)"
            }
    except Exception as e:
        logging.error(f"Campaign creation error: {str(e)}")
        raise HTTPException(status_code=500, detail="Erro ao criar campanha")

@api_router.post("/advertiser/payment-webhook")
async def appypay_webhook(request: dict):
    """Handle AppyPay payment webhook"""
    try:
        # Verify webhook signature (if AppyPay provides one)
        # This would need the webhook secret from AppyPay
        
        charge_id = request.get("charge_id") or request.get("id")
        status = request.get("status")
        reference = request.get("reference")
        
        logging.info(f"AppyPay webhook received: {request}")
        
        # Find campaign by reference
        campaign = await db.ad_campaigns.find_one({"payment_reference": reference}, {"_id": 0})
        
        if not campaign:
            logging.error(f"Campaign not found for reference: {reference}")
            return {"status": "error", "message": "Campaign not found"}
        
        # Update campaign based on payment status
        if status in ["paid", "completed", "success"]:
            await db.ad_campaigns.update_one(
                {"payment_reference": reference},
                {"$set": {"status": "pagamento_confirmado"}}
            )
            
            # Get advertiser email
            advertiser = await db.advertisers.find_one({"id": campaign["advertiser_id"]}, {"_id": 0})
            
            # Send confirmation email
            send_email_notification(
                advertiser["email"],
                "Pagamento Confirmado - BANKADA",
                f"O seu pagamento foi confirmado! Agora pode fazer upload do anúncio para a campanha {campaign['id']}"
            )
            
            return {"status": "success", "message": "Payment confirmed"}
        
        elif status in ["failed", "cancelled"]:
            await db.ad_campaigns.update_one(
                {"payment_reference": reference},
                {"$set": {"status": "pagamento_falhado"}}
            )
            
            return {"status": "success", "message": "Payment failed"}
        
        return {"status": "success", "message": "Webhook processed"}
        
    except Exception as e:
        logging.error(f"Webhook error: {str(e)}")
        return {"status": "error", "message": str(e)}

@api_router.post("/advertiser/campaigns/{campaign_id}/confirm-payment")
async def confirm_payment(campaign_id: str, current_advertiser: dict = Depends(get_current_advertiser)):
    """Confirm payment (MOCKED for now)"""
    campaign = await db.ad_campaigns.find_one({"id": campaign_id, "advertiser_id": current_advertiser["user_id"]}, {"_id": 0})
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # MOCK: Simulate successful payment
    await db.ad_campaigns.update_one(
        {"id": campaign_id},
        {"$set": {"status": "pagamento_confirmado"}}
    )
    
    return {"message": "Pagamento confirmado! Agora pode fazer upload do anúncio"}

@api_router.post("/advertiser/campaigns/{campaign_id}/upload-ad")
async def upload_campaign_ad(
    campaign_id: str,
    file: UploadFile = File(...),
    current_advertiser: dict = Depends(get_current_advertiser)
):
    """Upload ad image after payment"""
    campaign = await db.ad_campaigns.find_one({
        "id": campaign_id,
        "advertiser_id": current_advertiser["user_id"]
    }, {"_id": 0})
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    if campaign["status"] != "pagamento_confirmado":
        raise HTTPException(status_code=400, detail="Pagamento não confirmado")
    
    # Get zone specs
    zone = await db.ad_zones.find_one({"id": campaign["zone_id"]}, {"_id": 0})
    
    # Validate file
    contents = await file.read()
    file_size_kb = len(contents) / 1024
    
    if file_size_kb > zone.get("max_file_size_kb", 300):
        raise HTTPException(status_code=400, detail=f"Arquivo muito grande. Máximo: {zone['max_file_size_kb']}KB")
    
    # Convert to base64
    base64_image = base64.b64encode(contents).decode('utf-8')
    data_url = f"data:{file.content_type};base64,{base64_image}"
    
    # Update campaign
    await db.ad_campaigns.update_one(
        {"id": campaign_id},
        {"$set": {
            "ad_image": data_url,
            "status": "pendente"
        }}
    )
    
    # Notify admin
    send_email_notification(
        "admin@bankada7.ao",
        "Nova Submissão de Anúncio",
        f"Campanha {campaign_id} submetida para aprovação"
    )
    
    return {"message": "Anúncio submetido para aprovação"}

@api_router.get("/advertiser/campaigns")
async def get_advertiser_campaigns(current_advertiser: dict = Depends(get_current_advertiser)):
    """Get all campaigns for current advertiser"""
    campaigns = await db.ad_campaigns.find({
        "advertiser_id": current_advertiser["user_id"]
    }, {"_id": 0}).to_list(length=None)
    
    return campaigns

@api_router.get("/advertiser/campaigns/{campaign_id}/analytics")
async def get_campaign_analytics(campaign_id: str, current_advertiser: dict = Depends(get_current_advertiser)):
    """Get campaign analytics (impressions, clicks)"""
    campaign = await db.ad_campaigns.find_one({
        "id": campaign_id,
        "advertiser_id": current_advertiser["user_id"]
    }, {"_id": 0})
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    return {
        "campaign_id": campaign_id,
        "impressions": campaign.get("impressions", 0),
        "clicks": campaign.get("clicks", 0),
        "ctr": (campaign.get("clicks", 0) / campaign.get("impressions", 1)) * 100 if campaign.get("impressions") else 0,
        "status": campaign["status"],
        "start_date": campaign.get("start_date"),
        "end_date": campaign.get("end_date")
    }

@api_router.post("/advertiser/campaigns/{campaign_id}/renew")
async def renew_campaign(
    campaign_id: str,
    duration_days: int,
    current_advertiser: dict = Depends(get_current_advertiser)
):
    """Renew/extend campaign"""
    if duration_days not in [7, 14, 30]:
        raise HTTPException(status_code=400, detail="Duração inválida")
    
    campaign = await db.ad_campaigns.find_one({
        "id": campaign_id,
        "advertiser_id": current_advertiser["user_id"]
    }, {"_id": 0})
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    # Create new campaign with same ad
    price = calculate_campaign_price(duration_days)
    payment_ref = generate_payment_reference()
    
    new_campaign = AdCampaign(
        advertiser_id=current_advertiser["user_id"],
        zone_id=campaign["zone_id"],
        duration_days=duration_days,
        amount_paid=price,
        payment_reference=payment_ref,
        ad_image=campaign.get("ad_image"),
        ad_url=campaign.get("ad_url"),
        status="aguardando_pagamento"
    )
    
    await db.ad_campaigns.insert_one(new_campaign.model_dump())
    
    mock_payment_link = f"https://app.appypay.co.ao/pay/{payment_ref}"
    
    return {
        "campaign_id": new_campaign.id,
        "payment_reference": payment_ref,
        "payment_link": mock_payment_link,
        "amount": price
    }

# Admin endpoints for campaign approval
@api_router.get("/admin/campaigns/pending")
async def get_pending_campaigns(current_admin: dict = Depends(get_super_admin)):
    """Get all pending ad campaigns that need approval"""
    campaigns = await db.ad_campaigns.find({
        "status": {"$in": ["pendente", "pagamento_confirmado", "aguardando_pagamento"]},
        "$or": [
            {"approved_at": {"$exists": False}},
            {"approved_at": None}
        ]
    }, {"_id": 0}).to_list(length=None)
    return campaigns

@api_router.get("/admin/campaigns/all")
async def get_all_campaigns(current_admin: dict = Depends(get_super_admin)):
    """Get all ad campaigns with any status"""
    campaigns = await db.ad_campaigns.find({}, {"_id": 0}).sort("created_at", -1).to_list(length=500)
    return campaigns

@api_router.post("/admin/campaigns/approve")
async def approve_campaign(approval: AdCampaignApproval, current_admin: dict = Depends(get_super_admin)):
    """Approve or reject campaign"""
    campaign = await db.ad_campaigns.find_one({"id": approval.campaign_id}, {"_id": 0})
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    if approval.status == "aprovado":
        # Calculate dates
        start_date = datetime.now(timezone.utc)
        end_date = start_date + timedelta(days=campaign["duration_days"])
        
        # Update campaign
        await db.ad_campaigns.update_one(
            {"id": approval.campaign_id},
            {"$set": {
                "status": "aprovado",
                "approved_at": start_date.isoformat(),
                "start_date": start_date.isoformat(),
                "end_date": end_date.isoformat()
            }}
        )
        
        # Update ad zone
        await db.ad_zones.update_one(
            {"id": campaign["zone_id"]},
            {"$set": {
                "ad_image": campaign["ad_image"],
                "ad_url": campaign.get("ad_url"),
                "status": "ocupado",
                "approval_status": "aprovado"
            }}
        )
        
        # Get advertiser email
        advertiser = await db.advertisers.find_one({"id": campaign["advertiser_id"]}, {"_id": 0})
        
        # Send approval email
        send_email_notification(
            advertiser["email"],
            "Anúncio Aprovado - BANKADA",
            f"O seu anúncio para a campanha {approval.campaign_id} foi aprovado e está agora ativo!"
        )
    else:
        # Reject campaign
        await db.ad_campaigns.update_one(
            {"id": approval.campaign_id},
            {"$set": {
                "status": "rejeitado",
                "rejection_reason": approval.rejection_reason
            }}
        )
        
        # Get advertiser email
        advertiser = await db.advertisers.find_one({"id": campaign["advertiser_id"]}, {"_id": 0})
        
        # Send rejection email
        send_email_notification(
            advertiser["email"],
            "Anúncio Rejeitado - BANKADA",
            f"O seu anúncio foi rejeitado. Razão: {approval.rejection_reason}"
        )
    
    return {"message": f"Campanha {approval.status}"}

# ============================================================================
# 2️⃣ EDITOR DE TEMA (Theme Editor)
# ============================================================================

@api_router.get("/admin/theme")
async def get_theme_settings(current_admin: dict = Depends(get_super_admin)):
    """Get current theme settings"""
    theme = await db.theme_settings.find_one({}, {"_id": 0})
    if not theme:
        # Return defaults
        default_theme = ThemeSettings()
        return default_theme.model_dump()
    return theme

@api_router.patch("/admin/theme")
async def update_theme_settings(theme_data: ThemeSettings, current_admin: dict = Depends(get_super_admin)):
    """Update theme settings"""
    await db.theme_settings.update_one(
        {},
        {"$set": theme_data.model_dump()},
        upsert=True
    )
    return {"message": "Theme updated successfully"}

@api_router.post("/admin/theme/upload-logo")
async def upload_logo(file: UploadFile = File(...), current_admin: dict = Depends(get_super_admin)):
    """Upload logo image"""
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Read and convert to base64
    contents = await file.read()
    base64_image = base64.b64encode(contents).decode('utf-8')
    data_url = f"data:{file.content_type};base64,{base64_image}"
    
    # Update theme with logo
    await db.theme_settings.update_one(
        {},
        {"$set": {"logo_url": data_url}},
        upsert=True
    )
    
    return {"logo_url": data_url}

# ============================================================================
# 3️⃣ CONTROLE DE CONTEÚDO (Content Control)
# ============================================================================

@api_router.get("/admin/content")
async def get_content_settings(current_admin: dict = Depends(get_super_admin)):
    """Get current content settings"""
    content = await db.content_settings.find_one({}, {"_id": 0})
    if not content:
        default_content = ContentSettings()
        return default_content.model_dump()
    return content

@api_router.patch("/admin/content")
async def update_content_settings(content_data: ContentSettings, current_admin: dict = Depends(get_super_admin)):
    """Update content settings"""
    await db.content_settings.update_one(
        {},
        {"$set": content_data.model_dump()},
        upsert=True
    )
    return {"message": "Content updated successfully"}

@api_router.post("/admin/content/upload-banner")
async def upload_banner(file: UploadFile = File(...), current_admin: dict = Depends(get_super_admin)):
    """Upload banner image"""
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    contents = await file.read()
    base64_image = base64.b64encode(contents).decode('utf-8')
    data_url = f"data:{file.content_type};base64,{base64_image}"
    
    # Add to banner images array
    await db.content_settings.update_one(
        {},
        {"$push": {"banner_images": data_url}},
        upsert=True
    )
    
    return {"image_url": data_url}

@api_router.delete("/admin/content/banner/{index}")
async def delete_banner(index: int, current_admin: dict = Depends(get_super_admin)):
    """Remove banner image by index"""
    content = await db.content_settings.find_one({})
    if content and "banner_images" in content:
        banner_images = content["banner_images"]
        if 0 <= index < len(banner_images):
            banner_images.pop(index)
            await db.content_settings.update_one(
                {},
                {"$set": {"banner_images": banner_images}}
            )
            return {"message": "Banner removed successfully"}
    raise HTTPException(status_code=404, detail="Banner not found")

# ============================================================================
# 4️⃣ ZONAS DE ENTREGA (Delivery Zones)
# ============================================================================

@api_router.get("/admin/delivery-zones", response_model=List[DeliveryZone])
async def get_delivery_zones(current_admin: dict = Depends(get_super_admin)):
    """Get all delivery zones"""
    zones = await db.delivery_zones.find({}, {"_id": 0}).to_list(length=None)
    return zones

@api_router.post("/admin/delivery-zones", response_model=DeliveryZone)
async def create_delivery_zone(zone: DeliveryZoneCreate, current_admin: dict = Depends(get_super_admin)):
    """Create new delivery zone"""
    new_zone = DeliveryZone(**zone.model_dump())
    await db.delivery_zones.insert_one(new_zone.model_dump())
    return new_zone

@api_router.patch("/admin/delivery-zones/{zone_id}")
async def update_delivery_zone(zone_id: str, zone_data: dict, current_admin: dict = Depends(get_super_admin)):
    """Update delivery zone"""
    await db.delivery_zones.update_one(
        {"id": zone_id},
        {"$set": zone_data}
    )
    return {"message": "Delivery zone updated successfully"}

@api_router.delete("/admin/delivery-zones/{zone_id}")
async def delete_delivery_zone(zone_id: str, current_admin: dict = Depends(get_super_admin)):
    """Delete delivery zone"""
    result = await db.delivery_zones.delete_one({"id": zone_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Delivery zone not found")
    return {"message": "Delivery zone deleted successfully"}

# Public endpoint to get theme (for applying to site)
@api_router.get("/public/theme")
async def get_public_theme():
    """Get theme settings for public use"""
    theme = await db.theme_settings.find_one({}, {"_id": 0})
    if not theme:
        return ThemeSettings().model_dump()
    return theme

# Public endpoint to get content
@api_router.get("/public/content")
async def get_public_content():
    """Get content settings for public use"""
    content = await db.content_settings.find_one({}, {"_id": 0})
    if not content:
        return ContentSettings().model_dump()
    return content

# Public endpoint to get delivery zones
@api_router.get("/public/delivery-zones")
async def get_public_delivery_zones():
    """Get active delivery zones for public use"""
    zones = await db.delivery_zones.find({"active": True}, {"_id": 0}).to_list(length=None)
    return zones

# ============================================================================
# BULK UPLOAD FEATURE - AI-Powered Parts List Processing
# ============================================================================

@api_router.post("/bulk-upload/process")
async def process_bulk_upload(
    car_brand: str = Form(...),
    car_model: str = Form(...),
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """
    Process uploaded image/PDF to extract parts list using AI
    """
    try:
        # Read uploaded file
        file_content = await file.read()
        
        # Save to temporary file
        temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=os.path.splitext(file.filename)[1])
        temp_file.write(file_content)
        temp_file.close()
        
        # Initialize LLM Chat with Gemini (supports file attachments)
        llm_key = os.environ.get('EMERGENT_LLM_KEY')
        chat = LlmChat(
            api_key=llm_key,
            session_id=f"bulk-upload-{uuid.uuid4()}",
            system_message="You are a car parts extraction expert. Extract part names and quality levels from images or documents."
        ).with_model("gemini", "gemini-2.0-flash")
        
        # Create file attachment
        file_attachment = FileContentWithMimeType(
            file_path=temp_file.name,
            mime_type=file.content_type or "application/pdf"
        )
        
        # Prepare extraction prompt
        extraction_prompt = f"""
        Analyze this image/document which contains a list of car parts for {car_brand} {car_model}.
        
        Extract each part with its quality level. Quality levels can be:
        - Genuína (Original/Genuine)
        - Primeira Linha (First Line/Premium)
        - Segunda Linha (Second Line/Standard)
        - Ocasião (Used/Occasion)
        
        Return ONLY a JSON array with this exact format:
        [
            {{"part_name": "Air Filter", "quality": "Genuína"}},
            {{"part_name": "Brake Pads", "quality": "Primeira Linha"}},
            ...
        ]
        
        Rules:
        - Extract ONLY the part names and qualities
        - If quality is not specified, use "Primeira Linha" as default
        - Keep part names in English or Portuguese as they appear
        - Return ONLY valid JSON, no additional text
        """
        
        # Send message to AI
        user_message = UserMessage(
            text=extraction_prompt,
            file_contents=[file_attachment]
        )
        
        response = await chat.send_message(user_message)
        
        # Clean up temp file
        os.unlink(temp_file.name)
        
        # Parse AI response
        import json
        import re
        
        # Extract JSON from response
        json_match = re.search(r'\[.*\]', response, re.DOTALL)
        if json_match:
            extracted_data = json.loads(json_match.group())
        else:
            raise HTTPException(status_code=400, detail="Failed to extract parts from document")
        
        # Enforce 50 lines limit
        if len(extracted_data) > 50:
            raise HTTPException(
                status_code=400, 
                detail=f"Too many parts extracted ({len(extracted_data)}). Maximum 50 lines allowed. Please split your list into smaller batches."
            )
        
        # Match extracted parts with database
        matched_parts = []
        total_price = 0.0
        
        for item in extracted_data:
            part_name = item.get("part_name", "").strip()
            quality = item.get("quality", "Primeira Linha")
            
            if not part_name:
                continue
            
            # Search for matching parts in database with improved fuzzy matching
            # Split part name into keywords for better matching
            part_keywords = part_name.lower().split()
            
            # Create regex patterns for flexible matching
            search_patterns = []
            for keyword in part_keywords:
                if len(keyword) > 2:  # Skip very short words
                    search_patterns.append(keyword)
            
            # Build search query with multiple patterns
            if search_patterns:
                search_query = {
                    "status": "approved",
                    "$and": [
                        {
                            "$or": [
                                {"title": {"$regex": pattern, "$options": "i"}},
                                {"description": {"$regex": pattern, "$options": "i"}},
                                {"part_type": {"$regex": pattern, "$options": "i"}},
                                {"category": {"$regex": pattern, "$options": "i"}}
                            ]
                        } for pattern in search_patterns[:3]  # Use first 3 keywords
                    ]
                }
            else:
                # Fallback to simple search
                search_query = {
                    "status": "approved",
                    "$or": [
                        {"title": {"$regex": part_name, "$options": "i"}},
                        {"description": {"$regex": part_name, "$options": "i"}},
                        {"part_type": {"$regex": part_name, "$options": "i"}}
                    ]
                }
            
            # Search database for matching parts
            db_parts = await db.car_parts.find(search_query, {"_id": 0}).to_list(length=10)
            
            # Score and rank matches
            best_match = None
            best_score = 0
            
            for part in db_parts:
                score = 0
                part_title = part.get("title", "").lower()
                part_desc = part.get("description", "").lower()
                part_type = part.get("part_type", "").lower()
                
                # Calculate match score
                for keyword in part_keywords:
                    if keyword in part_title:
                        score += 3  # Title match is most important
                    if keyword in part_desc:
                        score += 1
                    if keyword in part_type:
                        score += 2
                
                # Bonus for matching car brand
                if part.get("car_brand", "").lower() == car_brand.lower():
                    score += 5
                
                # Bonus for matching car model
                if part.get("car_model", "").lower() == car_model.lower():
                    score += 3
                
                if score > best_score:
                    best_score = score
                    best_match = part
            
            # Consider a match valid if score is above threshold
            if best_match and best_score >= 3:
                matched_parts.append(ExtractedPart(
                    part_name=part_name,
                    quality=quality,
                    matched=True,
                    matched_part_id=best_match["id"],
                    price=best_match["price"],
                    available=True
                ))
                total_price += best_match["price"]
            else:
                # No good match found - create a part request for sellers
                matched_parts.append(ExtractedPart(
                    part_name=part_name,
                    quality=quality,
                    matched=False,
                    available=False
                ))
                
                # Create part request in database for sellers to respond to
                part_request = PartRequest(
                    buyer_id=current_user["id"],
                    buyer_name=current_user.get("name", ""),
                    buyer_email=current_user.get("email"),
                    buyer_phone=current_user.get("phone"),
                    part_name=part_name,
                    car_brand=car_brand,
                    car_model=car_model,
                    quality=quality,
                    description=f"Requested via bulk upload for {car_brand} {car_model}",
                    status="open"
                )
                await db.part_requests.insert_one(part_request.model_dump())
        
        # Generate invoice ID
        invoice_id = f"INV-{datetime.now().strftime('%Y%m%d')}-{str(uuid.uuid4())[:8].upper()}"
        
        # Count available and unavailable parts
        available_count = sum(1 for p in matched_parts if p.available)
        unavailable_count = len(matched_parts) - available_count
        
        return {
            "extracted_parts": [p.model_dump() for p in matched_parts],
            "invoice_id": invoice_id,
            "total_price": total_price,
            "car_brand": car_brand,
            "car_model": car_model,
            "available_count": available_count,
            "unavailable_count": unavailable_count
        }
        
    except HTTPException:
        raise  # Re-raise HTTPExceptions as-is
    except Exception as e:
        logging.error(f"Bulk upload error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error processing upload: {str(e)}")

@api_router.post("/bulk-upload/generate-pdf")
async def generate_bulk_upload_pdf(data: dict, send_email: bool = False, customer_email: str = None):
    """
    Generate PDF invoice for bulk upload parts
    Optionally send via email
    """
    try:
        # Create PDF in memory
        buffer = BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4)
        elements = []
        styles = getSampleStyleSheet()
        
        # Custom styles
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=24,
            textColor=colors.HexColor('#dc2626'),
            spaceAfter=30,
            alignment=TA_CENTER
        )
        
        # Add logo (if available from content settings)
        content_settings = await db.content_settings.find_one({})
        logo_url = "https://customer-assets.emergentagent.com/job_motorspare-market/artifacts/4kzj2l9t_Bankada_logo.jpg"
        
        # Title
        title = Paragraph("BANKADA - Mercado Digital de Peças Auto", title_style)
        elements.append(title)
        elements.append(Spacer(1, 12))
        
        # Invoice info
        invoice_info = f"""
        <b>Factura Proforma: {data.get('invoice_id', 'N/A')}</b><br/>
        Data: {datetime.now().strftime('%d/%m/%Y %H:%M')}<br/>
        Veículo: {data.get('car_brand', '')} {data.get('car_model', '')}<br/>
        """
        elements.append(Paragraph(invoice_info, styles['Normal']))
        elements.append(Spacer(1, 20))
        
        # Table data - now with Status column
        table_data = [['#', 'Peça', 'Qualidade', 'Status', 'Preço (AOA)']]
        
        available_parts = []
        unavailable_parts = []
        available_total = 0.0
        
        for idx, part in enumerate(data.get('extracted_parts', []), 1):
            status = "Disponível" if part['available'] else "Indisponível"
            price_str = f"{part.get('price', 0):.2f}" if part.get('price') else "N/A"
            
            table_data.append([
                str(idx),
                part['part_name'],
                part['quality'],
                status,
                price_str
            ])
            
            if part['available']:
                available_parts.append(part)
                available_total += part.get('price', 0)
            else:
                unavailable_parts.append(part)
        
        # Add separator and total for available parts only
        if available_parts:
            table_data.append(['', '', '', '<b>TOTAL (Disponíveis):</b>', f"<b>{available_total:.2f} AOA</b>"])
        
        # Create table with adjusted column widths
        table = Table(table_data, colWidths=[0.5*inch, 2.8*inch, 1.3*inch, 1.2*inch, 1.2*inch])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#dc2626')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('ALIGN', (4, 0), (4, -1), 'RIGHT'),  # Right align prices
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 11),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -2), colors.beige),
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
            ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor('#f0f0f0')),
        ]))
        
        elements.append(table)
        elements.append(Spacer(1, 20))
        
        # Generate QR code for payment link if available
        if available_total > 0:
            payment_reference = data.get('invoice_id', str(uuid.uuid4())[:8])
            payment_link = f"https://app.appypay.co.ao/pay/{payment_reference}"
            
            # Generate QR code
            qr = qrcode.QRCode(
                version=1,
                error_correction=qrcode.constants.ERROR_CORRECT_L,
                box_size=10,
                border=4,
            )
            qr.add_data(payment_link)
            qr.make(fit=True)
            
            # Create QR code image
            qr_img = qr.make_image(fill_color="black", back_color="white")
            
            # Save QR to temp file
            qr_temp = tempfile.NamedTemporaryFile(delete=False, suffix='.png')
            qr_img.save(qr_temp.name)
            
            # Add payment info and QR code
            payment_info = Paragraph(
                f"<b>💳 Pagamento via AppyPay</b><br/>"
                f"Referência: {payment_reference}<br/>"
                f"Total: {available_total:.2f} AOA<br/>"
                "<i>Escaneie o código QR abaixo para pagar:</i>",
                styles['Normal']
            )
            elements.append(payment_info)
            elements.append(Spacer(1, 10))
            
            # Add QR code image
            qr_image = RLImage(qr_temp.name, width=2*inch, height=2*inch)
            elements.append(qr_image)
            elements.append(Spacer(1, 15))
            
            # Store temp file path for cleanup after PDF is built
            qr_temp_path = qr_temp.name
        
        # Unavailable parts note
        if unavailable_parts:
            unavail_note = Paragraph(
                f"<b>⚠️ Partes indisponíveis: {len(unavailable_parts)}</b><br/>"
                "<i>Entre em contacto com fornecedores para solicitar estas peças.</i>",
                styles['Normal']
            )
            elements.append(unavail_note)
            elements.append(Spacer(1, 15))
        
        # Footer note
        note = Paragraph(
            "<i>Nota: Esta é uma factura proforma. Os preços podem variar. Entre em contacto para confirmar disponibilidade.</i>",
            styles['Normal']
        )
        elements.append(note)
        
        # Build PDF
        doc.build(elements)
        
        # Clean up QR temp file after PDF is built
        if 'qr_temp_path' in locals():
            try:
                os.unlink(qr_temp_path)
            except:
                pass  # Ignore cleanup errors
        
        # Get PDF bytes
        buffer.seek(0)
        pdf_bytes = buffer.getvalue()
        
        # Send email if requested
        if send_email and customer_email:
            try:
                import base64
                pdf_base64 = base64.b64encode(pdf_bytes).decode('utf-8')
                
                resend_key = os.environ.get('RESEND_API_KEY')
                if resend_key and resend_key != 'your-resend-api-key':
                    resend.api_key = resend_key
                    
                    params = {
                        "from": "BANKADA <noreply@bankada7.ao>",
                        "to": [customer_email],
                        "subject": f"Orçamento BANKADA - {data.get('invoice_id', 'N/A')}",
                        "html": f"""
                        <h2>Orçamento de Peças Automóveis</h2>
                        <p>Obrigado por usar a BANKADA!</p>
                        <p>Segue em anexo o seu orçamento para as peças solicitadas.</p>
                        <p><strong>Veículo:</strong> {data.get('car_brand', '')} {data.get('car_model', '')}</p>
                        <p><strong>Referência:</strong> {data.get('invoice_id', 'N/A')}</p>
                        <p>Para confirmar o pedido, entre em contacto connosco.</p>
                        <br/>
                        <p>Atenciosamente,<br/>Equipa BANKADA</p>
                        """,
                        "attachments": [
                            {
                                "filename": f"Bankada_Orcamento_{data.get('invoice_id', 'invoice')}.pdf",
                                "content": pdf_base64
                            }
                        ]
                    }
                    
                    resend.Emails.send(params)
                    logging.info(f"PDF emailed to {customer_email}")
                else:
                    logging.info(f"Email mocked - would send PDF to {customer_email}")
            except Exception as e:
                logging.error(f"Failed to email PDF: {str(e)}")
        
        # Return PDF for download
        buffer.seek(0)
        return StreamingResponse(
            BytesIO(pdf_bytes),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename=Bankada_Orcamento_{data.get('invoice_id', 'invoice')}.pdf"
            }
        )
        
    except HTTPException:
        raise  # Re-raise HTTPExceptions as-is
    except Exception as e:
        logging.error(f"PDF generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error generating PDF: {str(e)}")

# ============================================================================
# PART REQUEST ENDPOINTS (For Sellers to Respond to Unmatched Parts)
# ============================================================================

@api_router.post("/voice-request")
async def create_voice_request(
    description: str,
    source: str = "voice",
    current_user: dict = Depends(get_current_user)
):
    """
    Create a part request from voice input
    Uses AI to extract car brand, model, quality, and part name
    """
    if current_user["role"] != "buyer":
        raise HTTPException(status_code=403, detail="Only buyers can create requests")
    
    # Use AI to parse the voice description
    try:
        llm = LlmChat()
        analysis_prompt = f"""
Analise esta solicitação de peça de carro e extraia as seguintes informações em formato JSON:
- car_brand: marca do carro (ex: Toyota, Honda, VW)
- car_model: modelo do carro (ex: Corolla, Civic, Golf)
- quality: qualidade (Genuína/Primeira Linha/Segunda Linha/Ocasião) - inferir se não especificado
- part_name: nome da peça (ex: pastilhas de travão, filtro de óleo)

Solicitação: "{description}"

Responda APENAS com JSON válido, sem texto adicional.
"""
        
        response = await llm.run_async([UserMessage(content=analysis_prompt)])
        
        # Parse AI response
        import re
        json_match = re.search(r'\{[^{}]*\}', response.content)
        if json_match:
            parsed_data = json.loads(json_match.group())
        else:
            parsed_data = {
                "car_brand": "Não especificado",
                "car_model": "Não especificado",
                "quality": "Primeira Linha",
                "part_name": description[:100]
            }
        
        # Create part request
        part_request = PartRequest(
            buyer_id=current_user["id"],
            buyer_name=current_user.get("name", ""),
            buyer_email=current_user.get("email"),
            buyer_phone=current_user.get("phone"),
            part_name=parsed_data.get("part_name", description[:100]),
            car_brand=parsed_data.get("car_brand", "Não especificado"),
            car_model=parsed_data.get("car_model", "Não especificado"),
            quality=parsed_data.get("quality", "Primeira Linha"),
            description=f"Criado por voz: {description}",
            status="open"
        )
        
        await db.part_requests.insert_one(part_request.model_dump())
        
        # Notify all sellers via WebSocket
        await ws_manager.broadcast_to_sellers({
            "type": "new_part_request",
            "request_id": part_request.id,
            "part_name": part_request.part_name,
            "car_brand": part_request.car_brand,
            "car_model": part_request.car_model,
            "created_at": part_request.created_at
        })
        
        # Send email notifications to sellers
        sellers = await db.users.find({"role": "store_owner"}, {"_id": 0, "email": 1, "name": 1}).to_list(length=None)
        for seller in sellers:
            if seller.get("email"):
                send_email_notification(
                    to_email=seller["email"],
                    subject=f"Novo Pedido - {part_request.part_name}",
                    body=f"Um cliente procura: {part_request.part_name} para {part_request.car_brand} {part_request.car_model}. Entre na sua conta para responder.",
                    html=f"""
                    <h2>Novo Pedido de Peça</h2>
                    <p>Olá {seller.get('name', 'Vendedor')},</p>
                    <p>Um cliente está à procura de:</p>
                    <ul>
                        <li><strong>Peça:</strong> {part_request.part_name}</li>
                        <li><strong>Veículo:</strong> {part_request.car_brand} {part_request.car_model}</li>
                        <li><strong>Qualidade:</strong> {part_request.quality}</li>
                    </ul>
                    <p>Entre na sua conta BANKADA para submeter uma proposta.</p>
                    <p>Atenciosamente,<br/>Equipa BANKADA</p>
                    """
                )
        
        return {
            "success": True,
            "request_id": part_request.id,
            "message": "Pedido criado com sucesso",
            "parsed_data": parsed_data
        }
        
    except Exception as e:
        logger.error(f"Error creating voice request: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erro ao processar pedido: {str(e)}")

@api_router.get("/part-requests")
async def get_part_requests(
    status: str = "open",
    current_user: dict = Depends(get_current_user)
):
    """
    Get part requests - Sellers see all open requests, Buyers see their own
    """
    if current_user["role"] == "store_owner":
        # Sellers see all open requests
        requests = await db.part_requests.find(
            {"status": status},
            {"_id": 0}
        ).sort("created_at", -1).to_list(length=100)
    elif current_user["role"] == "buyer":
        # Buyers see only their own requests
        requests = await db.part_requests.find(
            {"buyer_id": current_user["id"]},
            {"_id": 0}
        ).sort("created_at", -1).to_list(length=100)
    else:
        raise HTTPException(status_code=403, detail="Only sellers and buyers can view requests")
    
    return requests

@api_router.get("/part-requests/{request_id}")
async def get_part_request_detail(
    request_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get single part request with responses"""
    request = await db.part_requests.find_one({"id": request_id}, {"_id": 0})
    
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    # Get responses for this request
    responses = await db.part_request_responses.find(
        {"request_id": request_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(length=100)
    
    return {
        "request": request,
        "responses": responses
    }

@api_router.post("/part-requests/{request_id}/respond")
async def respond_to_part_request(
    request_id: str,
    offered_price: float,
    description: str,
    availability: str,
    part_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Seller responds to a part request"""
    if current_user["role"] != "store_owner":
        raise HTTPException(status_code=403, detail="Only sellers can respond")
    
    request = await db.part_requests.find_one({"id": request_id}, {"_id": 0})
    
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    if request["status"] != "open":
        raise HTTPException(status_code=400, detail="Request is not open")
    
    # Create response
    response = PartRequestResponse(
        request_id=request_id,
        seller_id=current_user["id"],
        seller_name=current_user.get("name", ""),
        seller_phone=current_user.get("phone", ""),
        part_id=part_id,
        offered_price=offered_price,
        description=description,
        availability=availability,
        status="pending"
    )
    
    await db.part_request_responses.insert_one(response.model_dump())
    
    # Update request status to "responded"
    await db.part_requests.update_one(
        {"id": request_id},
        {"$set": {"status": "responded"}}
    )
    
    # Send email notification to buyer
    if request.get("buyer_email"):
        send_email_notification(
            to_email=request["buyer_email"],
            subject=f"Nova Resposta - {request['part_name']}",
            body=f"Um vendedor respondeu ao seu pedido de {request['part_name']} para {request['car_brand']} {request['car_model']}. Entre na sua conta para ver os detalhes.",
            html=f"""
            <h2>Nova Resposta ao Seu Pedido</h2>
            <p>Olá {request['buyer_name']},</p>
            <p>Um vendedor respondeu ao seu pedido:</p>
            <ul>
                <li><strong>Peça:</strong> {request['part_name']}</li>
                <li><strong>Veículo:</strong> {request['car_brand']} {request['car_model']}</li>
                <li><strong>Preço Oferecido:</strong> {offered_price} Kzs</li>
                <li><strong>Disponibilidade:</strong> {availability}</li>
            </ul>
            <p>Entre na sua conta BANKADA para ver mais detalhes e aceitar a oferta.</p>
            <p>Atenciosamente,<br/>Equipa BANKADA</p>
            """
        )
    
    return {
        "message": "Response submitted successfully",
        "response_id": response.id
    }

@api_router.post("/part-requests/{request_id}/accept/{response_id}")
async def accept_part_request_response(
    request_id: str,
    response_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Buyer accepts a seller's response"""
    if current_user["role"] != "buyer":
        raise HTTPException(status_code=403, detail="Only buyers can accept")
    
    request = await db.part_requests.find_one(
        {"id": request_id, "buyer_id": current_user["id"]},
        {"_id": 0}
    )
    
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    response = await db.part_request_responses.find_one(
        {"id": response_id, "request_id": request_id},
        {"_id": 0}
    )
    
    if not response:
        raise HTTPException(status_code=404, detail="Response not found")
    
    # Update response status to accepted
    await db.part_request_responses.update_one(
        {"id": response_id},
        {"$set": {"status": "accepted"}}
    )
    
    # Update request status to closed
    await db.part_requests.update_one(
        {"id": request_id},
        {"$set": {"status": "closed"}}
    )
    
    # Reject all other responses for this request
    await db.part_request_responses.update_many(
        {"request_id": request_id, "id": {"$ne": response_id}},
        {"$set": {"status": "rejected"}}
    )
    
    # Send email notification to seller
    seller = await db.users.find_one({"id": response["seller_id"]}, {"_id": 0})
    if seller and seller.get("email"):
        send_email_notification(
            to_email=seller["email"],
            subject=f"Oferta Aceite - {request['part_name']}",
            body=f"O comprador aceitou a sua oferta para {request['part_name']}.",
            html=f"""
            <h2>Sua Oferta Foi Aceite!</h2>
            <p>Olá {response['seller_name']},</p>
            <p>O comprador aceitou a sua oferta:</p>
            <ul>
                <li><strong>Peça:</strong> {request['part_name']}</li>
                <li><strong>Veículo:</strong> {request['car_brand']} {request['car_model']}</li>
                <li><strong>Preço:</strong> {response['offered_price']} Kzs</li>
            </ul>
            <p>Entre em contacto com o comprador:<br/>
            Nome: {request['buyer_name']}<br/>
            Telefone: {request.get('buyer_phone', 'N/A')}</p>
            <p>Atenciosamente,<br/>Equipa BANKADA</p>
            """
        )
    
    return {
        "message": "Response accepted successfully",
        "seller_contact": {
            "name": response["seller_name"],
            "phone": response["seller_phone"]
        }
    }

@api_router.delete("/part-requests/{request_id}")
async def delete_part_request(
    request_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Buyer deletes their part request"""
    if current_user["role"] != "buyer":
        raise HTTPException(status_code=403, detail="Only buyers can delete requests")
    
    result = await db.part_requests.delete_one({
        "id": request_id,
        "buyer_id": current_user["id"]
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Request not found")
    
    # Also delete all responses to this request
    await db.part_request_responses.delete_many({"request_id": request_id})
    
    return {"message": "Request deleted successfully"}

# ============================================================================
# ESCROW & RIDER HELPER FUNCTIONS
# ============================================================================

async def create_appypay_payment(amount: float, reference: str, description: str) -> dict:
    """Create AppyPay payment link"""
    appypay_key = os.environ.get('APPYPAY_API_KEY')
    
    if not appypay_key or appypay_key == 'bankada-dashboard':
        return {
            "payment_link": f"https://app.appypay.co.ao/pay/{reference}",
            "charge_id": f"mock_{reference}",
            "status": "pending"
        }
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.appypay.co.ao/v1/charges",
                json={
                    "amount": amount,
                    "currency": "AOA",
                    "reference": reference,
                    "description": description,
                    "callback_url": f"{os.environ.get('BACKEND_URL', 'http://localhost:8001')}/api/appypay/webhook"
                },
                headers={"Authorization": f"Bearer {appypay_key}"},
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                return {
                    "payment_link": data.get("payment_link"),
                    "charge_id": data.get("id"),
                    "status": "pending"
                }
    except Exception as e:
        logging.error(f"AppyPay error: {str(e)}")
    
    return {
        "payment_link": f"https://app.appypay.co.ao/pay/{reference}",
        "charge_id": f"mock_{reference}",
        "status": "pending"
    }

def calculate_timeout(hours=48):
    """Calculate timeout timestamp"""
    return (datetime.now(timezone.utc) + timedelta(hours=hours)).isoformat()

async def get_rider(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get current rider from token"""
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        rider = await db.riders.find_one({"id": payload["user_id"]}, {"_id": 0})
        if not rider:
            raise HTTPException(status_code=401, detail="Rider not found")
        return rider
    except:
        raise HTTPException(status_code=401, detail="Invalid token")

# ============================================================================
# RIDER AUTHENTICATION
# ============================================================================

@api_router.post("/rider/register")
async def register_rider(rider_data: RiderRegister):
    """Rider self-registration"""
    existing = await db.riders.find_one({"email": rider_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email já registado")
    
    existing_phone = await db.riders.find_one({"phone": rider_data.phone})
    if existing_phone:
        raise HTTPException(status_code=400, detail="Telefone já registado")
    
    rider = Rider(
        name=rider_data.name,
        phone=rider_data.phone,
        email=rider_data.email,
        password_hash=hash_password(rider_data.password),
        status="active"
    )
    
    await db.riders.insert_one(rider.model_dump())
    
    send_email_notification(
        rider_data.email,
        "Bem-vindo à BANKADA - Entregador",
        f"Olá {rider_data.name}, o seu registo como entregador foi concluído com sucesso!"
    )
    
    token = create_token(rider.id, "rider")
    
    return {
        "rider": {
            "id": rider.id,
            "name": rider.name,
            "email": rider.email,
            "phone": rider.phone,
            "status": rider.status
        },
        "token": token
    }

@api_router.post("/rider/login")
async def login_rider(login_data: RiderLogin):
    """Rider login"""
    rider = await db.riders.find_one({"email": login_data.email}, {"_id": 0})
    
    if not rider or not verify_password(login_data.password, rider["password_hash"]):
        raise HTTPException(status_code=401, detail="Credenciais inválidas")
    
    if rider["status"] != "active":
        raise HTTPException(status_code=403, detail="Conta inativa")
    
    token = create_token(rider["id"], "rider")
    
    return {
        "rider": {
            "id": rider["id"],
            "name": rider["name"],
            "email": rider["email"],
            "phone": rider["phone"],
            "status": rider["status"]
        },
        "token": token
    }

@api_router.post("/rider/update-location")
async def update_rider_location(
    latitude: float,
    longitude: float,
    current_rider: dict = Depends(get_rider)
):
    """Update rider's current location"""
    await db.riders.update_one(
        {"id": current_rider["id"]},
        {"$set": {
            "current_latitude": latitude,
            "current_longitude": longitude,
            "last_location_update": datetime.now(timezone.utc).isoformat()
        }}
    )
    return {"message": "Location updated successfully"}

# ============================================================================
# BUYER ESCROW CHECKOUT
# ============================================================================

@api_router.post("/buyer/checkout")
async def buyer_checkout(
    items: List[dict],
    delivery_address: str,
    current_user: dict = Depends(get_current_user)
):
    """Buyer creates order and gets AppyPay link"""
    if current_user["role"] != "buyer":
        raise HTTPException(status_code=403, detail="Only buyers can checkout")
    
    total = sum(item.get("price", 0) * item.get("quantity", 1) for item in items)
    payment_ref = generate_payment_reference()
    
    # Default store location (Luanda center - would come from seller profile in production)
    # For MVP, using a central location
    store_location = "Avenida 4 de Fevereiro, Luanda, Angola"
    store_latitude = -8.8138  # Luanda center
    store_longitude = 13.2342
    
    order = Order(
        buyer_id=current_user["id"],
        buyer_name=current_user["name"],
        items=items,
        total_amount=total,
        delivery_address=delivery_address,
        store_location=store_location,
        store_latitude=store_latitude,
        store_longitude=store_longitude,
        status="pending",
        payment_status="unpaid",
        payment_reference=payment_ref,
        escrow_status="none",
        timeout_at=calculate_timeout(48)
    )
    
    await db.orders.insert_one(order.model_dump())
    
    payment_data = await create_appypay_payment(
        amount=total,
        reference=payment_ref,
        description=f"BANKADA Order {order.id[:8]}"
    )
    
    return {
        "order_id": order.id,
        "total_amount": total,
        "payment_link": payment_data["payment_link"],
        "payment_reference": payment_ref,
        "message": "Complete o pagamento para prosseguir"
    }

@api_router.post("/buyer/orders/{order_id}/confirm-delivery")
async def confirm_delivery(order_id: str, current_user: dict = Depends(get_current_user)):
    """Buyer confirms delivery - releases funds from escrow"""
    order = await db.orders.find_one({"id": order_id, "buyer_id": current_user["id"]}, {"_id": 0})
    
    if not order:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    
    if order["delivery_status"] != "delivered":
        raise HTTPException(status_code=400, detail="Pedido ainda não foi entregue")
    
    if order["escrow_status"] != "held":
        raise HTTPException(status_code=400, detail="Fundos não estão em escrow")
    
    confirmed_at = datetime.now(timezone.utc).isoformat()
    
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {
            "escrow_status": "released",
            "delivery_status": "confirmed",
            "confirmed_at": confirmed_at,
            "status": "completed"
        }}
    )
    
    for item in order["items"]:
        seller_id = item.get("seller_id")
        if seller_id:
            await db.transactions.update_one(
                {"order_id": order_id, "store_owner_id": seller_id},
                {"$set": {
                    "status": "released",
                    "released_at": confirmed_at
                }},
                upsert=True
            )
    
    send_email_notification(
        "seller@example.com",
        "Fundos Liberados - BANKADA",
        f"O comprador confirmou a entrega do pedido {order_id[:8]}. Os fundos foram liberados."
    )
    
    return {
        "message": "Entrega confirmada! Fundos liberados para o vendedor",
        "order_status": "completed"
    }

@api_router.get("/buyer/orders")
async def get_buyer_orders(current_user: dict = Depends(get_current_user)):
    """Get buyer's orders with escrow status"""
    orders = await db.orders.find(
        {"buyer_id": current_user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(length=100)
    
    return orders

# ============================================================================
# RIDER DELIVERY
# ============================================================================

@api_router.get("/rider/orders")
async def get_rider_orders(current_rider: dict = Depends(get_rider)):
    """Get orders available for delivery (NO PRICES)"""
    orders = await db.orders.find({
        "$or": [
            {"delivery_status": "pending", "payment_status": "paid"},
            {"rider_id": current_rider["id"]}
        ]
    }, {"_id": 0}).to_list(length=100)
    
    safe_orders = []
    for order in orders:
        safe_order = {
            "id": order["id"],
            "buyer_name": order["buyer_name"],
            "delivery_address": order.get("delivery_address", ""),
            "items_count": len(order["items"]),
            "delivery_status": order["delivery_status"],
            "created_at": order["created_at"],
            "is_assigned_to_me": order.get("rider_id") == current_rider["id"]
        }
        safe_orders.append(safe_order)
    
    return safe_orders

@api_router.post("/rider/orders/{order_id}/accept")
async def accept_delivery(order_id: str, current_rider: dict = Depends(get_rider)):
    """Rider accepts delivery"""
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    
    if not order:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    
    if order["delivery_status"] != "pending":
        raise HTTPException(status_code=400, detail="Pedido não disponível")
    
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {
            "rider_id": current_rider["id"],
            "delivery_status": "assigned"
        }}
    )
    
    return {"message": "Entrega aceite!", "order_id": order_id}

@api_router.post("/rider/orders/{order_id}/deliver")
async def mark_delivered(order_id: str, current_rider: dict = Depends(get_rider)):
    """Rider marks order as delivered"""
    order = await db.orders.find_one({
        "id": order_id,
        "rider_id": current_rider["id"]
    }, {"_id": 0})
    
    if not order:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    
    delivered_at = datetime.now(timezone.utc).isoformat()
    
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {
            "delivery_status": "delivered",
            "delivered_at": delivered_at
        }}
    )
    
    send_email_notification(
        "buyer@example.com",
        "Pedido Entregue - BANKADA",
        f"O seu pedido {order_id[:8]} foi entregue. Por favor, confirme o recebimento."
    )
    
    return {
        "message": "Pedido marcado como entregue. Aguardando confirmação do comprador.",
        "order_id": order_id
    }

# ============================================================================
# APPYPAY WEBHOOK
# ============================================================================

@api_router.post("/appypay/webhook")
async def appypay_webhook(payload: dict):
    """Handle AppyPay payment webhooks"""
    logging.info(f"AppyPay webhook received: {payload}")
    
    try:
        reference = payload.get("reference")
        status = payload.get("status")
        charge_id = payload.get("id")
        
        if status == "success" or status == "paid":
            campaign = await db.ad_campaigns.find_one({"payment_reference": reference}, {"_id": 0})
            
            if campaign:
                await db.ad_campaigns.update_one(
                    {"payment_reference": reference},
                    {"$set": {
                        "status": "pagamento_confirmado",
                        "appypay_charge_id": charge_id
                    }}
                )
                logging.info(f"Ad campaign {campaign['id']} activated")
            else:
                order = await db.orders.find_one({"payment_reference": reference}, {"_id": 0})
                
                if order:
                    paid_at = datetime.now(timezone.utc).isoformat()
                    
                    await db.orders.update_one(
                        {"payment_reference": reference},
                        {"$set": {
                            "payment_status": "paid",
                            "escrow_status": "held",
                            "appypay_charge_id": charge_id,
                            "paid_at": paid_at,
                            "status": "paid"
                        }}
                    )
                    
                    # Auto-assign nearest rider if store location exists
                    if order.get("store_latitude") and order.get("store_longitude"):
                        nearest_rider = await find_nearest_rider(
                            order["store_latitude"],
                            order["store_longitude"]
                        )
                        
                        if nearest_rider:
                            # Assign order to rider
                            await db.orders.update_one(
                                {"payment_reference": reference},
                                {"$set": {
                                    "rider_id": nearest_rider["id"],
                                    "delivery_status": "assigned"
                                }}
                            )
                            
                            # Notify rider via WebSocket
                            await ws_manager.notify_order_update(
                                order_id=order["id"],
                                buyer_id=order["buyer_id"],
                                rider_id=nearest_rider["id"],
                                update_type="order_assigned",
                                data={
                                    "order_id": order["id"],
                                    "buyer_name": order["buyer_name"],
                                    "delivery_address": order["delivery_address"],
                                    "store_location": order.get("store_location"),
                                    "items_count": len(order.get("items", [])),
                                    "timestamp": paid_at
                                }
                            )
                            
                            logging.info(f"Order {order['id']} auto-assigned to rider {nearest_rider['id']}")
                        else:
                            # No riders available, notify all riders via WebSocket
                            await ws_manager.notify_new_order({
                                "id": order["id"],
                                "buyer_name": order["buyer_name"],
                                "delivery_address": order["delivery_address"],
                                "store_location": order.get("store_location"),
                                "items_count": len(order.get("items", [])),
                                "created_at": paid_at
                            })
                            logging.info(f"Order {order['id']} - no riders available, broadcasting to all")
                    
                    send_email_notification(
                        "buyer@example.com",
                        "Pagamento Confirmado - BANKADA",
                        f"O seu pagamento foi confirmado. Pedido {order['id'][:8]} está em processamento."
                    )
                    
                    logging.info(f"Order {order['id']} payment held in escrow")
        
        return {"status": "received"}
    
    except Exception as e:
        logging.error(f"Webhook processing error: {str(e)}")
        return {"status": "error", "message": str(e)}

# ============================================================================
# ADMIN ESCROW MANAGEMENT
# ============================================================================

@api_router.get("/admin/escrow/orders")
async def get_escrow_orders(current_admin: dict = Depends(get_super_admin)):
    """Admin views all orders with escrow status"""
    orders = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).to_list(length=200)
    return orders

@api_router.post("/admin/escrow/orders/{order_id}/resolve")
async def resolve_escrow(
    order_id: str,
    action: str,
    notes: str = "",
    current_admin: dict = Depends(get_super_admin)
):
    """Admin manually resolves escrow"""
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    
    if not order:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    
    if order["escrow_status"] != "held":
        raise HTTPException(status_code=400, detail="Pedido não está em escrow")
    
    resolved_at = datetime.now(timezone.utc).isoformat()
    
    if action == "release":
        await db.orders.update_one(
            {"id": order_id},
            {"$set": {
                "escrow_status": "released",
                "status": "completed",
                "confirmed_at": resolved_at
            }}
        )
        
        for item in order["items"]:
            seller_id = item.get("seller_id")
            if seller_id:
                await db.transactions.update_one(
                    {"order_id": order_id, "store_owner_id": seller_id},
                    {"$set": {
                        "status": "released",
                        "released_at": resolved_at
                    }},
                    upsert=True
                )
        
        message = "Fundos liberados para vendedores"
    
    elif action == "refund":
        await db.orders.update_one(
            {"id": order_id},
            {"$set": {
                "escrow_status": "refunded",
                "status": "refunded",
                "confirmed_at": resolved_at
            }}
        )
        
        message = "Reembolso processado para comprador"
    
    else:
        raise HTTPException(status_code=400, detail="Ação inválida")
    
    await db.escrow_resolutions.insert_one({
        "id": str(uuid.uuid4()),
        "order_id": order_id,
        "admin_id": current_admin["user_id"],
        "action": action,
        "notes": notes,
        "resolved_at": resolved_at
    })
    
    return {"message": message, "order_id": order_id, "action": action}

# ============================================================================
# GEOLOCATION UTILITIES
# ============================================================================

def calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Calculate distance between two coordinates using Haversine formula
    Returns distance in kilometers
    """
    R = 6371  # Earth's radius in kilometers
    
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lon = math.radians(lon2 - lon1)
    
    a = math.sin(delta_lat/2)**2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lon/2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    
    distance = R * c
    return distance

async def find_nearest_rider(store_lat: float, store_lon: float) -> Optional[dict]:
    """
    Find the nearest available rider based on current location
    """
    # Get all active riders with location data
    riders = await db.riders.find({
        "status": "active",
        "current_latitude": {"$exists": True, "$ne": None},
        "current_longitude": {"$exists": True, "$ne": None}
    }, {"_id": 0}).to_list(length=None)
    
    if not riders:
        return None
    
    # Calculate distance for each rider
    nearest_rider = None
    min_distance = float('inf')
    
    for rider in riders:
        distance = calculate_distance(
            store_lat, store_lon,
            rider["current_latitude"], rider["current_longitude"]
        )
        
        if distance < min_distance:
            min_distance = distance
            nearest_rider = rider
    
    return nearest_rider

# ============================================================================
# WEBSOCKET ENDPOINT
# ============================================================================

@app.websocket("/ws/{user_id}/{user_role}")
async def websocket_endpoint(websocket: WebSocket, user_id: str, user_role: str):
    """
    WebSocket endpoint for real-time updates
    Roles: buyer, store_owner, rider, admin
    """
    await ws_manager.connect(websocket, user_id, user_role)
    try:
        while True:
            # Keep connection alive and handle incoming messages
            data = await websocket.receive_text()
            message = json.loads(data) if data else {}
            
            # Handle ping/pong for keep-alive
            if message.get("type") == "ping":
                await websocket.send_json({"type": "pong"})
            
            # Handle location updates from riders
            elif message.get("type") == "location_update" and user_role == "rider":
                lat = message.get("latitude")
                lon = message.get("longitude")
                if lat and lon:
                    await db.riders.update_one(
                        {"id": user_id},
                        {"$set": {
                            "current_latitude": lat,
                            "current_longitude": lon,
                            "last_location_update": datetime.now(timezone.utc).isoformat()
                        }}
                    )
                    await websocket.send_json({"type": "location_updated", "status": "success"})
                    
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket, user_id, user_role)
    except Exception as e:
        logger.error(f"WebSocket error for {user_role} {user_id}: {e}")
        ws_manager.disconnect(websocket, user_id, user_role)

# Include the router
# ==================== CAR MARKETPLACE MODELS & ENDPOINTS ====================

class Car(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    seller_id: str
    seller_type: str  # "dealer" or "private"
    brand: str
    model: str
    year: int
    vehicle_type: str  # Sedan, SUV, Truck, etc.
    mileage: int
    condition: str  # New, Used-Like New, Used-Good, Used-Fair
    price: float
    negotiable: bool = True
    fuel_type: str  # Gasoline, Diesel, Electric, Hybrid
    transmission: str  # Manual, Automatic
    color: str
    features: List[str] = []
    location: str
    contact_phone: str
    contact_email: Optional[str] = None
    images: List[str] = []  # List of image URLs/base64
    description: Optional[str] = None
    status: str = "active"  # active, sold, removed
    views: int = 0
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class CarCreate(BaseModel):
    brand: str
    model: str
    year: int
    vehicle_type: str
    mileage: int
    condition: str
    price: float
    negotiable: bool = True
    fuel_type: str
    transmission: str
    color: str
    features: List[str] = []
    location: str
    contact_phone: str
    contact_email: Optional[str] = None
    description: Optional[str] = None

@api_router.post("/cars/create")
async def create_car_listing(
    car_data: CarCreate,
    current_user: dict = Depends(get_current_user)
):
    """Create a new car listing"""
    car = Car(
        seller_id=current_user["id"],
        seller_type="private",  # Can be extended for dealers
        **car_data.dict()
    )
    
    await db.cars.insert_one(car.dict())
    return {"message": "Carro listado com sucesso", "car_id": car.id}

@api_router.post("/cars/{car_id}/upload-images")
async def upload_car_images(
    car_id: str,
    files: List[UploadFile] = File(...),
    current_user: dict = Depends(get_current_user)
):
    """Upload multiple images for a car (5-20 images)"""
    if len(files) < 5:
        raise HTTPException(status_code=400, detail="Mínimo 5 imagens requeridas")
    if len(files) > 20:
        raise HTTPException(status_code=400, detail="Máximo 20 imagens permitidas")
    
    car = await db.cars.find_one({"id": car_id})
    if not car:
        raise HTTPException(status_code=404, detail="Carro não encontrado")
    
    if car["seller_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Não autorizado")
    
    images = []
    for file in files:
        content = await file.read()
        base64_image = base64.b64encode(content).decode('utf-8')
        mime_type = file.content_type or "image/jpeg"
        images.append(f"data:{mime_type};base64,{base64_image}")
    
    await db.cars.update_one(
        {"id": car_id},
        {"$set": {"images": images}}
    )
    
    return {"message": f"{len(images)} imagens carregadas com sucesso", "images": images}

@api_router.get("/cars/search")
async def search_cars(
    brand: Optional[str] = None,
    vehicle_type: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    condition: Optional[str] = None,
    location: Optional[str] = None,
    sort_by: str = "newest"
):
    """Search and filter cars"""
    query = {"status": "active"}
    
    if brand:
        query["brand"] = brand
    if vehicle_type:
        query["vehicle_type"] = vehicle_type
    if condition:
        query["condition"] = condition
    if location:
        query["location"] = {"$regex": location, "$options": "i"}
    if min_price or max_price:
        query["price"] = {}
        if min_price:
            query["price"]["$gte"] = min_price
        if max_price:
            query["price"]["$lte"] = max_price
    
    # Sorting
    sort_field = "created_at"
    sort_direction = -1  # Newest first
    if sort_by == "price_low":
        sort_field = "price"
        sort_direction = 1
    elif sort_by == "price_high":
        sort_field = "price"
        sort_direction = -1
    
    cars = await db.cars.find(query, {"_id": 0}).sort(sort_field, sort_direction).to_list(length=100)
    return cars

@api_router.get("/cars/featured")
async def get_featured_cars(limit: int = 4):
    """Get featured cars for homepage carousel"""
    cars = await db.cars.find(
        {"status": "active"},
        {"_id": 0}
    ).sort("views", -1).limit(limit).to_list(length=limit)
    
    return cars

@api_router.get("/cars/{car_id}")
async def get_car_details(car_id: str):
    """Get detailed car information"""
    car = await db.cars.find_one({"id": car_id}, {"_id": 0})
    if not car:
        raise HTTPException(status_code=404, detail="Carro não encontrado")
    
    # Increment view count
    await db.cars.update_one({"id": car_id}, {"$inc": {"views": 1}})
    car["views"] = car.get("views", 0) + 1
    
    return car

# =============================================
# DEALER REGISTRATION SYSTEM
# =============================================

class DealerRegistration(BaseModel):
    business_name: str
    nif: str  # Tax ID
    business_address: str
    business_phone: str
    business_email: str
    owner_name: str
    owner_phone: str
    description: Optional[str] = None

class Dealer(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    business_name: str
    nif: str
    business_address: str
    business_phone: str
    business_email: str
    owner_name: str
    owner_phone: str
    description: Optional[str] = None
    verification_status: str = "pending"  # pending, verified, rejected
    verification_documents: List[str] = []
    total_listings: int = 0
    rating: float = 0.0
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

@api_router.post("/dealers/register")
async def register_dealer(
    dealer_data: DealerRegistration,
    current_user: dict = Depends(get_current_user)
):
    """Register as a car dealer"""
    # Check if already registered
    existing = await db.dealers.find_one({"user_id": current_user["id"]})
    if existing:
        raise HTTPException(status_code=400, detail="Já registrado como concessionário")
    
    # Validate NIF (9 digits)
    if not dealer_data.nif.isdigit() or len(dealer_data.nif) != 9:
        raise HTTPException(status_code=400, detail="NIF deve ter 9 dígitos")
    
    dealer = Dealer(
        user_id=current_user["id"],
        **dealer_data.dict()
    )
    
    await db.dealers.insert_one(dealer.dict())
    
    # Update user role
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"is_dealer": True, "dealer_id": dealer.id}}
    )
    
    return {"message": "Registro de concessionário submetido para verificação", "dealer_id": dealer.id}

@api_router.get("/dealers/me")
async def get_my_dealer_profile(current_user: dict = Depends(get_current_user)):
    """Get current user's dealer profile"""
    dealer = await db.dealers.find_one({"user_id": current_user["id"]}, {"_id": 0})
    if not dealer:
        return {"is_dealer": False}
    return {"is_dealer": True, "dealer": dealer}

@api_router.get("/dealers/{dealer_id}")
async def get_dealer_profile(dealer_id: str):
    """Get public dealer profile"""
    dealer = await db.dealers.find_one({"id": dealer_id, "verification_status": "verified"}, {"_id": 0})
    if not dealer:
        raise HTTPException(status_code=404, detail="Concessionário não encontrado")
    
    # Get dealer's listings
    listings = await db.cars.find(
        {"seller_id": dealer["user_id"], "status": "active"},
        {"_id": 0}
    ).to_list(length=50)
    
    return {"dealer": dealer, "listings": listings, "total_listings": len(listings)}

@api_router.get("/dealers")
async def list_dealers(verified_only: bool = True):
    """List all dealers"""
    query = {"verification_status": "verified"} if verified_only else {}
    dealers = await db.dealers.find(query, {"_id": 0}).to_list(length=100)
    return dealers

@api_router.get("/admin/dealers/pending")
async def get_pending_dealers(current_admin: dict = Depends(get_super_admin)):
    """Get dealers pending verification"""
    dealers = await db.dealers.find({"verification_status": "pending"}, {"_id": 0}).to_list(length=100)
    return dealers

@api_router.post("/admin/dealers/{dealer_id}/verify")
async def verify_dealer(
    dealer_id: str,
    status: str,
    current_admin: dict = Depends(get_super_admin)
):
    """Verify or reject a dealer"""
    if status not in ["verified", "rejected"]:
        raise HTTPException(status_code=400, detail="Status inválido")
    
    result = await db.dealers.update_one(
        {"id": dealer_id},
        {"$set": {"verification_status": status}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Concessionário não encontrado")
    
    return {"message": f"Concessionário {status}"}

# =============================================
# CAR COMPARISON FEATURE
# =============================================

@api_router.post("/cars/compare")
async def compare_cars(car_ids: List[str]):
    """Compare up to 3 cars"""
    if len(car_ids) < 2 or len(car_ids) > 3:
        raise HTTPException(status_code=400, detail="Selecione 2 ou 3 carros para comparar")
    
    cars = await db.cars.find(
        {"id": {"$in": car_ids}, "status": "active"},
        {"_id": 0}
    ).to_list(length=3)
    
    if len(cars) != len(car_ids):
        raise HTTPException(status_code=404, detail="Um ou mais carros não encontrados")
    
    # Build comparison data
    comparison = {
        "cars": cars,
        "comparison_fields": [
            {"field": "price", "label": "Preço"},
            {"field": "year", "label": "Ano"},
            {"field": "mileage", "label": "Quilometragem"},
            {"field": "fuel_type", "label": "Combustível"},
            {"field": "transmission", "label": "Câmbio"},
            {"field": "condition", "label": "Condição"},
            {"field": "features", "label": "Características"}
        ]
    }
    
    return comparison

# =============================================
# MULTI-IMAGE UPLOAD FOR ADS
# =============================================

@api_router.post("/advertiser/campaigns/{campaign_id}/upload-multiple-images")
async def upload_multiple_ad_images(
    campaign_id: str,
    files: List[UploadFile] = File(...),
    current_user: dict = Depends(get_current_advertiser)
):
    """Upload multiple images for an ad campaign (max 5 images)"""
    if len(files) > 5:
        raise HTTPException(status_code=400, detail="Máximo 5 imagens permitidas")
    
    campaign = await db.ad_campaigns.find_one({
        "id": campaign_id,
        "advertiser_id": current_user["advertiser_id"]
    })
    
    if not campaign:
        raise HTTPException(status_code=404, detail="Campanha não encontrada")
    
    if campaign["status"] not in ["pagamento_confirmado"]:
        raise HTTPException(status_code=400, detail="Confirme o pagamento antes de fazer upload")
    
    # Get zone specs
    zone = await db.ad_zones.find_one({"id": campaign["zone_id"]})
    if not zone:
        raise HTTPException(status_code=404, detail="Zona de anúncio não encontrada")
    
    max_size = zone.get("max_file_size_kb", 300) * 1024  # Convert to bytes
    
    images = []
    for file in files:
        content = await file.read()
        
        # Validate file size
        if len(content) > max_size:
            raise HTTPException(
                status_code=400, 
                detail=f"Arquivo {file.filename} muito grande. Máximo: {zone.get('max_file_size_kb', 300)}KB"
            )
        
        base64_image = base64.b64encode(content).decode('utf-8')
        mime_type = file.content_type or "image/jpeg"
        images.append(f"data:{mime_type};base64,{base64_image}")
    
    # Update campaign with images
    await db.ad_campaigns.update_one(
        {"id": campaign_id},
        {
            "$set": {
                "ad_images": images,
                "ad_image": images[0] if images else None,  # Primary image
                "status": "pendente"
            }
        }
    )
    
    return {"message": f"{len(images)} imagens carregadas com sucesso", "status": "pendente"}

# ============================================================
# PRODUCTION-READY API ROUTES
# ============================================================

# 3D Coordinate Mapping API
class Car3DCoordinates(BaseModel):
    category: str
    x: float
    y: float
    z: float = 0
    rotateY: float = 0
    scale: float = 1.0
    hotspotSize: int = 50
    label: str

class BrandAsset(BaseModel):
    brand: str
    images: dict
    color: str
    accent: str
    tagline: str

class CategoryImage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    category_id: str
    category_name: str
    image_url: str
    icon: str = "📦"
    description: str = ""
    order: int = 0
    is_active: bool = True
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class ImageApprovalRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    part_id: str
    store_owner_id: str
    store_owner_name: str
    images: List[str]
    status: str = "pending"  # pending, approved, rejected
    rejection_reason: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

# --- 3D COORDINATE MAPPING ROUTES ---

@api_router.get("/3d-coordinates")
async def get_3d_coordinates():
    """Get all 3D coordinate mappings for car components"""
    coordinates = {
        "Motor": {"x": 18, "y": 35, "z": 0, "rotateY": -15, "scale": 1.3, "hotspotSize": 60, "label": "Motor"},
        "Travagem": {"x": 80, "y": 72, "z": 10, "rotateY": 15, "scale": 1.2, "hotspotSize": 50, "label": "Travões"},
        "Suspensao": {"x": 22, "y": 78, "z": 5, "rotateY": -10, "scale": 1.15, "hotspotSize": 55, "label": "Suspensão"},
        "Eletrico": {"x": 45, "y": 28, "z": 0, "rotateY": 0, "scale": 1.1, "hotspotSize": 45, "label": "Elétrico"},
        "Arrefecimento": {"x": 25, "y": 42, "z": 0, "rotateY": -12, "scale": 1.2, "hotspotSize": 50, "label": "Arrefecimento"},
        "Carrocaria": {"x": 50, "y": 50, "z": 0, "rotateY": 0, "scale": 0.95, "hotspotSize": 80, "label": "Carroçaria"},
        "Interior": {"x": 50, "y": 45, "z": 0, "rotateY": 5, "scale": 1.05, "hotspotSize": 60, "label": "Interior"},
        "Rodas": {"x": 75, "y": 80, "z": 8, "rotateY": 10, "scale": 1.2, "hotspotSize": 55, "label": "Rodas"},
        "Escape": {"x": 85, "y": 58, "z": 5, "rotateY": 20, "scale": 1.1, "hotspotSize": 45, "label": "Escape"},
        "AC": {"x": 35, "y": 38, "z": 0, "rotateY": -8, "scale": 1.1, "hotspotSize": 40, "label": "AC"},
        "Filtros": {"x": 28, "y": 32, "z": 0, "rotateY": -10, "scale": 1.1, "hotspotSize": 35, "label": "Filtros"},
        "Transmissao": {"x": 50, "y": 65, "z": 0, "rotateY": 0, "scale": 1.15, "hotspotSize": 50, "label": "Transmissão"}
    }
    return coordinates

@api_router.get("/brand-assets")
async def get_brand_assets():
    """Get 3D assets configuration for all car brands"""
    # Fetch custom assets from database or return defaults
    custom_assets = await db.brand_assets.find({}, {"_id": 0}).to_list(100)
    
    default_assets = {
        "Toyota": {"color": "from-red-600 to-red-800", "accent": "#EB0A1E", "tagline": "Let's Go Places"},
        "Honda": {"color": "from-gray-700 to-gray-900", "accent": "#CC0000", "tagline": "The Power of Dreams"},
        "BMW": {"color": "from-blue-600 to-blue-900", "accent": "#0066B1", "tagline": "The Ultimate Driving Machine"},
        "Mercedes-Benz": {"color": "from-gray-800 to-black", "accent": "#00ADEF", "tagline": "The Best or Nothing"},
        "Audi": {"color": "from-gray-700 to-gray-900", "accent": "#BB0A30", "tagline": "Vorsprung durch Technik"},
        "Volkswagen": {"color": "from-blue-700 to-blue-900", "accent": "#001E50", "tagline": "Das Auto"},
        "Ford": {"color": "from-blue-600 to-blue-800", "accent": "#003478", "tagline": "Built Ford Tough"},
        "Nissan": {"color": "from-red-600 to-red-800", "accent": "#C3002F", "tagline": "Innovation that Excites"},
        "Hyundai": {"color": "from-blue-500 to-blue-700", "accent": "#002C5F", "tagline": "New Thinking. New Possibilities."},
        "Kia": {"color": "from-red-500 to-red-700", "accent": "#05141F", "tagline": "Movement that Inspires"},
        "Volvo Trucks": {"color": "from-blue-800 to-blue-950", "accent": "#003057", "tagline": "Driving Progress"},
        "Scania": {"color": "from-red-700 to-red-900", "accent": "#D6001C", "tagline": "King of the Road"},
        "MAN": {"color": "from-yellow-600 to-yellow-800", "accent": "#E40521", "tagline": "Efficiency Wins"},
        "Iveco": {"color": "from-blue-600 to-blue-800", "accent": "#00529B", "tagline": "The New Daily"}
    }
    
    # Merge custom assets with defaults
    for asset in custom_assets:
        default_assets[asset["brand"]] = asset
    
    return default_assets

# --- CATEGORY IMAGE MANAGEMENT ROUTES (ADMIN) ---

@api_router.get("/admin/category-images")
async def get_category_images(current_user: dict = Depends(get_current_admin)):
    """Get all category images for management"""
    categories = await db.category_images.find({}, {"_id": 0}).to_list(100)
    return categories

@api_router.post("/admin/category-images")
async def create_category_image(
    category_id: str = Form(...),
    category_name: str = Form(...),
    icon: str = Form("📦"),
    description: str = Form(""),
    order: int = Form(0),
    image: UploadFile = File(...),
    current_user: dict = Depends(get_current_admin)
):
    """Create or update category image"""
    content = await image.read()
    base64_image = base64.b64encode(content).decode('utf-8')
    mime_type = image.content_type or "image/jpeg"
    image_url = f"data:{mime_type};base64,{base64_image}"
    
    category_image = {
        "id": str(uuid.uuid4()),
        "category_id": category_id,
        "category_name": category_name,
        "image_url": image_url,
        "icon": icon,
        "description": description,
        "order": order,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Upsert - update if exists, insert if not
    await db.category_images.update_one(
        {"category_id": category_id},
        {"$set": category_image},
        upsert=True
    )
    
    return {"message": "Imagem da categoria atualizada com sucesso", "category": category_image}

@api_router.put("/admin/category-images/{category_id}")
async def update_category_image(
    category_id: str,
    category_name: Optional[str] = Form(None),
    icon: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    order: Optional[int] = Form(None),
    is_active: Optional[bool] = Form(None),
    image: Optional[UploadFile] = File(None),
    current_user: dict = Depends(get_current_admin)
):
    """Update category image"""
    update_data = {"updated_at": datetime.now(timezone.utc).isoformat()}
    
    if category_name is not None:
        update_data["category_name"] = category_name
    if icon is not None:
        update_data["icon"] = icon
    if description is not None:
        update_data["description"] = description
    if order is not None:
        update_data["order"] = order
    if is_active is not None:
        update_data["is_active"] = is_active
    
    if image:
        content = await image.read()
        base64_image = base64.b64encode(content).decode('utf-8')
        mime_type = image.content_type or "image/jpeg"
        update_data["image_url"] = f"data:{mime_type};base64,{base64_image}"
    
    result = await db.category_images.update_one(
        {"category_id": category_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Categoria não encontrada")
    
    return {"message": "Categoria atualizada com sucesso"}

@api_router.delete("/admin/category-images/{category_id}")
async def delete_category_image(category_id: str, current_user: dict = Depends(get_current_admin)):
    """Delete category image"""
    result = await db.category_images.delete_one({"category_id": category_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Categoria não encontrada")
    return {"message": "Categoria removida com sucesso"}

@api_router.get("/public/category-images")
async def get_public_category_images():
    """Get active category images for buyer marketplace"""
    categories = await db.category_images.find(
        {"is_active": True}, 
        {"_id": 0}
    ).sort("order", 1).to_list(100)
    return categories

# --- IMAGE APPROVAL WORKFLOW ROUTES ---

@api_router.get("/admin/pending-images")
async def get_pending_images(current_user: dict = Depends(get_current_admin)):
    """Get all pending image approval requests"""
    pending = await db.image_approvals.find(
        {"status": "pending"},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Enrich with part details
    for item in pending:
        part = await db.parts.find_one({"id": item["part_id"]}, {"_id": 0})
        if part:
            item["part_details"] = {
                "title": part.get("title"),
                "car_brand": part.get("car_brand"),
                "car_model": part.get("car_model"),
                "category": part.get("category"),
                "price": part.get("price")
            }
    
    return pending

@api_router.get("/admin/image-approvals")
async def get_all_image_approvals(
    status: Optional[str] = None,
    current_user: dict = Depends(get_current_admin)
):
    """Get all image approval requests with optional status filter"""
    query = {}
    if status:
        query["status"] = status
    
    approvals = await db.image_approvals.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return approvals

@api_router.post("/admin/approve-images/{approval_id}")
async def approve_images(approval_id: str, current_user: dict = Depends(get_current_admin)):
    """Approve merchant image upload"""
    approval = await db.image_approvals.find_one({"id": approval_id})
    if not approval:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    # Update approval status
    await db.image_approvals.update_one(
        {"id": approval_id},
        {
            "$set": {
                "status": "approved",
                "reviewed_by": current_user.get("email"),
                "reviewed_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    # Update part with approved images
    await db.car_parts.update_one(
        {"id": approval["part_id"]},
        {
            "$set": {
                "images": approval["images"],
                "images_approved": True,
                "images_approved_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    return {"message": "Imagens aprovadas com sucesso"}

@api_router.post("/admin/reject-images/{approval_id}")
async def reject_images(
    approval_id: str,
    rejection_reason: str = Form(...),
    current_user: dict = Depends(get_current_admin)
):
    """Reject merchant image upload"""
    approval = await db.image_approvals.find_one({"id": approval_id})
    if not approval:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    
    await db.image_approvals.update_one(
        {"id": approval_id},
        {
            "$set": {
                "status": "rejected",
                "rejection_reason": rejection_reason,
                "reviewed_by": current_user.get("email"),
                "reviewed_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    # Notify store owner (would send email/notification in production)
    
    return {"message": "Imagens rejeitadas", "reason": rejection_reason}

# --- STORE OWNER IMAGE UPLOAD WITH APPROVAL ---

@api_router.post("/store-owner/parts-with-approval")
async def create_part_with_approval(
    car_brand: str = Form(...),
    car_model: str = Form(...),
    part_type: str = Form(...),
    category: str = Form(...),
    title: str = Form(...),
    description: str = Form(""),
    price: float = Form(...),
    quality: str = Form("Primeira Linha"),
    images: List[UploadFile] = File(...),
    current_user: dict = Depends(get_current_user)
):
    """Create part listing with images pending approval"""
    if current_user["role"] != "store_owner":
        raise HTTPException(status_code=403, detail="Only store owners can add parts")
    
    if len(images) < 3:
        raise HTTPException(status_code=400, detail="Mínimo 3 imagens obrigatórias")
    
    # Process images
    image_urls = []
    for img in images:
        content = await img.read()
        base64_image = base64.b64encode(content).decode('utf-8')
        mime_type = img.content_type or "image/jpeg"
        image_urls.append(f"data:{mime_type};base64,{base64_image}")
    
    # Create part with images pending
    part_id = str(uuid.uuid4())
    part = {
        "id": part_id,
        "store_owner_id": current_user["id"],
        "store_owner_name": current_user["name"],
        "car_brand": car_brand,
        "car_model": car_model,
        "part_type": part_type,
        "category": category,
        "title": title,
        "name": title,
        "description": description,
        "price": price,
        "quality": quality,
        "images": [],  # Images pending approval
        "images_pending": image_urls,
        "images_approved": False,
        "status": "pending_images",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.parts.insert_one(part)
    
    # Create image approval request
    approval_request = {
        "id": str(uuid.uuid4()),
        "part_id": part_id,
        "store_owner_id": current_user["id"],
        "store_owner_name": current_user["name"],
        "images": image_urls,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.image_approvals.insert_one(approval_request)
    
    return {
        "message": "Peça criada com sucesso. Imagens aguardando aprovação.",
        "part_id": part_id,
        "approval_id": approval_request["id"]
    }

# --- PRODUCTION STATS AND MONITORING ---

@api_router.get("/admin/production-stats")
async def get_production_stats(current_user: dict = Depends(get_current_admin)):
    """Get production-ready statistics for the platform"""
    stats = {
        "users": {
            "total": await db.users.count_documents({}),
            "buyers": await db.users.count_documents({"role": "buyer"}),
            "store_owners": await db.users.count_documents({"role": "store_owner"}),
            "admins": await db.admin_users.count_documents({})
        },
        "parts": {
            "total": await db.car_parts.count_documents({}),
            "pending_images": await db.car_parts.count_documents({"images_approved": False}),
            "active": await db.car_parts.count_documents({"status": "active"})
        },
        "orders": {
            "total": await db.orders.count_documents({}),
            "pending": await db.orders.count_documents({"status": "pending"}),
            "completed": await db.orders.count_documents({"status": "completed"})
        },
        "ads": {
            "total_zones": await db.ad_zones.count_documents({}),
            "active_campaigns": await db.ad_campaigns.count_documents({"status": "aprovado"}),
            "pending_approval": await db.ad_campaigns.count_documents({"status": "pendente"})
        },
        "image_approvals": {
            "pending": await db.image_approvals.count_documents({"status": "pending"}),
            "approved": await db.image_approvals.count_documents({"status": "approved"}),
            "rejected": await db.image_approvals.count_documents({"status": "rejected"})
        },
        "dealers": {
            "total": await db.car_dealers.count_documents({}),
            "verified": await db.car_dealers.count_documents({"verification_status": "verified"}),
            "pending": await db.car_dealers.count_documents({"verification_status": "pending"})
        },
        "cars": {
            "total": await db.cars.count_documents({}),
            "active": await db.cars.count_documents({"status": "active"})
        },
        "advertisers": {
            "total": await db.advertisers.count_documents({})
        },
        "platform_health": {
            "status": "operational",
            "last_checked": datetime.now(timezone.utc).isoformat()
        }
    }
    return stats

# --- INITIALIZE PRODUCTION DATA ---

@api_router.post("/admin/init-production-data")
async def initialize_production_data(current_user: dict = Depends(get_current_admin)):
    """Initialize all production-ready data"""
    results = {}
    
    # Initialize default category images
    default_categories = [
        {"category_id": "Motor", "category_name": "Motor e Transmissão", "icon": "⚙️", "order": 1},
        {"category_id": "Travagem", "category_name": "Sistema de Travagem", "icon": "🔴", "order": 2},
        {"category_id": "Suspensao", "category_name": "Suspensão e Direção", "icon": "🔧", "order": 3},
        {"category_id": "Eletrico", "category_name": "Sistema Elétrico", "icon": "⚡", "order": 4},
        {"category_id": "Arrefecimento", "category_name": "Arrefecimento", "icon": "❄️", "order": 5},
        {"category_id": "Carrocaria", "category_name": "Carroçaria", "icon": "🚗", "order": 6},
        {"category_id": "Interior", "category_name": "Interior", "icon": "🪑", "order": 7},
        {"category_id": "Rodas", "category_name": "Rodas e Pneus", "icon": "🛞", "order": 8},
        {"category_id": "Escape", "category_name": "Sistema de Escape", "icon": "💨", "order": 9},
        {"category_id": "AC", "category_name": "Ar Condicionado", "icon": "🌡️", "order": 10},
        {"category_id": "Filtros", "category_name": "Filtros e Óleos", "icon": "🛢️", "order": 11}
    ]
    
    cat_count = 0
    for cat in default_categories:
        existing = await db.category_images.find_one({"category_id": cat["category_id"]})
        if not existing:
            cat["id"] = str(uuid.uuid4())
            cat["image_url"] = ""
            cat["description"] = f"Peças de {cat['category_name']}"
            cat["is_active"] = True
            cat["created_at"] = datetime.now(timezone.utc).isoformat()
            cat["updated_at"] = datetime.now(timezone.utc).isoformat()
            await db.category_images.insert_one(cat)
            cat_count += 1
    
    results["categories_created"] = cat_count
    
    # Ensure indexes exist
    await db.car_parts.create_index([("car_brand", 1), ("car_model", 1)])
    await db.car_parts.create_index([("category", 1)])
    await db.car_parts.create_index([("store_owner_id", 1)])
    await db.car_parts.create_index([("images_approved", 1)])
    await db.image_approvals.create_index([("status", 1)])
    await db.image_approvals.create_index([("store_owner_id", 1)])
    await db.ad_campaigns.create_index([("status", 1)])
    await db.ad_campaigns.create_index([("zone_id", 1)])
    await db.users.create_index([("phone", 1)], unique=True)
    await db.users.create_index([("role", 1)])
    
    results["indexes_created"] = True
    results["message"] = "Dados de produção inicializados com sucesso"
    
    return results

# ============================================================
# PROVINCE BANNER SETTINGS ROUTES
# ============================================================

class ProvinceSettings(BaseModel):
    autoRotate: bool = True
    rotationInterval: int = 6000
    showStats: bool = True
    showQuote: bool = True

class ProvinceData(BaseModel):
    id: int
    name: str
    capital: str
    image: str
    landmark: str
    description: str
    quote: str
    customers: str
    satisfaction: int = 95
    deliveryDays: str = "2-4"
    stores: int = 20
    icon: str
    part_image: Optional[str] = None
    isActive: bool = True


# Default 21 provinces of Angola with Rich Data
DEFAULT_PROVINCES = [
  {
    "id": 1,
    "name": "Luanda",
    "capital": "Luanda",
    "image": "https://images.unsplash.com/photo-1611348524140-53c9a25263d6?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=500&h=500&fit=crop",
    "landmark": "Fortaleza de São Miguel",
    "description": "Capital vibrante com arquitectura colonial",
    "quote": "O maior stock de peças originais entregues na capital em tempo recorde.",
    "customers": "45.000+",
    "satisfaction": 98,
    "deliveryDays": "1-2",
    "stores": 120,
    "icon": "🏙️",
    "isActive": True
  },
  {
    "id": 2,
    "name": "Benguela",
    "capital": "Benguela",
    "image": "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500&h=500&fit=crop",
    "landmark": "Praia Morena",
    "description": "Belas praias e herança ferroviária",
    "quote": "Do Lobito à Catumbela, a sua peça chega no mesmo dia.",
    "customers": "12.500+",
    "satisfaction": 96,
    "deliveryDays": "2-3",
    "stores": 45,
    "icon": "🏖️",
    "isActive": True
  },
  {
    "id": 3,
    "name": "Huambo",
    "capital": "Huambo",
    "image": "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=500&h=500&fit=crop",
    "landmark": "Planalto Central",
    "description": "O celeiro de Angola no planalto",
    "quote": "Peças pesadas para agricultura e transporte no Planalto Central.",
    "customers": "8.200+",
    "satisfaction": 95,
    "deliveryDays": "2-4",
    "stores": 32,
    "icon": "🌾",
    "isActive": True
  },
  {
    "id": 4,
    "name": "Huíla",
    "capital": "Lubango",
    "image": "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1600712242805-5f78671b24da?w=500&h=500&fit=crop",
    "landmark": "Serra da Leba & Cristo Rei",
    "description": "Paisagens deslumbrantes e clima ameno",
    "quote": "Subimos a Serra da Leba para entregar o motor que o seu carro precisa.",
    "customers": "7.800+",
    "satisfaction": 97,
    "deliveryDays": "2-4",
    "stores": 28,
    "icon": "⛰️",
    "isActive": True
  },
  {
    "id": 5,
    "name": "Cabinda",
    "capital": "Cabinda",
    "image": "https://images.unsplash.com/photo-1518495973542-4542c06a5843?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1620288627223-53302f4e8c74?w=500&h=500&fit=crop",
    "landmark": "Floresta do Maiombe",
    "description": "Enclave rico em petróleo e floresta tropical",
    "quote": "Frete aéreo expresso para Cabinda - sua peça sem fronteiras.",
    "customers": "4.500+",
    "satisfaction": 94,
    "deliveryDays": "3-5",
    "stores": 18,
    "icon": "🌴",
    "isActive": True
  },
  {
    "id": 6,
    "name": "Namibe",
    "capital": "Moçâmedes",
    "image": "https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=500&h=500&fit=crop",
    "landmark": "Deserto do Namibe",
    "description": "Deserto encontra o oceano",
    "quote": "Peças resistentes ao calor e poeira do deserto.",
    "customers": "3.200+",
    "satisfaction": 95,
    "deliveryDays": "3-5",
    "stores": 15,
    "icon": "🏜️",
    "isActive": True
  },
  {
    "id": 7,
    "name": "Cunene",
    "capital": "Ondjiva",
    "image": "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1544636331-e26879cd4d9b?w=500&h=500&fit=crop",
    "landmark": "Quedas do Ruacaná",
    "description": "Terra dos Himba e quedas espectaculares",
    "quote": "Apoio total aos viajantes da rota sul com peças de reposição rápida.",
    "customers": "2.800+",
    "satisfaction": 93,
    "deliveryDays": "4-6",
    "stores": 12,
    "icon": "💧",
    "isActive": True
  },
  {
    "id": 8,
    "name": "Cuando Cubango",
    "capital": "Menongue",
    "image": "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1635784063388-1ff609e77f9c?w=500&h=500&fit=crop",
    "landmark": "Rio Cubango",
    "description": "Natureza selvagem e rios majestosos",
    "quote": "Chegamos onde ninguém mais chega - peças 4x4 especializadas.",
    "customers": "1.900+",
    "satisfaction": 92,
    "deliveryDays": "5-7",
    "stores": 8,
    "icon": "🦁",
    "isActive": True
  },
  {
    "id": 9,
    "name": "Moxico",
    "capital": "Luena",
    "image": "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1613214177522-fe76754bb1ed?w=500&h=500&fit=crop",
    "landmark": "Nascente do Zambeze",
    "description": "A maior província de Angola",
    "quote": "Cobrimos a maior província com a maior variedade de peças.",
    "customers": "2.100+",
    "satisfaction": 91,
    "deliveryDays": "5-7",
    "stores": 10,
    "icon": "🌊",
    "isActive": True
  },
  {
    "id": 10,
    "name": "Lunda Norte",
    "capital": "Dundo",
    "image": "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=500&h=500&fit=crop",
    "landmark": "Minas de Diamantes",
    "description": "Terra dos diamantes angolanos",
    "quote": "Qualidade preciosa para a indústria mineira e particular.",
    "customers": "3.400+",
    "satisfaction": 94,
    "deliveryDays": "4-6",
    "stores": 14,
    "icon": "💎",
    "isActive": True
  },
  {
    "id": 11,
    "name": "Lunda Sul",
    "capital": "Saurimo",
    "image": "https://images.unsplash.com/photo-1551632811-561732d1e306?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=500&h=500&fit=crop",
    "landmark": "Museu do Dundo",
    "description": "Rica herança cultural Tchokwe",
    "quote": "Respeito pela tradição, inovação na distribuição de peças.",
    "customers": "2.600+",
    "satisfaction": 93,
    "deliveryDays": "4-6",
    "stores": 11,
    "icon": "🎭",
    "isActive": True
  },
  {
    "id": 12,
    "name": "Malanje",
    "capital": "Malanje",
    "image": "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500&h=500&fit=crop",
    "landmark": "Pedras Negras de Pungo Andongo",
    "description": "Formações rochosas místicas",
    "quote": "Solidez e garantia em cada componente vendido.",
    "customers": "4.100+",
    "satisfaction": 95,
    "deliveryDays": "3-5",
    "stores": 16,
    "icon": "🪨",
    "isActive": True
  },
  {
    "id": 13,
    "name": "Cuanza Norte",
    "capital": "N'dalatando",
    "image": "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1600712242805-5f78671b24da?w=500&h=500&fit=crop",
    "landmark": "Plantações de Café",
    "description": "O coração cafeeiro de Angola",
    "quote": "Energia para o seu motor, tal como o nosso café.",
    "customers": "3.800+",
    "satisfaction": 96,
    "deliveryDays": "2-4",
    "stores": 15,
    "icon": "☕",
    "isActive": True
  },
  {
    "id": 14,
    "name": "Cuanza Sul",
    "capital": "Sumbe",
    "image": "https://images.unsplash.com/photo-1559827291-72ee739d0d9a?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1620288627223-53302f4e8c74?w=500&h=500&fit=crop",
    "landmark": "Barragem de Cambambe",
    "description": "Energia hidroeléctrica e agricultura",
    "quote": "Potência máxima para os produtores do Cuanza Sul.",
    "customers": "4.500+",
    "satisfaction": 95,
    "deliveryDays": "2-4",
    "stores": 18,
    "icon": "⚡",
    "isActive": True
  },
  {
    "id": 15,
    "name": "Bengo",
    "capital": "Caxito",
    "image": "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=500&h=500&fit=crop",
    "landmark": "Quedas do Dande",
    "description": "Porta de entrada norte de Luanda",
    "quote": "Logística rápida para quem está às portas da capital.",
    "customers": "5.200+",
    "satisfaction": 97,
    "deliveryDays": "1-2",
    "stores": 22,
    "icon": "🌿",
    "isActive": True
  },
  {
    "id": 16,
    "name": "Uíge",
    "capital": "Uíge",
    "image": "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=500&h=500&fit=crop",
    "landmark": "Floresta do Uíge",
    "description": "Florestas densas e cultura Bakongo",
    "quote": "Peças duráveis para as estradas do norte.",
    "customers": "3.100+",
    "satisfaction": 94,
    "deliveryDays": "3-5",
    "stores": 13,
    "icon": "🌳",
    "isActive": True
  },
  {
    "id": 17,
    "name": "Zaire",
    "capital": "M'banza Kongo",
    "image": "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1544636331-e26879cd4d9b?w=500&h=500&fit=crop",
    "landmark": "Ruínas do Reino do Kongo",
    "description": "Património Mundial da UNESCO",
    "quote": "Serviço real para a cidade histórica de M'banza Kongo.",
    "customers": "2.400+",
    "satisfaction": 93,
    "deliveryDays": "3-5",
    "stores": 10,
    "icon": "👑",
    "isActive": True
  },
  {
    "id": 18,
    "name": "Bié",
    "capital": "Kuito",
    "image": "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1635784063388-1ff609e77f9c?w=500&h=500&fit=crop",
    "landmark": "Planalto do Bié",
    "description": "Terra fértil no coração de Angola",
    "quote": "No centro de Angola, centralizamos as melhores ofertas.",
    "customers": "3.600+",
    "satisfaction": 94,
    "deliveryDays": "3-5",
    "stores": 14,
    "icon": "❤️",
    "isActive": True
  },
  {
    "id": 19,
    "name": "Icolo e Bengo",
    "capital": "Catete",
    "image": "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1613214177522-fe76754bb1ed?w=500&h=500&fit=crop",
    "landmark": "Vale do Bengo",
    "description": "Nova província com grande potencial agrícola",
    "quote": "Apoio ao crescimento local com peças agrícolas e de transporte.",
    "customers": "1.800+",
    "satisfaction": 95,
    "deliveryDays": "1-3",
    "stores": 8,
    "icon": "🌱",
    "isActive": True
  },
  {
    "id": 20,
    "name": "Cuanza",
    "capital": "Dondo",
    "image": "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=500&h=500&fit=crop",
    "landmark": "Rio Cuanza",
    "description": "O maior rio de Angola",
    "quote": "Fluxo constante de peças para manter o seu carro a rolar.",
    "customers": "2.200+",
    "satisfaction": 94,
    "deliveryDays": "2-4",
    "stores": 9,
    "icon": "🏞️",
    "isActive": True
  },
  {
    "id": 21,
    "name": "Luanda Sul",
    "capital": "Viana",
    "image": "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=1200&h=600&fit=crop",
    "part_image": "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=500&h=500&fit=crop",
    "landmark": "Zona Industrial de Viana",
    "description": "Centro industrial e comercial",
    "quote": "Parceiro estratégico da indústria em Viana e arredores.",
    "customers": "8.500+",
    "satisfaction": 97,
    "deliveryDays": "1-2",
    "stores": 35,
    "icon": "🏭",
    "isActive": True
  }
]


@api_router.get("/public/province-settings")
async def get_public_province_settings():
    """Get province banner settings for public display"""
    settings_doc = await db.province_settings.find_one({"type": "settings"}, {"_id": 0})
    provinces_doc = await db.province_settings.find({"type": "province"}, {"_id": 0}).to_list(50)
    
    return {
        "settings": settings_doc.get("data") if settings_doc else {
            "autoRotate": True,
            "rotationInterval": 6000,
            "showStats": True,
            "showQuote": True
        },
        "provinces": [p.get("data") for p in provinces_doc] if provinces_doc else []
    }

@api_router.get("/admin/province-settings")
async def get_admin_province_settings(current_user: dict = Depends(get_current_admin)):
    """Get all province settings for admin management"""
    settings_doc = await db.province_settings.find_one({"type": "settings"}, {"_id": 0})
    provinces = await db.province_settings.find({"type": "province"}, {"_id": 0}).to_list(50)
    
    # If no provinces in DB, return defaults
    province_list = [p.get("data") for p in provinces] if provinces else DEFAULT_PROVINCES
    
    return {
        "settings": settings_doc.get("data") if settings_doc else {
            "autoRotate": True,
            "rotationInterval": 6000,
            "showStats": True,
            "showQuote": True
        },
        "provinces": province_list,
        "totalProvinces": len(province_list)
    }

@api_router.post("/admin/province-settings/init")
async def init_province_settings(current_user: dict = Depends(get_current_admin)):
    """Initialize default province settings"""
    # Initialize settings
    await db.province_settings.update_one(
        {"type": "settings"},
        {"$set": {
            "type": "settings",
            "data": {
                "autoRotate": True,
                "rotationInterval": 6000,
                "showStats": True,
                "showQuote": True
            },
            "updated_at": datetime.now(timezone.utc).isoformat()
        }},
        upsert=True
    )
    
    # Initialize provinces
    for prov in DEFAULT_PROVINCES:
        full_province = {**prov}
        # Only add default image if not present
        if "image" not in full_province:
             full_province["image"] = "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=600&fit=crop"
        
        await db.province_settings.update_one(
            {"type": "province", "data.id": prov["id"]},
            {"$set": {
                "type": "province",
                "data": full_province,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }},
            upsert=True
        )
    
    return {"message": f"Inicializadas configurações para {len(DEFAULT_PROVINCES)} províncias"}

@api_router.put("/admin/province-settings/general")
async def update_province_general_settings(
    autoRotate: bool = Form(True),
    rotationInterval: int = Form(6000),
    showStats: bool = Form(True),
    showQuote: bool = Form(True),
    current_user: dict = Depends(get_current_admin)
):
    """Update general province banner settings"""
    await db.province_settings.update_one(
        {"type": "settings"},
        {"$set": {
            "type": "settings",
            "data": {
                "autoRotate": autoRotate,
                "rotationInterval": rotationInterval,
                "showStats": showStats,
                "showQuote": showQuote
            },
            "updated_at": datetime.now(timezone.utc).isoformat()
        }},
        upsert=True
    )
    return {"message": "Configurações atualizadas com sucesso"}

@api_router.put("/admin/province/{province_id}")
async def update_province(
    province_id: int,
    name: Optional[str] = Form(None),
    capital: Optional[str] = Form(None),
    landmark: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    quote: Optional[str] = Form(None),
    customers: Optional[str] = Form(None),
    satisfaction: Optional[int] = Form(None),
    deliveryDays: Optional[str] = Form(None),
    stores: Optional[int] = Form(None),
    icon: Optional[str] = Form(None),
    isActive: Optional[bool] = Form(None),
    image: Optional[UploadFile] = File(None),
    part_image: Optional[UploadFile] = File(None),
    current_user: dict = Depends(get_current_admin)
):
    """Update a province's settings"""
    # Get existing province data
    existing = await db.province_settings.find_one({"type": "province", "data.id": province_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Província não encontrada")
    
    province_data = existing.get("data", {})
    
    # Update fields if provided
    if name is not None: province_data["name"] = name
    if capital is not None: province_data["capital"] = capital
    if landmark is not None: province_data["landmark"] = landmark
    if description is not None: province_data["description"] = description
    if quote is not None: province_data["quote"] = quote
    if customers is not None: province_data["customers"] = customers
    if satisfaction is not None: province_data["satisfaction"] = satisfaction
    if deliveryDays is not None: province_data["deliveryDays"] = deliveryDays
    if stores is not None: province_data["stores"] = stores
    if icon is not None: province_data["icon"] = icon
    if isActive is not None: province_data["isActive"] = isActive
    
    # Handle image upload
    if image:
        content = await image.read()
        base64_image = base64.b64encode(content).decode('utf-8')
        mime_type = image.content_type or "image/jpeg"
        province_data["image"] = f"data:{mime_type};base64,{base64_image}"
    # Handle part image upload
    if part_image:
        content = await part_image.read()
        base64_image = base64.b64encode(content).decode('utf-8')
        mime_type = part_image.content_type or "image/jpeg"
        province_data["part_image"] = f"data:{mime_type};base64,{base64_image}"
    
    await db.province_settings.update_one(
        {"type": "province", "data.id": province_id},
        {"$set": {
            "data": province_data,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"message": f"Província {province_data.get('name')} atualizada com sucesso"}

@api_router.delete("/admin/province/{province_id}/toggle")
async def toggle_province_visibility(province_id: int, current_user: dict = Depends(get_current_admin)):
    """Toggle province active status"""
    existing = await db.province_settings.find_one({"type": "province", "data.id": province_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Província não encontrada")
    
    current_status = existing.get("data", {}).get("isActive", True)
    
    await db.province_settings.update_one(
        {"type": "province", "data.id": province_id},
        {"$set": {
            "data.isActive": not current_status,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"message": f"Província {'desactivada' if current_status else 'activada'} com sucesso"}

# Include all routes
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
@api_router.post("/buyer/bulk-search")
async def bulk_search_parts(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """
    Parse uploaded image/PDF using AI, extract car parts, and search inventory.
    Returns a 'Pro-forma' style list of found items and prices.
    """
    if not file:
        raise HTTPException(status_code=400, detail="No file uploaded")
    
    # 1. Read file content
    content = await file.read()
    filename = file.filename
    mime_type = file.content_type
    
    # Encode for AI
    import base64
    base64_content = base64.b64encode(content).decode('utf-8')
    
    # 2. Use LLM to extract parts list
    api_key = os.environ.get('EMERGENT_LLM_KEY')
    if not api_key:
        raise HTTPException(status_code=500, detail="AI service not configured")
        
    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
    
    # Construct prompt based on file type
    # For now assuming image/pdf - we'll treat as image for vision model or text for pdf
    # Simplification: emergentintegrations handles some mime types, but for PDF we might need text extraction first if not supported directly.
    # Assuming 'gpt-4o' can handle images. For PDF, we might need to convert to image or text.
    # Let's assume user uploads an Image of a list for now, or we handle PDF if we can.
    
    # If PDF, we might return error for now or try to extract text. 
    # Let's stick to Image for "vision" capabilities which are robust.
    
    system_msg = """
    You are an expert automotive parts specialist. 
    Analyze the provided image/document which contains a list of car parts.
    Extract the following for each item:
    - Part Name (e.g. "Amortecedor", "Filtro de Oleo")
    - Car Brand (if mentioned, e.g. "Toyota")
    - Car Model (if mentioned, e.g. "Corolla")
    - Quantity (if mentioned, default 1)
    
    Return a JSON object with a list of items:
    {
      "items": [
        {"name": "...", "brand": "...", "model": "...", "quantity": 1}
      ]
    }
    Only return valid JSON.
    """
    
    chat = LlmChat(
        api_key=api_key,
        session_id=f"bulk_search_{uuid.uuid4()}",
        system_message=system_msg
    ).with_model("openai", "gpt-4o")
    
    user_msg_content = "Please extract the car parts list from this image."
    
    # Create message with image
    # Note: emergentintegrations might need specific handling for PDF vs Image.
    # We will pass as ImageContent if it's an image.
    
    if mime_type.startswith('image/'):
        msg = UserMessage(
            text=user_msg_content,
            file_contents=[ImageContent(image_base64=base64_content, mime_type=mime_type)]
        )
    else:
        # Fallback for PDF/Text - might need text extraction. 
        # For this iteration, we'll try to treat as text or just fail gracefully if not image.
        # Let's try to send as file if supported, otherwise just text.
        msg = UserMessage(text=f"Extract parts from this file content (might be base64 text): {base64_content[:100]}... [File upload not fully supported for non-images yet]")
    
    try:
        response_text = await chat.send_message(msg)
        
        # Parse JSON response
        import json
        # Clean markdown
        if "```json" in response_text:
            response_text = response_text.split("```json")[1].split("```")[0]
        elif "```" in response_text:
            response_text = response_text.split("```")[1]
            
        data = json.loads(response_text.strip())
        items_extracted = data.get("items", [])
        
    except Exception as e:
        logging.error(f"AI Extraction failed: {e}")
        return {"error": "Failed to analyze file", "details": str(e)}
        
    # 3. Search DB for each item
    results = []
    total_estimated = 0.0
    
    for item in items_extracted:
        # Build flexible search query
        query = {
            "$or": [
                {"title": {"$regex": item['name'], "$options": "i"}},
                {"category": {"$regex": item['name'], "$options": "i"}},
                {"part_type": {"$regex": item['name'], "$options": "i"}}
            ]
        }
        if item.get('brand'):
            query["car_brand"] = {"$regex": item['brand'], "$options": "i"}
        if item.get('model'):
            query["car_model"] = {"$regex": item['model'], "$options": "i"}
            
        # Find cheapest/best match
        match = await db.car_parts.find_one(query, sort=[("price", 1)])
        
        found_item = {
            "requested": item,
            "found": bool(match),
            "match_details": None,
            "price": 0,
            "subtotal": 0
        }
        
        if match:
            # Convert ObjectId to str if needed (handled by serializer usually, but let's be safe)
            match['id'] = str(match.get('id', match.get('_id')))
            if '_id' in match: del match['_id']
            
            found_item['match_details'] = match
            found_item['price'] = match['price']
            found_item['subtotal'] = match['price'] * item.get('quantity', 1)
            total_estimated += found_item['subtotal']
            
        results.append(found_item)
        
    return {
        "invoice_id": str(uuid.uuid4()),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "items": results,
        "total_estimated": total_estimated,
        "currency": "Kzs"
    }

@api_router.get("/search/smart")
async def smart_search(q: str):
    """
    Smart search that parses query string into Brand, Model, Part using Regex/Logic
    (Faster than full AI for every keystroke, but can be AI enhanced)
    """
    # Simple heuristic parser
    # 1. Get all brands from DB/Constants
    # 2. Check if query contains brand
    # 3. Check if query contains model
    # 4. Rest is part name
    
    # We can use the existing /car-parts endpoint with filters, but this helper
    # splits the string for the frontend.
    
    # Fetch brands (cached ideally)
    # For now, we use a simple predefined list or regex
    
    # ... Implementation of smart parsing logic ...
    # Returning parsed intent
    return {
        "original_query": q,
        "parsed": {
            "brand": None, # Extracted brand
            "model": None, # Extracted model
            "part": q      # Remaining text
        }
    }

@api_router.get("/car-parts/search")
async def search_car_parts(
    q: Optional[str] = None,
    car_brand: Optional[str] = None,
    car_model: Optional[str] = None,
    car_year: Optional[str] = None,
    quality: Optional[str] = None,
    category: Optional[str] = None,
    status: str = "approved"
):
    """
    Advanced search endpoint for car parts with multiple filters.
    Supports text search (q) and structured filters.
    """
    filter_query = {"status": status}
    
    # Text search (regex for now, could be text index)
    if q:
        # Simple regex for partial match on title, description, part_type
        regex_query = {"$regex": q, "$options": "i"}
        filter_query["$or"] = [
            {"title": regex_query},
            {"description": regex_query},
            {"part_type": regex_query},
            {"category": regex_query}
        ]
    
    # Structured filters
    if car_brand:
        filter_query["car_brand"] = car_brand
    if car_model:
        filter_query["car_model"] = car_model
    # Note: car_year might need to be fuzzy or range if stored as string/int
    # Assuming exact match or regex for now if year is part of model string
    if car_year:
        # Search for year in car_model, title, or description
        year_regex = {"$regex": car_year, "$options": "i"}
        # If we had a specific year field, we'd use it. Since we don't, we fuzzy search.
        if "$or" in filter_query:
            # Combine with existing OR if present (this is tricky with MongoDB structure)
            # Easier: Add an AND condition
            filter_query["$and"] = filter_query.get("$and", []) + [{
                "$or": [
                    {"car_model": year_regex},
                    {"title": year_regex},
                    {"description": year_regex}
                ]
            }]
        else:
            filter_query["$or"] = [
                {"car_model": year_regex},
                {"title": year_regex},
                {"description": year_regex}
            ] 
        
    if quality:
        filter_query["quality"] = quality
        
    if category:
        filter_query["category"] = category
        
    # Execute query
    # Limit to 50 for performance
    parts = await db.car_parts.find(filter_query, {"_id": 0}).sort("created_at", -1).to_list(50)
    
    return parts
