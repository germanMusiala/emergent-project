#!/usr/bin/env python3
"""
Comprehensive validation test for BANKADA 4-step search flow filtering
"""
import requests
import json

BASE_URL = "https://vehicle-bazaar-14.preview.emergentagent.com/api"

def test_filtering_scenarios():
    """Test all filtering scenarios for the 4-step search flow"""
    
    print("🔍 BANKADA 4-Step Search Flow Filtering Validation")
    print("=" * 60)
    
    # Get all parts first
    response = requests.get(f"{BASE_URL}/car-parts?status=approved")
    all_parts = response.json()
    print(f"📊 Total approved parts in database: {len(all_parts)}")
    
    # Show data structure
    print("\n📋 Available data:")
    brands = set()
    models = set()
    categories = set()
    
    for part in all_parts:
        if part.get('car_brand'):
            brands.add(part['car_brand'])
        if part.get('car_model'):
            models.add(part['car_model'])
        if part.get('category'):
            categories.add(part['category'])
    
    print(f"Brands: {sorted(brands)}")
    print(f"Models: {sorted(models)}")
    print(f"Categories: {sorted(categories)}")
    
    # Test scenarios
    test_cases = [
        # Step 1: Brand filtering
        ("Brand: Toyota", {"car_brand": "Toyota"}),
        ("Brand: Honda", {"car_brand": "Honda"}),
        ("Brand: BMW", {"car_brand": "BMW"}),
        ("Brand: Mazda", {"car_brand": "Mazda"}),
        
        # Step 2: Brand + Model filtering
        ("Toyota + Corolla 2020", {"car_brand": "Toyota", "car_model": "Corolla 2020"}),
        ("Honda + Civic 2019", {"car_brand": "Honda", "car_model": "Civic 2019"}),
        ("BMW + Serie 3 2021", {"car_brand": "BMW", "car_model": "Serie 3 2021"}),
        ("Mazda + CX-5 2020", {"car_brand": "Mazda", "car_model": "CX-5 2020"}),
        
        # Step 3: Category filtering
        ("Category: Engine", {"category": "Engine"}),
        ("Category: Brakes", {"category": "Brakes"}),
        ("Category: Tires", {"category": "Tires"}),
        ("Category: Cooling", {"category": "Cooling"}),
        ("Category: Other", {"category": "Other"}),
        
        # Step 4: Combined filtering (Brand + Model + Category)
        ("Toyota + Corolla + Engine", {"car_brand": "Toyota", "car_model": "Corolla 2020", "category": "Engine"}),
        ("Honda + Civic + Brakes", {"car_brand": "Honda", "car_model": "Civic 2019", "category": "Brakes"}),
        ("BMW + Serie 3 + Tires", {"car_brand": "BMW", "car_model": "Serie 3 2021", "category": "Tires"}),
        ("Mazda + CX-5 + Cooling", {"car_brand": "Mazda", "car_model": "CX-5 2020", "category": "Cooling"}),
        
        # Edge cases
        ("Non-existent Brand", {"car_brand": "NonExistentBrand"}),
        ("Non-existent Category", {"category": "NonExistentCategory"}),
        ("Empty Brand", {"car_brand": ""}),
    ]
    
    print(f"\n🧪 Running {len(test_cases)} test scenarios...")
    print("-" * 60)
    
    passed = 0
    failed = 0
    
    for test_name, params in test_cases:
        # Build query string
        query_params = ["status=approved"]
        for key, value in params.items():
            if value:  # Only add non-empty values
                query_params.append(f"{key}={value}")
        
        query_string = "&".join(query_params)
        url = f"{BASE_URL}/car-parts?{query_string}"
        
        try:
            response = requests.get(url)
            if response.status_code == 200:
                results = response.json()
                print(f"✅ {test_name:<30} → {len(results)} parts")
                
                # Validate results match filter criteria
                valid = True
                for part in results:
                    for key, expected_value in params.items():
                        if expected_value and part.get(key) != expected_value:
                            valid = False
                            break
                
                if valid:
                    passed += 1
                else:
                    print(f"   ⚠️  Warning: Some results don't match filter criteria")
                    failed += 1
            else:
                print(f"❌ {test_name:<30} → HTTP {response.status_code}")
                failed += 1
                
        except Exception as e:
            print(f"❌ {test_name:<30} → Error: {str(e)}")
            failed += 1
    
    print("-" * 60)
    print(f"📊 Results: {passed} passed, {failed} failed")
    print(f"Success rate: {(passed/(passed+failed)*100):.1f}%")
    
    # Test protected endpoints
    print(f"\n🔒 Testing Protected Endpoints...")
    
    # Try to access admin endpoints without token
    admin_endpoints = [
        "admin/stats",
        "admin/users", 
        "admin/advertisements",
        "admin/settings"
    ]
    
    for endpoint in admin_endpoints:
        response = requests.get(f"{BASE_URL}/{endpoint}")
        if response.status_code == 401:
            print(f"✅ {endpoint:<20} → Properly protected (401)")
        else:
            print(f"❌ {endpoint:<20} → Not protected ({response.status_code})")
    
    return passed, failed

if __name__ == "__main__":
    test_filtering_scenarios()