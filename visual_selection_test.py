import requests
import sys
import json
from datetime import datetime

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

    def test_visual_selection_backend_support(self):
        """Test backend support for Visual Car Selection Flow"""
        print("\n🚗 TESTING VISUAL CAR SELECTION FLOW BACKEND SUPPORT")
        print("=" * 60)
        
        # Test 1: Get all approved car parts to see available brands
        success1, all_parts = self.run_test(
            "Get All Approved Car Parts",
            "GET",
            "car-parts?status=approved",
            200
        )
        
        if success1:
            print(f"Found {len(all_parts)} approved car parts")
            
            # Analyze available brands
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
        
        # Test 2: Test brand filtering for visual selection
        test_brands = ['Toyota', 'Honda', 'BMW', 'Mazda']
        brand_results = {}
        
        for brand in test_brands:
            success, parts = self.run_test(
                f"Filter by {brand} Brand",
                "GET",
                f"car-parts?status=approved&car_brand={brand}",
                200
            )
            if success:
                brand_parts = [p for p in parts if p.get('car_brand') == brand]
                brand_results[brand] = len(brand_parts)
                print(f"  {brand}: {len(brand_parts)} parts")
        
        # Test 3: Test category filtering for step 3
        test_categories = ['Engine', 'Brakes', 'Tires', 'Cooling', 'Other']
        category_results = {}
        
        for category in test_categories:
            success, parts = self.run_test(
                f"Filter by {category} Category",
                "GET",
                f"car-parts?status=approved&category={category}",
                200
            )
            if success:
                category_parts = [p for p in parts if p.get('category') == category]
                category_results[category] = len(category_parts)
                print(f"  {category}: {len(category_parts)} parts")
        
        # Test 4: Test combined filtering (brand + model + category)
        success4, combined_parts = self.run_test(
            "Combined Filtering (Toyota + Engine)",
            "GET",
            "car-parts?status=approved&car_brand=Toyota&category=Engine",
            200
        )
        
        if success4:
            print(f"Combined filter (Toyota + Engine): {len(combined_parts)} parts")
        
        # Test 5: Test model filtering for step 2
        if 'Toyota' in brand_results and brand_results['Toyota'] > 0:
            success5, toyota_parts = self.run_test(
                "Get Toyota Models",
                "GET",
                "car-parts?status=approved&car_brand=Toyota",
                200
            )
            
            if success5:
                toyota_models = set()
                for part in toyota_parts:
                    if part.get('car_model'):
                        toyota_models.add(part['car_model'])
                print(f"Toyota models available: {sorted(list(toyota_models))}")
        
        # Summary
        print(f"\n📊 VISUAL SELECTION FLOW BACKEND ASSESSMENT:")
        print(f"- Total approved parts: {len(all_parts) if success1 else 0}")
        print(f"- Available brands: {len(brands) if success1 else 0}")
        print(f"- Available categories: {len(categories) if success1 else 0}")
        print(f"- Brand filtering: {'✅ Working' if any(brand_results.values()) else '❌ No data'}")
        print(f"- Category filtering: {'✅ Working' if any(category_results.values()) else '❌ No data'}")
        print(f"- Combined filtering: {'✅ Working' if success4 else '❌ Failed'}")
        
        # Check if we have enough data for visual selection flow
        has_sufficient_data = (
            len(brands) >= 3 and  # At least 3 brands
            len(categories) >= 3 and  # At least 3 categories
            any(brand_results.values())  # At least one brand has parts
        )
        
        print(f"\n🎯 VISUAL SELECTION FLOW READINESS:")
        if has_sufficient_data:
            print("✅ Backend has sufficient data for visual selection flow")
        else:
            print("❌ Backend needs more sample data for visual selection flow")
            print("💡 Recommendations:")
            print("  - Add more car parts for different brands")
            print("  - Ensure each brand has multiple models")
            print("  - Add parts in different categories")
        
        return success1 and success4

    def test_advertiser_analytics_backend(self):
        """Test Advertiser Analytics and Campaign Renewal backend endpoints"""
        print("\n📊 TESTING ADVERTISER ANALYTICS & CAMPAIGN RENEWAL BACKEND")
        print("=" * 60)
        
        # First, we need to login as admin to get campaigns
        success_admin, admin_response = self.run_test(
            "Admin Login",
            "POST",
            "admin/auth/login",
            200,
            data={"email": "admin@bankada7.ao", "password": "Angola2025!!!"}
        )
        
        if not success_admin:
            print("❌ Cannot test analytics without admin access")
            return False
        
        admin_token = admin_response.get('token')
        
        # Get all campaigns to find one for testing
        success_campaigns, campaigns = self.run_test(
            "Get All Campaigns",
            "GET",
            "admin/campaigns/all",
            200,
            token=admin_token
        )
        
        if not success_campaigns:
            print("❌ Cannot get campaigns for analytics testing")
            return False
        
        print(f"Found {len(campaigns)} campaigns")
        
        # Find an approved campaign for analytics testing
        approved_campaign = None
        for campaign in campaigns:
            if campaign.get('status') == 'aprovado':
                approved_campaign = campaign
                break
        
        if not approved_campaign:
            print("⚠️ No approved campaigns found for analytics testing")
            # Create a test campaign for analytics
            return self.create_test_campaign_for_analytics(admin_token)
        
        campaign_id = approved_campaign['id']
        print(f"Testing analytics for campaign: {campaign_id}")
        
        # Test 1: Get campaign analytics
        success1, analytics = self.run_test(
            "Get Campaign Analytics",
            "GET",
            f"advertiser/campaigns/{campaign_id}/analytics",
            200,
            token=admin_token  # Using admin token for testing
        )
        
        if success1:
            print(f"Analytics data: {analytics}")
            required_fields = ['impressions', 'clicks', 'ctr']
            for field in required_fields:
                if field in analytics:
                    print(f"  ✅ {field}: {analytics[field]}")
                else:
                    print(f"  ❌ Missing field: {field}")
        
        # Test 2: Campaign renewal endpoint
        success2, renewal = self.run_test(
            "Campaign Renewal",
            "POST",
            f"advertiser/campaigns/{campaign_id}/renew",
            200,
            data={"duration_days": 14},
            token=admin_token  # Using admin token for testing
        )
        
        if success2:
            print(f"Renewal response: {renewal}")
        
        return success1 and success2

    def create_test_campaign_for_analytics(self, admin_token):
        """Create a test campaign for analytics testing"""
        print("Creating test campaign for analytics...")
        
        # First get ad zones
        success_zones, zones = self.run_test(
            "Get Ad Zones",
            "GET",
            "admin/ad-zones",
            200,
            token=admin_token
        )
        
        if not success_zones or not zones:
            print("❌ No ad zones available for test campaign")
            return False
        
        test_zone_id = zones[0]['id']
        
        # Register test advertiser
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
            print("❌ Failed to register test advertiser")
            return False
        
        advertiser_token = reg_response.get('token')
        
        # Create campaign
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
            token=advertiser_token
        )
        
        if not success_campaign:
            print("❌ Failed to create test campaign")
            return False
        
        campaign_id = campaign_response.get('campaign_id')
        
        # Confirm payment
        success_payment, _ = self.run_test(
            "Confirm Campaign Payment",
            "POST",
            f"advertiser/campaigns/{campaign_id}/confirm-payment",
            200,
            token=advertiser_token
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
            token=admin_token
        )
        
        if success_approve:
            print(f"✅ Test campaign created and approved: {campaign_id}")
            
            # Now test analytics
            success_analytics, analytics = self.run_test(
                "Get Test Campaign Analytics",
                "GET",
                f"advertiser/campaigns/{campaign_id}/analytics",
                200,
                token=advertiser_token
            )
            
            return success_analytics
        
        return False

    def run_all_tests(self):
        """Run all visual selection flow tests"""
        print("🚗 BANKADA VISUAL SELECTION FLOW BACKEND TESTING")
        print("=" * 60)
        
        # Test 1: Visual Selection Flow Backend Support
        test1_success = self.test_visual_selection_backend_support()
        
        # Test 2: Advertiser Analytics Backend (from needs_retesting task)
        test2_success = self.test_advertiser_analytics_backend()
        
        # Summary
        print(f"\n📊 FINAL TEST RESULTS:")
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.failed_tests:
            print(f"\n❌ Failed tests:")
            for test in self.failed_tests:
                print(f"  - {test}")
        
        print(f"\n🎯 BACKEND READINESS ASSESSMENT:")
        print(f"- Visual Selection Flow: {'✅ Ready' if test1_success else '❌ Needs work'}")
        print(f"- Advertiser Analytics: {'✅ Working' if test2_success else '❌ Needs work'}")
        
        return test1_success and test2_success

if __name__ == "__main__":
    tester = VisualSelectionFlowTester()
    success = tester.run_all_tests()
    
    if success:
        print("\n🎉 All backend tests passed!")
        sys.exit(0)
    else:
        print("\n❌ Some backend tests failed!")
        sys.exit(1)