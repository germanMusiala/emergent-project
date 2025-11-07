"""
Escrow and Rider Models for BANKADA
"""
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, timezone
import uuid

class Rider(BaseModel):
    """Rider/Delivery person model"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    phone: str
    email: str
    password_hash: str
    status: str = "active"  # active, inactive
    current_latitude: Optional[float] = None
    current_longitude: Optional[float] = None
    last_location_update: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class RiderRegister(BaseModel):
    name: str
    phone: str
    email: str
    password: str

class RiderLogin(BaseModel):
    email: str
    password: str

class EscrowTransaction(BaseModel):
    """Enhanced escrow transaction"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_id: str
    buyer_id: str
    seller_id: str
    amount: float
    status: str = "held"  # held, released, refunded, manual_review
    payment_reference: str
    appypay_charge_id: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    released_at: Optional[str] = None
    timeout_at: str  # 48 hours from creation
    rider_id: Optional[str] = None
    delivery_status: str = "pending"  # pending, assigned, in_transit, delivered, confirmed
    buyer_confirmed_at: Optional[str] = None
    notes: Optional[str] = None

class Delivery(BaseModel):
    """Delivery tracking"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_id: str
    rider_id: Optional[str] = None
    buyer_address: str
    delivery_status: str = "pending"  # pending, assigned, picked_up, in_transit, delivered, confirmed
    assigned_at: Optional[str] = None
    delivered_at: Optional[str] = None
    confirmed_at: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class DeliveryAssign(BaseModel):
    """Assign delivery to rider"""
    delivery_id: str
    rider_id: str
