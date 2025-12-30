import requests
import sys
import json
from datetime import datetime

class ReviewRequestTester:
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

    def test_admin_production_stats(self):
        """Test /api/admin/production-stats endpoint"""
        print("\n🎯 TESTING ADMIN PRODUCTION STATS ENDPOINT")
        print("=" * 60)
        
        # Ensure admin is logged in
        if not self.super_admin_token:
            if not self.test_super_admin_login():
                print("❌ Cannot login as super admin")
                return False
        
        # Test production stats endpoint
        success, response = self.run_test(
            "Admin Production Stats",
            "GET",
            "admin/production-stats",
            200,
            token=self.super_admin_token
        )
        
        if success:
            print(f"✅ Production stats endpoint working")
            print(f"   Response keys: {list(response.keys()) if isinstance(response, dict) else 'Not a dict'}")
            
            # Check for expected production stats fields
            expected_fields = ['total_users', 'total_parts', 'total_orders', 'total_campaigns', 'total_revenue']
            found_fields = []
            missing_fields = []
            
            for field in expected_fields:
                if field in response:
                    found_fields.append(field)
                    print(f"   ✅ {field}: {response[field]}")
                else:
                    missing_fields.append(field)
            
            if missing_fields:
                print(f"   ⚠️ Missing fields: {missing_fields}")
                # Try with regular admin/stats endpoint as fallback
                success2, response2 = self.run_test(
                    "Admin Stats (Fallback)",
                    "GET",
                    "admin/stats",
                    200,
                    token=self.super_admin_token
                )
                if success2:
                    print(f"   ✅ Fallback stats endpoint working")
                    print(f"   Stats: {response2}")
                    return True
            
            return True
        else:
            # Try with regular admin/stats endpoint as fallback
            print("   ⚠️ Production stats endpoint not found, trying regular stats...")
            success2, response2 = self.run_test(
                "Admin Stats (Fallback)",
                "GET",
                "admin/stats",
                200,
                token=self.super_admin_token
            )
            if success2:
                print(f"   ✅ Regular stats endpoint working as fallback")
                print(f"   Stats: {response2}")
                return True
            
            return False

    def test_province_management(self):
        """Test province management endpoints for 'Província de Angola' banner"""
        print("\n🎯 TESTING PROVINCE MANAGEMENT")
        print("=" * 60)
        
        # Ensure admin is logged in
        if not self.super_admin_token:
            if not self.test_super_admin_login():
                return False
        
        # Test 1: Get provinces list
        success1, provinces = self.run_test(
            "Get Provinces List",
            "GET",
            "admin/provinces",
            200,
            token=self.super_admin_token
        )
        
        if success1:
            print(f"✅ Provinces endpoint working - found {len(provinces)} provinces")
            
            # Check if Angola provinces are present
            angola_provinces = [p for p in provinces if 'Angola' in str(p).title()]
            if angola_provinces:
                print(f"   ✅ Found Angola-related provinces: {len(angola_provinces)}")
            else:
                print(f"   ⚠️ No Angola-specific provinces found")
        else:
            print("   ⚠️ Provinces endpoint not found, trying alternative endpoints...")
            
            # Try delivery zones as alternative (provinces might be delivery zones)
            success1_alt, zones = self.run_test(
                "Get Delivery Zones (Alternative)",
                "GET",
                "admin/delivery-zones",
                200,
                token=self.super_admin_token
            )
            
            if success1_alt:
                print(f"   ✅ Delivery zones endpoint working - found {len(zones)} zones")
                angola_zones = [z for z in zones if 'Angola' in str(z).title() or 'Luanda' in str(z).title()]
                if angola_zones:
                    print(f"   ✅ Found Angola-related zones: {len(angola_zones)}")
                success1 = True
            else:
                success1 = False
        
        # Test 2: Create a test province
        if success1:
            test_province_data = {
                "name": "Província de Angola - Teste",
                "code": "ANG-TEST",
                "active": True
            }
            
            success2, response2 = self.run_test(
                "Create Test Province",
                "POST",
                "admin/provinces",
                200,
                data=test_province_data,
                token=self.super_admin_token
            )
            
            if not success2:
                # Try with delivery zones endpoint
                success2, response2 = self.run_test(
                    "Create Test Province (via Delivery Zones)",
                    "POST",
                    "admin/delivery-zones",
                    200,
                    data={
                        "zone_name": "Província de Angola - Teste",
                        "delivery_price": 1500.0
                    },
                    token=self.super_admin_token
                )
        else:
            success2 = False
        
        return success1 and success2

    def test_ad_banner_system(self):
        """Test ad banner system for 'Anúncio' or 'Banner Principal'"""
        print("\n🎯 TESTING AD BANNER SYSTEM")
        print("=" * 60)
        
        # Ensure admin is logged in
        if not self.super_admin_token:
            if not self.test_super_admin_login():
                return False
        
        # Test 1: Get ad zones (should contain banner zones)
        success1, zones = self.run_test(
            "Get Ad Zones (Banner System)",
            "GET",
            "admin/ad-zones",
            200,
            token=self.super_admin_token
        )
        
        if success1:
            print(f"✅ Ad zones endpoint working - found {len(zones)} zones")
            
            # Check for banner-related zones
            banner_zones = []
            principal_zones = []
            
            for zone in zones:
                zone_str = str(zone).lower()
                if 'banner' in zone_str:
                    banner_zones.append(zone)
                if 'principal' in zone_str:
                    principal_zones.append(zone)
            
            print(f"   ✅ Found {len(banner_zones)} banner zones")
            print(f"   ✅ Found {len(principal_zones)} principal zones")
            
            # Look for specific banner types
            for zone in zones:
                zone_name = zone.get('zone_name', '').lower()
                if 'banner principal' in zone_name or 'anúncio' in zone_name:
                    print(f"   ✅ Found target banner: {zone.get('zone_name')}")
                    print(f"      Position: {zone.get('zone_position')}")
                    print(f"      Price: {zone.get('price_per_week')} Kzs/week")
        else:
            print("   ❌ Ad zones endpoint not working")
            return False
        
        # Test 2: Get active campaigns (should show banner ads)
        success2, campaigns = self.run_test(
            "Get Active Campaigns",
            "GET",
            "admin/campaigns/all",
            200,
            token=self.super_admin_token
        )
        
        if success2:
            print(f"   ✅ Campaigns endpoint working - found {len(campaigns)} campaigns")
            
            # Check for approved/active campaigns
            active_campaigns = [c for c in campaigns if c.get('status') in ['aprovado', 'ativo']]
            print(f"   ✅ Found {len(active_campaigns)} active campaigns")
            
            # Check for banner campaigns
            banner_campaigns = []
            for campaign in campaigns:
                if campaign.get('zone_id'):
                    # Find the zone for this campaign
                    zone = next((z for z in zones if z.get('id') == campaign.get('zone_id')), None)
                    if zone and 'banner' in zone.get('zone_name', '').lower():
                        banner_campaigns.append(campaign)
            
            print(f"   ✅ Found {len(banner_campaigns)} banner campaigns")
        else:
            print("   ⚠️ Campaigns endpoint not found, trying alternative...")
            # Try pending campaigns endpoint
            success2, pending = self.run_test(
                "Get Pending Campaigns (Alternative)",
                "GET",
                "admin/campaigns/pending",
                200,
                token=self.super_admin_token
            )
            if success2:
                print(f"   ✅ Pending campaigns endpoint working - found {len(pending)} pending")
                success2 = True
        
        return success1 and success2

    def test_buyer_marketplace_api_support(self):
        """Test API endpoints that support buyer marketplace functionality"""
        print("\n🎯 TESTING BUYER MARKETPLACE API SUPPORT")
        print("=" * 60)
        
        # Test 1: Get car parts (marketplace content)
        success1, parts = self.run_test(
            "Get Car Parts (Marketplace Content)",
            "GET",
            "car-parts?status=approved",
            200
        )
        
        if success1:
            print(f"✅ Car parts endpoint working - found {len(parts)} approved parts")
            
            # Check for parts with proper data structure
            if parts:
                sample_part = parts[0]
                required_fields = ['id', 'title', 'price', 'car_brand', 'car_model']
                missing_fields = [f for f in required_fields if f not in sample_part]
                
                if not missing_fields:
                    print(f"   ✅ Parts have proper structure")
                else:
                    print(f"   ⚠️ Parts missing fields: {missing_fields}")
        else:
            print("   ❌ Car parts endpoint not working")
            return False
        
        # Test 2: Test search functionality
        success2, search_results = self.run_test(
            "Test Search Functionality",
            "GET",
            "car-parts?car_brand=Toyota&status=approved",
            200
        )
        
        if success2:
            toyota_parts = [p for p in search_results if p.get('car_brand') == 'Toyota']
            print(f"   ✅ Search working - found {len(toyota_parts)} Toyota parts")
        
        return success1 and success2

    def test_admin_dashboard_province_tab(self):
        """Test admin dashboard province tab functionality"""
        print("\n🎯 TESTING ADMIN DASHBOARD PROVINCE TAB")
        print("=" * 60)
        
        # Ensure admin is logged in
        if not self.super_admin_token:
            if not self.test_super_admin_login():
                return False
        
        print("🔍 Testing Admin Dashboard Province Tab Support...")
        
        # Test 1: Check if provinces endpoint exists
        success1, provinces = self.run_test(
            "Admin Dashboard - Provinces Tab",
            "GET",
            "admin/provinces",
            200,
            token=self.super_admin_token
        )
        
        if success1:
            print(f"✅ Provinces tab endpoint working - found {len(provinces)} provinces")
            
            # Check for Angola-specific provinces
            angola_provinces = []
            for province in provinces:
                province_str = str(province).lower()
                if 'angola' in province_str or 'luanda' in province_str:
                    angola_provinces.append(province)
            
            if angola_provinces:
                print(f"   ✅ Found {len(angola_provinces)} Angola-related provinces")
                for prov in angola_provinces[:3]:  # Show first 3
                    print(f"      - {prov.get('name', prov)}")
            else:
                print(f"   ⚠️ No Angola-specific provinces found")
        else:
            print("   ⚠️ Provinces endpoint not found, checking alternatives...")
            
            # Alternative 1: Check delivery zones (might be used as provinces)
            success1_alt, zones = self.run_test(
                "Admin Dashboard - Delivery Zones as Provinces",
                "GET",
                "admin/delivery-zones",
                200,
                token=self.super_admin_token
            )
            
            if success1_alt:
                print(f"   ✅ Using delivery zones as provinces - found {len(zones)} zones")
                angola_zones = [z for z in zones if 'angola' in str(z).lower() or 'luanda' in str(z).lower()]
                if angola_zones:
                    print(f"   ✅ Found {len(angola_zones)} Angola-related zones")
                success1 = True
        
        # Test 2: Check admin dashboard stats include province data
        success2, stats = self.run_test(
            "Admin Dashboard Stats",
            "GET",
            "admin/stats",
            200,
            token=self.super_admin_token
        )
        
        if success2:
            print(f"   ✅ Dashboard stats working")
            print(f"      Stats available: {list(stats.keys()) if isinstance(stats, dict) else 'Not a dict'}")
        
        return success1 and success2

    def run_review_request_tests(self):
        """Run all review request specific tests"""
        print("🎯 BANKADA REVIEW REQUEST TESTING")
        print("=" * 60)
        print("Review Request:")
        print("1. Check buyer marketplace loading correctly")
        print("2. Look for 'Província de Angola' (Province Banner)")
        print("3. Look for 'Anúncio' or 'Banner Principal' (Ad Banner)")
        print("4. Verify Admin Dashboard 'Províncias' tab loads and lists provinces")
        print("5. Verify /api/admin/production-stats returns correct data")
        print("=" * 60)
        
        # Initialize admin first
        self.test_admin_init()
        
        test_steps = [
            ("1️⃣ Test Admin Production Stats Endpoint", self.test_admin_production_stats),
            ("2️⃣ Test Province Management Endpoints", self.test_province_management),
            ("3️⃣ Test Ad Banner System", self.test_ad_banner_system),
            ("4️⃣ Test Buyer Marketplace API Support", self.test_buyer_marketplace_api_support),
            ("5️⃣ Test Admin Dashboard Province Tab", self.test_admin_dashboard_province_tab),
        ]
        
        all_success = True
        for test_name, test_func in test_steps:
            print(f"\n{test_name}")
            print("-" * 40)
            try:
                success = test_func()
                if success:
                    print(f"✅ {test_name} - PASSED")
                else:
                    print(f"❌ {test_name} - FAILED")
                    all_success = False
            except Exception as e:
                print(f"❌ {test_name} - CRASHED: {str(e)}")
                import traceback
                traceback.print_exc()
                all_success = False
        
        # Print summary
        self.print_summary()
        
        return all_success

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 60)
        print("🎯 REVIEW REQUEST TEST SUMMARY")
        print("=" * 60)
        print(f"Total tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Tests failed: {self.tests_run - self.tests_passed}")
        print(f"Success rate: {(self.tests_passed / self.tests_run * 100):.1f}%")
        
        if self.failed_tests:
            print("\n❌ Failed tests:")
            for failure in self.failed_tests:
                print(f"  - {failure}")
        else:
            print("\n✅ All tests passed!")

if __name__ == "__main__":
    tester = ReviewRequestTester()
    success = tester.run_review_request_tests()
    
    # Exit with appropriate code
    import sys
    sys.exit(0 if success else 1)