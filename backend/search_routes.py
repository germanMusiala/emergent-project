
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
        # If year is stored separately
        # filter_query["car_year"] = car_year
        # Or if it's part of title/description
        pass 
        
    if quality:
        filter_query["quality"] = quality
        
    if category:
        filter_query["category"] = category
        
    # Execute query
    # Limit to 50 for performance
    parts = await db.car_parts.find(filter_query, {"_id": 0}).sort("created_at", -1).to_list(50)
    
    return parts
