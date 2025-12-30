#!/usr/bin/env python3
"""
BANKADA API Verification Test
Testing specific requirements from review request:
1. Check /api/admin/ad-zones (admin token required)
2. Look for "Sidebar Esquerda Extra", "Sidebar Direita Extra", "Banner Rodapé", "Grid Interstitial"
3. Verify they have "status": "disponivel"
4. Verify /api/buyer/bulk-search endpoint exists
"""

import requests
import sys
import json

class BankadaVerificationTester:
    def __init__(self, base_url="https://autozone-2.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.super_admin_token = None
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
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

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

    def test_admin_init(self):
        """Initialize admin user"""
        success, response = self.run_test(
            "Admin Initialization",
            "POST",
            "admin/auth/init",
            200
        )
        if success:
            print(f"Admin init response: {response.get('message', 'No message')}")
        return success

    def test_super_admin_login(self):
        """Test super admin login"""
        success, response = self.run_test(
            "Super Admin Login",
            "POST",
            "admin/auth/login",
            200,
            data={"email": "admin@bankada7.ao", "password": "Angola2025!!!"}
        )
        if success and 'token' in response:
            self.super_admin_token = response['token']
            print(f"Super Admin token obtained: {self.super_admin_token[:20]}...")
            return True
        return False

    def test_new_ad_zones_verification(self):
        """Test verification of 4 new ad zones as requested"""
        print("\n🎯 TESTING NEW AD ZONES VERIFICATION")
        print("=" * 60)
        
        # Step 1: Initialize admin and login
        if not self.test_admin_init():
            return False
        
        if not self.test_super_admin_login():
            return False
        
        # Step 2: Get all ad zones
        success, zones = self.run_test(
            "Get All Ad Zones",
            "GET",
            "admin/ad-zones",
            200,
            token=self.super_admin_token
        )
        
        if not success:
            print("❌ Failed to retrieve ad zones")
            return False
        
        print(f"✅ Retrieved {len(zones)} ad zones from database")
        
        # Step 3: Look for the 4 specific new zones
        required_zones = [
            "Sidebar Esquerda Extra",
            "Sidebar Direita Extra", 
            "Banner Rodapé",
            "Grid Interstitial"
        ]
        
        found_zones = {}
        for zone in zones:
            zone_name = zone.get('zone_name', '')
            for required_zone in required_zones:
                if required_zone in zone_name:
                    found_zones[required_zone] = zone
                    print(f"✅ Found zone: {zone_name}")
                    print(f"   - Status: {zone.get('status', 'N/A')}")
                    print(f"   - Zone ID: {zone.get('id', 'N/A')}")
                    print(f"   - Position: {zone.get('zone_position', 'N/A')}")
                    print(f"   - Price: {zone.get('price_per_week', 'N/A')} Kzs/week")
        
        # Step 4: Verify all 4 zones were found
        missing_zones = []
        for required_zone in required_zones:
            if required_zone not in found_zones:
                missing_zones.append(required_zone)
        
        if missing_zones:
            print(f"❌ Missing zones: {missing_zones}")
            return False
        
        print(f"✅ All 4 required zones found!")
        
        # Step 5: Verify they have "status": "disponivel"
        status_check_passed = True
        for zone_name, zone_data in found_zones.items():
            status = zone_data.get('status', '')
            if status == 'disponivel':
                print(f"✅ {zone_name}: status = 'disponivel' ✓")
            else:
                print(f"❌ {zone_name}: status = '{status}' (expected 'disponivel')")
                status_check_passed = False
        
        return status_check_passed
    
    def test_bulk_search_endpoint(self):
        """Test /api/buyer/bulk-search endpoint"""
        print("\n🔍 TESTING BULK SEARCH ENDPOINT")
        print("=" * 40)
        
        # Test 1: Check endpoint exists (should return 400 if no file, or 401/400 instead of 404)
        success1, response1 = self.run_test(
            "Bulk Search - No File (Check Endpoint Exists)",
            "POST",
            "buyer/bulk-search",
            400  # Should return 400 for missing file, not 404
        )
        
        if not success1:
            # Try with 401 (unauthorized) which is also acceptable
            success1_alt, response1_alt = self.run_test(
                "Bulk Search - Check 401 Response",
                "POST", 
                "buyer/bulk-search",
                401
            )
            if success1_alt:
                print("✅ Endpoint exists (returns 401 - unauthorized)")
                success1 = True
            else:
                print("❌ Endpoint might not exist (returns 404)")
        else:
            print("✅ Endpoint exists (returns 400 - bad request)")
        
        return success1

    def run_verification_tests(self):
        """Run all verification tests"""
        print("🎯 RUNNING VERIFICATION TESTS FOR REVIEW REQUEST")
        print("=" * 60)
        
        verification_tests = [
            ("New Ad Zones Verification", self.test_new_ad_zones_verification),
            ("Bulk Search Endpoint", self.test_bulk_search_endpoint),
        ]
        
        all_passed = True
        for test_name, test_func in verification_tests:
            try:
                print(f"\n🧪 Running: {test_name}")
                success = test_func()
                if success:
                    print(f"✅ {test_name} - PASSED")
                else:
                    print(f"❌ {test_name} - FAILED")
                    all_passed = False
            except Exception as e:
                print(f"💥 {test_name} - CRASHED: {str(e)}")
                all_passed = False
        
        # Final summary
        print(f"\n📊 FINAL SUMMARY")
        print("=" * 40)
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Tests failed: {self.tests_run - self.tests_passed}")
        
        if self.failed_tests:
            print(f"\n❌ Failed tests:")
            for failed in self.failed_tests:
                print(f"  - {failed}")
        
        if all_passed:
            print(f"\n🎉 ALL VERIFICATION TESTS PASSED!")
        else:
            print(f"\n❌ SOME VERIFICATION TESTS FAILED!")
        
        return all_passed

if __name__ == "__main__":
    tester = BankadaVerificationTester()
    
    print("🎯 BANKADA AD ZONES VERIFICATION TEST")
    print("=" * 60)
    print("Testing specific requirements from review request:")
    print("1. Check /api/admin/ad-zones (admin token required)")
    print("2. Look for 'Sidebar Esquerda Extra', 'Sidebar Direita Extra', 'Banner Rodapé', 'Grid Interstitial'")
    print("3. Verify they have 'status': 'disponivel'")
    print("4. Verify /api/buyer/bulk-search endpoint exists")
    print("=" * 60)
    
    success = tester.run_verification_tests()
    
    sys.exit(0 if success else 1)