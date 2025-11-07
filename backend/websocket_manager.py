"""
WebSocket Manager for Real-Time Updates in BANKADA
Handles real-time notifications for orders, deliveries, and escrow status
"""
import asyncio
import json
import logging
from typing import Dict, Set
from fastapi import WebSocket, WebSocketDisconnect

logger = logging.getLogger(__name__)

class ConnectionManager:
    def __init__(self):
        # Store active connections by user_id
        self.active_connections: Dict[str, Set[WebSocket]] = {}
        # Store rider connections separately for quick access
        self.rider_connections: Dict[str, Set[WebSocket]] = {}
        # Store buyer connections
        self.buyer_connections: Dict[str, Set[WebSocket]] = {}
        # Store seller connections
        self.seller_connections: Dict[str, Set[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, user_id: str, user_role: str):
        """Connect a new websocket client"""
        await websocket.accept()
        
        # Add to general connections
        if user_id not in self.active_connections:
            self.active_connections[user_id] = set()
        self.active_connections[user_id].add(websocket)
        
        # Add to role-specific connections
        if user_role == "rider":
            if user_id not in self.rider_connections:
                self.rider_connections[user_id] = set()
            self.rider_connections[user_id].add(websocket)
        elif user_role == "buyer":
            if user_id not in self.buyer_connections:
                self.buyer_connections[user_id] = set()
            self.buyer_connections[user_id].add(websocket)
        elif user_role == "store_owner":
            if user_id not in self.seller_connections:
                self.seller_connections[user_id] = set()
            self.seller_connections[user_id].add(websocket)
        
        logger.info(f"WebSocket connected: {user_role} {user_id}")

    def disconnect(self, websocket: WebSocket, user_id: str, user_role: str):
        """Disconnect a websocket client"""
        # Remove from general connections
        if user_id in self.active_connections:
            self.active_connections[user_id].discard(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]
        
        # Remove from role-specific connections
        if user_role == "rider" and user_id in self.rider_connections:
            self.rider_connections[user_id].discard(websocket)
            if not self.rider_connections[user_id]:
                del self.rider_connections[user_id]
        elif user_role == "buyer" and user_id in self.buyer_connections:
            self.buyer_connections[user_id].discard(websocket)
            if not self.buyer_connections[user_id]:
                del self.buyer_connections[user_id]
        elif user_role == "store_owner" and user_id in self.seller_connections:
            self.seller_connections[user_id].discard(websocket)
            if not self.seller_connections[user_id]:
                del self.seller_connections[user_id]
        
        logger.info(f"WebSocket disconnected: {user_role} {user_id}")

    async def send_personal_message(self, message: dict, user_id: str):
        """Send a message to a specific user (all their connections)"""
        if user_id in self.active_connections:
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_json(message)
                except Exception as e:
                    logger.error(f"Error sending message to {user_id}: {e}")

    async def broadcast_to_riders(self, message: dict):
        """Broadcast a message to all connected riders"""
        for user_id, connections in self.rider_connections.items():
            for connection in connections:
                try:
                    await connection.send_json(message)
                except Exception as e:
                    logger.error(f"Error broadcasting to rider {user_id}: {e}")

    async def broadcast_to_buyers(self, message: dict):
        """Broadcast a message to all connected buyers"""
        for user_id, connections in self.buyer_connections.items():
            for connection in connections:
                try:
                    await connection.send_json(message)
                except Exception as e:
                    logger.error(f"Error broadcasting to buyer {user_id}: {e}")

    async def broadcast_to_sellers(self, message: dict):
        """Broadcast a message to all connected sellers"""
        for user_id, connections in self.seller_connections.items():
            for connection in connections:
                try:
                    await connection.send_json(message)
                except Exception as e:
                    logger.error(f"Error broadcasting to seller {user_id}: {e}")

    async def notify_order_update(self, order_id: str, buyer_id: str, rider_id: str = None, update_type: str = "status_change", data: dict = None):
        """Notify relevant parties about an order update"""
        message = {
            "type": update_type,
            "order_id": order_id,
            "data": data or {},
            "timestamp": data.get("timestamp") if data else None
        }
        
        # Notify buyer
        await self.send_personal_message(message, buyer_id)
        
        # Notify rider if assigned
        if rider_id:
            await self.send_personal_message(message, rider_id)

    async def notify_new_order(self, order_data: dict):
        """Notify all riders about a new order available"""
        message = {
            "type": "new_order",
            "order_id": order_data.get("id"),
            "data": order_data,
            "timestamp": order_data.get("created_at")
        }
        await self.broadcast_to_riders(message)

    async def notify_part_request_response(self, request_id: str, buyer_id: str, response_data: dict):
        """Notify buyer about a new response to their part request"""
        message = {
            "type": "part_request_response",
            "request_id": request_id,
            "data": response_data,
            "timestamp": response_data.get("created_at")
        }
        await self.send_personal_message(message, buyer_id)

# Global WebSocket manager instance
manager = ConnectionManager()
