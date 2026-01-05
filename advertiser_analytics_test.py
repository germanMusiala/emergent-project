import requests
import sys
import json
from datetime import datetime

class AdvertiserAnalyticsTest:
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

    def test_advertiser_analytics_complete_flow(self):
        """Test complete advertiser analytics and campaign renewal flow"""
        print("\n📊 TESTING ADVERTISER ANALYTICS & CAMPAIGN RENEWAL - COMPLETE FLOW")
        print("=" * 70)
        
        # Step 1: Admin login to get campaigns and approve one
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
        
        # Step 2: Register a test advertiser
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
        print(f"Advertiser token: {self.advertiser_token[:20]}...")
        
        # Step 3: Get ad zones
        success_zones, zones = self.run_test(
            "Get Ad Zones",
            "GET",
            "admin/ad-zones",
            200,
            token=self.admin_token
        )
        
        if not success_zones or not zones:
            print("❌ No ad zones available")
            return False
        
        test_zone_id = zones[0]['id']
        print(f"Using zone: {test_zone_id}")
        
        # Step 4: Create campaign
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
        print(f"Campaign created: {campaign_id}")
        
        # Step 5: Confirm payment
        success_payment, _ = self.run_test(
            "Confirm Campaign Payment",
            "POST",
            f"advertiser/campaigns/{campaign_id}/confirm-payment",
            200,
            token=self.advertiser_token
        )
        
        if not success_payment:
            return False
        
        # Step 6: Approve campaign (admin action)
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
        
        if not success_approve:
            return False
        
        print(f"✅ Campaign approved: {campaign_id}")
        
        # Step 7: Test analytics endpoint (with advertiser token)
        success_analytics, analytics = self.run_test(
            "Get Campaign Analytics",
            "GET",
            f"advertiser/campaigns/{campaign_id}/analytics",
            200,
            token=self.advertiser_token
        )
        
        if success_analytics:
            print(f"📊 Analytics data: {analytics}")
            required_fields = ['impressions', 'clicks', 'ctr']
            for field in required_fields:
                if field in analytics:
                    print(f"  ✅ {field}: {analytics[field]}")
                else:
                    print(f"  ❌ Missing field: {field}")
        
        # Step 8: Test campaign renewal endpoint
        success_renewal, renewal = self.run_test(
            "Campaign Renewal",
            "POST",
            f"advertiser/campaigns/{campaign_id}/renew",
            200,
            data={"duration_days": 14},
            token=self.advertiser_token
        )
        
        if success_renewal:
            print(f"🔄 Renewal response: {renewal}")
        
        # Step 9: Test getting advertiser campaigns to verify renewal
        success_campaigns, campaigns = self.run_test(
            "Get Advertiser Campaigns",
            "GET",
            "advertiser/campaigns",
            200,
            token=self.advertiser_token
        )
        
        if success_campaigns:
            print(f"📋 Advertiser has {len(campaigns)} campaigns")
            for campaign in campaigns:
                if campaign['id'] == campaign_id:
                    print(f"  Original campaign status: {campaign.get('status')}")
                elif 'renewal' in campaign.get('id', '').lower():
                    print(f"  Renewal campaign found: {campaign.get('id')}")
        
        return success_analytics and success_renewal

    def run_all_tests(self):
        """Run all advertiser analytics tests"""
        print("📊 BANKADA ADVERTISER ANALYTICS BACKEND TESTING")
        print("=" * 60)
        
        # Test the complete flow
        test_success = self.test_advertiser_analytics_complete_flow()
        
        # Summary
        print(f"\n📊 FINAL TEST RESULTS:")
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.failed_tests:
            print(f"\n❌ Failed tests:")
            for test in self.failed_tests:
                print(f"  - {test}")
        
        print(f"\n🎯 ADVERTISER ANALYTICS READINESS:")
        if test_success:
            print("✅ Advertiser Analytics & Campaign Renewal endpoints working correctly")
        else:
            print("❌ Advertiser Analytics & Campaign Renewal need fixes")
        
        return test_success

if __name__ == "__main__":
    tester = AdvertiserAnalyticsTest()
    success = tester.run_all_tests()
    
    if success:
        print("\n🎉 All advertiser analytics tests passed!")
        sys.exit(0)
    else:
        print("\n❌ Some advertiser analytics tests failed!")
        sys.exit(1)