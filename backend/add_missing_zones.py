import os
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timezone
import uuid
from dotenv import load_dotenv

load_dotenv('/app/backend/.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

async def add_missing_zones():
    new_zones = [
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
    ]

    count = 0
    for zone in new_zones:
        exists = await db.ad_zones.find_one({"zone_position": zone["zone_position"]})
        if not exists:
            await db.ad_zones.insert_one(zone)
            print(f"Added zone: {zone['zone_name']}")
            count += 1
        else:
            print(f"Zone exists: {zone['zone_name']}")
            
    print(f"Added {count} new zones.")

if __name__ == "__main__":
    asyncio.run(add_missing_zones())
