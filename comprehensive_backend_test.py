import requests
import sys
import json
from datetime import datetime

class ComprehensiveBackendTester:
    def __init__(self, base_url="https://autozone-2.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.admin_token = None
        self.advertiser_token = None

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

    def test_visual_selection_flow_backend(self):
        """Test Visual Car Selection Flow Backend Support"""
        print("\n🚗 TESTING VISUAL CAR SELECTION FLOW BACKEND SUPPORT")
        print("=" * 60)
        
        # Test 1: Get all approved car parts
        success1, all_parts = self.run_test(
            "Get All Approved Car Parts",
            "GET",
            "car-parts?status=approved",
            200
        )
        
        if not success1:
            return False
        
        print(f"Found {len(all_parts)} approved car parts")
        
        # Analyze data for visual selection flow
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
        
        print(f"Available brands: {sorted(list(brands))}")
        print(f"Available models: {len(models)} models")
        print(f"Available categories: {sorted(list(categories))}")
        
        # Test 2: Brand filtering (Step 1 of visual selection)
        brand_test_success = True
        for brand in ['Toyota', 'Honda', 'BMW']:
            success, parts = self.run_test(
                f"Filter by {brand} Brand",
                "GET",
                f"car-parts?status=approved&car_brand={brand}",
                200
            )
            if not success:
                brand_test_success = False
            else:
                brand_parts = [p for p in parts if p.get('car_brand') == brand]
                print(f"  {brand}: {len(brand_parts)} parts")
        
        # Test 3: Category filtering (Step 3 of visual selection)
        category_test_success = True
        for category in ['Engine', 'Brakes', 'Tires']:
            success, parts = self.run_test(
                f"Filter by {category} Category",
                "GET",
                f"car-parts?status=approved&category={category}",
                200
            )
            if not success:
                category_test_success = False
            else:
                category_parts = [p for p in parts if p.get('category') == category]
                print(f"  {category}: {len(category_parts)} parts")
        
        # Test 4: Combined filtering
        success4, combined_parts = self.run_test(
            "Combined Filtering (Toyota + Engine)",
            "GET",
            "car-parts?status=approved&car_brand=Toyota&category=Engine",
            200
        )
        
        # Assessment
        has_sufficient_data = (
            len(brands) >= 3 and
            len(categories) >= 3 and
            len(all_parts) >= 5
        )
        
        print(f"\n🎯 VISUAL SELECTION FLOW ASSESSMENT:")
        print(f"- Backend API endpoints: {'✅ Working' if success1 and brand_test_success and category_test_success else '❌ Issues'}")
        print(f"- Data availability: {'✅ Sufficient' if has_sufficient_data else '❌ Needs more data'}")
        print(f"- Filtering functionality: {'✅ Working' if success4 else '❌ Issues'}")
        
        return success1 and brand_test_success and category_test_success and success4

    def test_advertiser_analytics_and_renewal(self):
        """Test Advertiser Analytics and Campaign Renewal"""
        print("\n📊 TESTING ADVERTISER ANALYTICS & CAMPAIGN RENEWAL")
        print("=" * 60)
        
        # Step 1: Admin login
        success_admin, admin_response = self.run_test(
            "Admin Login",
            "POST",
            "admin/auth/login",
            200,
            data={"email": "admin@bankada7.ao", "password": "Angola2025!!!"}
        )
        
        if not success_admin:
            return False
        
        self.admin_token = admin_response.get('token')
        
        # Step 2: Register test advertiser
        import uuid
        test_email = f"test.analytics.{str(uuid.uuid4())[:8]}@example.com"
        
        success_reg, reg_response = self.run_test(
            "Register Test Advertiser",
            "POST",
            "advertiser/register",
            200,
            data={
                "email": test_email,
                "company_name": "Test Analytics Company",
                "nif": "123456789",
                "phone": "+244 912 345 678",
                "password": "testpass123"
            }
        )
        
        if not success_reg:
            return False
        
        self.advertiser_token = reg_response.get('token')
        
        # Step 3: Get ad zones
        success_zones, zones = self.run_test(
            "Get Ad Zones",
            "GET",
            "admin/ad-zones",
            200,
            token=self.admin_token
        )
        
        if not success_zones or not zones:
            return False
        
        test_zone_id = zones[0]['id']
        
        # Step 4: Create and approve campaign
        success_campaign, campaign_response = self.run_test(
            "Create Test Campaign",
            "POST",
            "advertiser/campaigns/create",
            200,
            data={
                "zone_id": test_zone_id,
                "duration_days": 7,
                "ad_url": "https://example.com"
            },
            token=self.advertiser_token
        )
        
        if not success_campaign:
            return False
        
        campaign_id = campaign_response.get('campaign_id')
        
        # Confirm payment
        success_payment, _ = self.run_test(
            "Confirm Campaign Payment",
            "POST",
            f"advertiser/campaigns/{campaign_id}/confirm-payment",
            200,
            token=self.advertiser_token
        )
        
        # Approve campaign
        success_approve, _ = self.run_test(
            "Approve Test Campaign",
            "POST",
            "admin/campaigns/approve",
            200,
            data={
                "campaign_id": campaign_id,
                "status": "aprovado"
            },
            token=self.admin_token
        )
        
        if not (success_payment and success_approve):
            return False
        
        # Step 5: Test analytics endpoint
        success_analytics, analytics = self.run_test(
            "Get Campaign Analytics",
            "GET",
            f"advertiser/campaigns/{campaign_id}/analytics",
            200,
            token=self.advertiser_token
        )
        
        if success_analytics:
            required_fields = ['impressions', 'clicks', 'ctr']
            analytics_complete = all(field in analytics for field in required_fields)
            print(f"Analytics fields complete: {'✅ Yes' if analytics_complete else '❌ No'}")
        
        # Step 6: Test campaign renewal
        success_renewal, renewal = self.run_test(
            "Campaign Renewal",
            "POST",
            f"advertiser/campaigns/{campaign_id}/renew?duration_days=14",
            200,
            token=self.advertiser_token
        )
        
        if success_renewal:
            renewal_fields = ['campaign_id', 'payment_reference', 'amount']
            renewal_complete = all(field in renewal for field in renewal_fields)
            print(f"Renewal response complete: {'✅ Yes' if renewal_complete else '❌ No'}")
        
        return success_analytics and success_renewal

    def run_comprehensive_tests(self):
        """Run all comprehensive backend tests"""
        print("🧪 BANKADA COMPREHENSIVE BACKEND TESTING")
        print("=" * 60)
        print("Testing backend support for Visual Car Selection Flow and Advertiser Analytics")
        print("=" * 60)
        
        # Test 1: Visual Selection Flow Backend
        test1_success = self.test_visual_selection_flow_backend()
        
        # Test 2: Advertiser Analytics and Renewal
        test2_success = self.test_advertiser_analytics_and_renewal()
        
        # Summary
        print(f"\n📊 COMPREHENSIVE TEST RESULTS:")
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.failed_tests:
            print(f"\n❌ Failed tests:")
            for test in self.failed_tests:
                print(f"  - {test}")
        
        print(f"\n🎯 BACKEND FEATURES STATUS:")
        print(f"1. Visual Car Selection Flow Backend: {'✅ READY' if test1_success else '❌ NEEDS WORK'}")
        print(f"2. Advertiser Analytics & Renewal: {'✅ WORKING' if test2_success else '❌ NEEDS WORK'}")
        
        overall_success = test1_success and test2_success
        
        print(f"\n🏆 OVERALL BACKEND STATUS: {'✅ ALL SYSTEMS READY' if overall_success else '❌ SOME ISSUES FOUND'}")
        
        return overall_success

if __name__ == "__main__":
    tester = ComprehensiveBackendTester()
    success = tester.run_comprehensive_tests()
    
    if success:
        print("\n🎉 All comprehensive backend tests passed!")
        sys.exit(0)
    else:
        print("\n❌ Some comprehensive backend tests failed!")
        sys.exit(1)