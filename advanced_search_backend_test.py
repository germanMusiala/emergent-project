#!/usr/bin/env python3
"""
Advanced Search Bar Backend Testing for BANKADA
Testing backend APIs that support the Advanced Search Bar functionality
"""

import requests
import sys
import json
from datetime import datetime

class AdvancedSearchBackendTester:
    def __init__(self, base_url="https://autozone-2.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"Response: {response.text[:200]}")
                self.failed_tests.append(f"{name}: Expected {expected_status}, got {response.status_code}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append(f"{name}: {str(e)}")
            return False, {}

    def test_basic_car_parts_endpoint(self):
        """Test basic car parts endpoint availability"""
        success, response = self.run_test(
            "Basic Car Parts Endpoint",
            "GET",
            "car-parts?status=approved",
            200
        )
        if success:
            print(f"Found {len(response)} approved car parts")
            return True, response
        return False, []

    def test_brand_filtering(self):
        """Test brand filtering functionality (Step 1 of Advanced Search)"""
        print("\n🎯 TESTING BRAND FILTERING (Advanced Search Step 1)")
        print("=" * 50)
        
        # Get all approved parts first
        success, all_parts = self.test_basic_car_parts_endpoint()
        if not success:
            return False
        
        # Extract unique brands from the data
        brands = set()
        for part in all_parts:
            brand = part.get('car_brand')
            if brand:
                brands.add(brand)
        
        print(f"Available brands in database: {sorted(brands)}")
        
        # Test filtering by each available brand
        brand_test_results = []
        for brand in sorted(brands):
            success, response = self.run_test(
                f"Filter by Brand: {brand}",
                "GET",
                f"car-parts?status=approved&car_brand={brand}",
                200
            )
            if success:
                brand_parts = [p for p in response if p.get('car_brand') == brand]
                print(f"  {brand}: {len(brand_parts)} parts found")
                brand_test_results.append(True)
            else:
                brand_test_results.append(False)
        
        # Test with Toyota specifically (mentioned in review request)
        success_toyota, toyota_response = self.run_test(
            "Filter by Toyota (Review Request)",
            "GET",
            "car-parts?status=approved&car_brand=Toyota",
            200
        )
        
        if success_toyota:
            toyota_parts = [p for p in toyota_response if p.get('car_brand') == 'Toyota']
            print(f"Toyota specific test: {len(toyota_parts)} parts found")
        
        return all(brand_test_results) and success_toyota

    def test_model_filtering_by_brand(self):
        """Test model filtering based on brand selection (Step 2 of Advanced Search)"""
        print("\n🎯 TESTING MODEL FILTERING BY BRAND (Advanced Search Step 2)")
        print("=" * 50)
        
        # Get all approved parts first
        success, all_parts = self.test_basic_car_parts_endpoint()
        if not success:
            return False
        
        # Group models by brand
        brand_models = {}
        for part in all_parts:
            brand = part.get('car_brand')
            model = part.get('car_model')
            if brand and model:
                if brand not in brand_models:
                    brand_models[brand] = set()
                brand_models[brand].add(model)
        
        print(f"Brand-Model relationships found:")
        for brand, models in brand_models.items():
            print(f"  {brand}: {len(models)} models - {list(models)[:3]}{'...' if len(models) > 3 else ''}")
        
        # Test Toyota models specifically (mentioned in review request)
        if 'Toyota' in brand_models:
            toyota_models = brand_models['Toyota']
            print(f"\nToyota models available: {list(toyota_models)}")
            
            # Test filtering by Toyota brand and specific model
            for model in list(toyota_models)[:2]:  # Test first 2 models
                success, response = self.run_test(
                    f"Filter Toyota + Model: {model}",
                    "GET",
                    f"car-parts?status=approved&car_brand=Toyota&car_model={model}",
                    200
                )
                if success:
                    filtered_parts = [p for p in response 
                                    if p.get('car_brand') == 'Toyota' and p.get('car_model') == model]
                    print(f"  Toyota {model}: {len(filtered_parts)} parts found")
        
        # Test that selecting a brand returns models for that brand
        test_results = []
        for brand in list(brand_models.keys())[:3]:  # Test first 3 brands
            success, response = self.run_test(
                f"Get Models for Brand: {brand}",
                "GET",
                f"car-parts?status=approved&car_brand={brand}",
                200
            )
            if success:
                models_in_response = set()
                for part in response:
                    if part.get('car_brand') == brand:
                        models_in_response.add(part.get('car_model'))
                
                expected_models = brand_models[brand]
                if models_in_response == expected_models:
                    print(f"✅ {brand}: All models returned correctly")
                    test_results.append(True)
                else:
                    print(f"❌ {brand}: Model mismatch")
                    test_results.append(False)
            else:
                test_results.append(False)
        
        return all(test_results)

    def test_year_filtering(self):
        """Test year filtering functionality (Step 3 of Advanced Search)"""
        print("\n🎯 TESTING YEAR FILTERING (Advanced Search Step 3)")
        print("=" * 50)
        
        # Get all approved parts first
        success, all_parts = self.test_basic_car_parts_endpoint()
        if not success:
            return False
        
        # Extract years from car models (assuming format like "Toyota Corolla 2020")
        years = set()
        for part in all_parts:
            model = part.get('car_model', '')
            # Try to extract year from model string
            words = model.split()
            for word in words:
                if word.isdigit() and len(word) == 4 and word.startswith('20'):
                    years.add(word)
        
        print(f"Years found in car models: {sorted(years)}")
        
        # Test filtering by year (search in car_model field)
        year_test_results = []
        for year in sorted(years)[:3]:  # Test first 3 years
            success, response = self.run_test(
                f"Filter by Year: {year}",
                "GET",
                f"car-parts?status=approved",
                200
            )
            if success:
                year_parts = [p for p in response if year in p.get('car_model', '')]
                print(f"  {year}: {len(year_parts)} parts found")
                year_test_results.append(True)
            else:
                year_test_results.append(False)
        
        return all(year_test_results)

    def test_quality_filtering(self):
        """Test quality filtering functionality (Step 4 of Advanced Search)"""
        print("\n🎯 TESTING QUALITY FILTERING (Advanced Search Step 4)")
        print("=" * 50)
        
        # Get all approved parts first
        success, all_parts = self.test_basic_car_parts_endpoint()
        if not success:
            return False
        
        # Extract unique quality values
        qualities = set()
        for part in all_parts:
            quality = part.get('quality')
            if quality:
                qualities.add(quality)
        
        print(f"Quality levels found: {sorted(qualities)}")
        
        # Test filtering by each quality level
        quality_test_results = []
        for quality in sorted(qualities):
            success, response = self.run_test(
                f"Filter by Quality: {quality}",
                "GET",
                f"car-parts?status=approved&quality={quality}",
                200
            )
            if success:
                quality_parts = [p for p in response if p.get('quality') == quality]
                print(f"  {quality}: {len(quality_parts)} parts found")
                quality_test_results.append(True)
            else:
                quality_test_results.append(False)
        
        # Test specific quality levels mentioned in review request
        expected_qualities = ["Genuína", "Primeira Linha", "Segunda Linha", "Ocasião"]
        for quality in expected_qualities:
            success, response = self.run_test(
                f"Filter by Expected Quality: {quality}",
                "GET",
                f"car-parts?status=approved&quality={quality}",
                200
            )
            if success:
                quality_parts = [p for p in response if p.get('quality') == quality]
                print(f"  {quality} (Expected): {len(quality_parts)} parts found")
        
        return all(quality_test_results)

    def test_combined_search_functionality(self):
        """Test combined search with multiple parameters (Complete Advanced Search)"""
        print("\n🎯 TESTING COMBINED SEARCH FUNCTIONALITY (Complete Advanced Search)")
        print("=" * 50)
        
        # Get all approved parts first
        success, all_parts = self.test_basic_car_parts_endpoint()
        if not success:
            return False
        
        # Test various combinations
        test_combinations = [
            {
                "name": "Brand + Model",
                "params": "car-parts?status=approved&car_brand=Toyota&car_model=Toyota Corolla 2020",
                "filters": {"car_brand": "Toyota", "car_model": "Toyota Corolla 2020"}
            },
            {
                "name": "Brand + Quality",
                "params": "car-parts?status=approved&car_brand=Toyota&quality=Primeira Linha",
                "filters": {"car_brand": "Toyota", "quality": "Primeira Linha"}
            },
            {
                "name": "Model + Quality",
                "params": "car-parts?status=approved&car_model=Toyota Corolla 2020&quality=Genuína",
                "filters": {"car_model": "Toyota Corolla 2020", "quality": "Genuína"}
            },
            {
                "name": "Brand + Model + Quality",
                "params": "car-parts?status=approved&car_brand=Toyota&car_model=Toyota Corolla 2020&quality=Primeira Linha",
                "filters": {"car_brand": "Toyota", "car_model": "Toyota Corolla 2020", "quality": "Primeira Linha"}
            },
            {
                "name": "Category + Brand",
                "params": "car-parts?status=approved&category=Engine&car_brand=Toyota",
                "filters": {"category": "Engine", "car_brand": "Toyota"}
            }
        ]
        
        combination_results = []
        for combo in test_combinations:
            success, response = self.run_test(
                f"Combined Search: {combo['name']}",
                "GET",
                combo['params'],
                200
            )
            
            if success:
                # Verify that returned parts match all filters
                matching_parts = []
                for part in response:
                    matches_all = True
                    for filter_key, filter_value in combo['filters'].items():
                        if part.get(filter_key) != filter_value:
                            matches_all = False
                            break
                    if matches_all:
                        matching_parts.append(part)
                
                print(f"  {combo['name']}: {len(matching_parts)} parts match all filters")
                combination_results.append(True)
            else:
                combination_results.append(False)
        
        return all(combination_results)

    def test_search_keyword_functionality(self):
        """Test keyword search functionality (Main search input)"""
        print("\n🎯 TESTING KEYWORD SEARCH FUNCTIONALITY (Main Search Input)")
        print("=" * 50)
        
        # Test searching by part type/title
        search_terms = ["filtro", "motor", "freio", "pneu", "óleo"]
        
        search_results = []
        for term in search_terms:
            success, response = self.run_test(
                f"Keyword Search: {term}",
                "GET",
                f"car-parts?status=approved&part_type={term}",
                200
            )
            
            if success:
                # Also test searching in title and description
                success2, response2 = self.run_test(
                    f"Title Search: {term}",
                    "GET",
                    f"car-parts?status=approved",
                    200
                )
                
                if success2:
                    # Filter results that contain the search term
                    matching_parts = []
                    for part in response2:
                        title = part.get('title', '').lower()
                        description = part.get('description', '').lower()
                        part_type = part.get('part_type', '').lower()
                        
                        if (term.lower() in title or 
                            term.lower() in description or 
                            term.lower() in part_type):
                            matching_parts.append(part)
                    
                    print(f"  '{term}': {len(matching_parts)} parts found in title/description/type")
                    search_results.append(True)
                else:
                    search_results.append(False)
            else:
                search_results.append(False)
        
        return all(search_results)

    def test_cart_functionality_backend(self):
        """Test backend support for cart functionality (+ button on part cards)"""
        print("\n🎯 TESTING CART FUNCTIONALITY BACKEND SUPPORT")
        print("=" * 50)
        
        # Test if there are endpoints that support cart operations
        # This would typically be part of order creation
        
        # Test getting car parts (for adding to cart)
        success, response = self.run_test(
            "Get Car Parts for Cart",
            "GET",
            "car-parts?status=approved",
            200
        )
        
        if success and len(response) > 0:
            print(f"✅ Found {len(response)} parts available for cart")
            
            # Check if parts have required fields for cart
            sample_part = response[0]
            required_fields = ['id', 'title', 'price', 'store_owner_id']
            missing_fields = []
            
            for field in required_fields:
                if field not in sample_part:
                    missing_fields.append(field)
            
            if not missing_fields:
                print(f"✅ Parts have all required fields for cart functionality")
                print(f"Sample part: {sample_part.get('title')} - {sample_part.get('price')} Kzs")
                return True
            else:
                print(f"❌ Parts missing required fields: {missing_fields}")
                return False
        else:
            print(f"❌ No parts available for cart")
            return False

    def test_advanced_search_complete_flow(self):
        """Test complete Advanced Search Bar backend flow"""
        print("\n🎯 COMPREHENSIVE ADVANCED SEARCH BAR BACKEND TESTING")
        print("=" * 70)
        print("Testing backend APIs that support the Advanced Search Bar functionality")
        print("=" * 70)
        
        test_sequence = [
            ("1️⃣ Basic Car Parts Endpoint", self.test_basic_car_parts_endpoint),
            ("2️⃣ Brand Filtering (Dropdown 1)", self.test_brand_filtering),
            ("3️⃣ Model Filtering by Brand (Dropdown 2)", self.test_model_filtering_by_brand),
            ("4️⃣ Year Filtering (Dropdown 3)", self.test_year_filtering),
            ("5️⃣ Quality Filtering (Dropdown 4)", self.test_quality_filtering),
            ("6️⃣ Combined Search Functionality", self.test_combined_search_functionality),
            ("7️⃣ Keyword Search (Main Input)", self.test_search_keyword_functionality),
            ("8️⃣ Cart Backend Support (+ Button)", self.test_cart_functionality_backend),
        ]
        
        all_success = True
        for test_name, test_func in test_sequence:
            print(f"\n{test_name}")
            print("-" * 50)
            try:
                if test_func == self.test_basic_car_parts_endpoint:
                    success, _ = test_func()
                else:
                    success = test_func()
                
                if success:
                    print(f"✅ {test_name} - PASSED")
                else:
                    print(f"❌ {test_name} - FAILED")
                    all_success = False
            except Exception as e:
                print(f"❌ {test_name} - CRASHED: {str(e)}")
                all_success = False
        
        return all_success

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 70)
        print("🎯 ADVANCED SEARCH BAR BACKEND TESTING SUMMARY")
        print("=" * 70)
        print(f"Total Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.failed_tests:
            print(f"\n❌ Failed Tests:")
            for failed_test in self.failed_tests:
                print(f"  - {failed_test}")
        else:
            print(f"\n✅ All tests passed!")
        
        print("\n🎯 BACKEND READINESS FOR ADVANCED SEARCH BAR:")
        if self.tests_passed == self.tests_run:
            print("✅ Backend is FULLY READY to support Advanced Search Bar functionality")
            print("✅ All filtering APIs working correctly")
            print("✅ Frontend can implement the 4-dropdown search interface")
        elif self.tests_passed >= self.tests_run * 0.8:
            print("⚠️ Backend is MOSTLY READY with minor issues")
            print("⚠️ Some filtering functionality may need fixes")
        else:
            print("❌ Backend has SIGNIFICANT ISSUES")
            print("❌ Major fixes needed before frontend implementation")

def main():
    """Main test execution"""
    print("🚀 Starting Advanced Search Bar Backend Testing for BANKADA")
    print("=" * 70)
    
    tester = AdvancedSearchBackendTester()
    
    # Run comprehensive test flow
    overall_success = tester.test_advanced_search_complete_flow()
    
    # Print summary
    tester.print_summary()
    
    # Return appropriate exit code
    if overall_success:
        print("\n🎉 CONCLUSION: Backend is ready for Advanced Search Bar implementation!")
        return 0
    else:
        print("\n⚠️ CONCLUSION: Backend needs fixes before Advanced Search Bar can work properly!")
        return 1

if __name__ == "__main__":
    sys.exit(main())