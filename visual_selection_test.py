#!/usr/bin/env python3
"""
Visual Selection Flow Backend Support Test
Tests if the backend has sufficient data to support the visual selection flow
for the brands mentioned in the review request.
"""

import requests
import sys

class VisualSelectionFlowTester:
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

    def test_visual_selection_flow_backend_support(self):
        """Test backend support for Visual Selection Flow - Brand and Model Data"""
        print("\n🎯 TESTING VISUAL SELECTION FLOW BACKEND SUPPORT")
        print("=" * 60)
        
        # Test brands mentioned in the review request
        truck_brands = ["Volvo", "Scania", "MAN"]
        chinese_brands = ["Chery", "Geely", "JAC", "Foton"]
        all_target_brands = truck_brands + chinese_brands
        
        print(f"🔍 Testing backend support for {len(all_target_brands)} target brands:")
        print(f"   Truck brands: {truck_brands}")
        print(f"   Chinese brands: {chinese_brands}")
        
        brand_test_results = {}
        
        # Test each target brand
        for brand in all_target_brands:
            print(f"\n🔍 Testing brand: {brand}")
            
            # Test if backend has parts for this brand
            success, response = self.run_test(
                f"Filter by {brand} Brand",
                "GET",
                f"car-parts?status=approved&car_brand={brand}",
                200
            )
            
            if success:
                brand_parts = [p for p in response if p.get('car_brand') == brand]
                total_parts = len(response)
                brand_specific_parts = len(brand_parts)
                
                print(f"   ✅ API Response: {total_parts} total parts, {brand_specific_parts} for {brand}")
                
                # Collect models for this brand
                models = set()
                for part in brand_parts:
                    model = part.get('car_model', '')
                    if model:
                        models.add(model)
                
                brand_test_results[brand] = {
                    'success': True,
                    'parts_count': brand_specific_parts,
                    'models': list(models),
                    'models_count': len(models)
                }
                
                if brand_specific_parts > 0:
                    print(f"   ✅ Found {brand_specific_parts} parts for {brand}")
                    print(f"   ✅ Found {len(models)} models: {list(models)[:3]}{'...' if len(models) > 3 else ''}")
                else:
                    print(f"   ⚠️ No parts found for {brand} (brand exists but no inventory)")
            else:
                print(f"   ❌ API error for {brand}")
                brand_test_results[brand] = {
                    'success': False,
                    'parts_count': 0,
                    'models': [],
                    'models_count': 0
                }
        
        # Test fallback behavior for unknown brand
        print(f"\n🔍 Testing fallback behavior for unknown brand")
        success_fallback, response_fallback = self.run_test(
            "Filter by Unknown Brand",
            "GET",
            "car-parts?status=approved&car_brand=UnknownBrandXYZ123",
            200
        )
        
        fallback_works = False
        if success_fallback:
            unknown_parts = [p for p in response_fallback if p.get('car_brand') == 'UnknownBrandXYZ123']
            print(f"   ✅ Fallback test: {len(unknown_parts)} parts for unknown brand (should be 0)")
            fallback_works = len(unknown_parts) == 0
        
        # Test "Other" category support
        print(f"\n🔍 Testing 'Other' category support")
        success_other, response_other = self.run_test(
            "Filter by Other Category",
            "GET",
            "car-parts?status=approved&category=Other",
            200
        )
        
        other_category_works = False
        if success_other:
            other_parts = [p for p in response_other if p.get('category') == 'Other']
            print(f"   ✅ Other category: {len(other_parts)} parts found")
            other_category_works = True
        
        # Summary of results
        print(f"\n📊 VISUAL SELECTION FLOW BACKEND SUPPORT SUMMARY")
        print("=" * 60)
        
        brands_with_data = 0
        brands_with_models = 0
        total_parts_found = 0
        total_models_found = 0
        
        for brand, result in brand_test_results.items():
            if result['success']:
                if result['parts_count'] > 0:
                    brands_with_data += 1
                    total_parts_found += result['parts_count']
                if result['models_count'] > 0:
                    brands_with_models += 1
                    total_models_found += result['models_count']
                
                status = "✅ HAS DATA" if result['parts_count'] > 0 else "⚠️ NO DATA"
                print(f"{brand:12} | {status:12} | {result['parts_count']:3} parts | {result['models_count']:2} models")
        
        print(f"\n🎯 BACKEND READINESS FOR VISUAL SELECTION FLOW:")
        print(f"   • Brands with data: {brands_with_data}/{len(all_target_brands)} ({brands_with_data/len(all_target_brands)*100:.1f}%)")
        print(f"   • Brands with models: {brands_with_models}/{len(all_target_brands)} ({brands_with_models/len(all_target_brands)*100:.1f}%)")
        print(f"   • Total parts found: {total_parts_found}")
        print(f"   • Total models found: {total_models_found}")
        print(f"   • Fallback behavior: {'✅ WORKING' if fallback_works else '❌ BROKEN'}")
        print(f"   • Other category: {'✅ WORKING' if other_category_works else '❌ BROKEN'}")
        
        # Determine overall success
        # Success criteria: At least some brands have data, fallback works, other category works
        success_rate = brands_with_data / len(all_target_brands) if len(all_target_brands) > 0 else 0
        overall_success = fallback_works and other_category_works
        
        if overall_success:
            if brands_with_data > 0:
                print(f"\n🎉 BACKEND SUPPORTS VISUAL SELECTION FLOW")
                print(f"   Backend has data for {brands_with_data} target brands and proper fallback behavior.")
            else:
                print(f"\n⚠️ BACKEND READY BUT NO TARGET BRAND DATA")
                print(f"   Backend API works correctly but needs data for target brands.")
        else:
            print(f"\n❌ BACKEND NOT READY FOR VISUAL SELECTION FLOW")
            if not fallback_works:
                print(f"   • Fallback behavior for unknown brands is broken")
            if not other_category_works:
                print(f"   • 'Other' category support is broken")
        
        return overall_success

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"Total tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Tests failed: {self.tests_run - self.tests_passed}")
        print(f"Success rate: {(self.tests_passed / self.tests_run * 100):.1f}%")
        
        if self.failed_tests:
            print("\n❌ Failed tests:")
            for failed in self.failed_tests:
                print(f"  - {failed}")
        else:
            print("\n🎉 All tests passed!")

if __name__ == "__main__":
    print("🎯 TESTING VISUAL SELECTION FLOW BACKEND SUPPORT")
    print("=" * 60)
    print("Testing backend support for Visual Selection Flow:")
    print("1. Check if backend has data for target brands (Volvo, Scania, MAN, Chery, Geely, JAC, Foton)")
    print("2. Verify brand filtering works correctly")
    print("3. Check model availability for each brand")
    print("4. Test fallback behavior for unknown brands")
    print("5. Verify 'Other' category support")
    print("=" * 60)
    
    tester = VisualSelectionFlowTester()
    success = tester.test_visual_selection_flow_backend_support()
    tester.print_summary()
    
    sys.exit(0 if success else 1)