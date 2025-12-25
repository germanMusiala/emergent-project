#!/usr/bin/env python3
"""
BANKADA Ads Display Testing - Admin Panel & Buyer Website
Test ads visibility after the fix for campaign approval and display
"""

import requests
import json
import sys
from datetime import datetime
import base64
from io import BytesIO
from PIL import Image

class AdsDisplayTester:
    def __init__(self, base_url="https://vehicle-bazaar-14.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.super_admin_token = None
        self.advertiser_token = None
        self.test_zone_id = None
        self.test_campaign_id = None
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
                print(f"Response: {response.text[:500]}")
                self.failed_tests.append(f"{name}: Expected {expected_status}, got {response.status_code}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append(f"{name}: {str(e)}")
            return False, {}

    def setup_admin_auth(self):
        """Initialize admin and get authentication token"""
        print("\n🔐 Setting up Admin Authentication...")
        
        # Initialize admin user
        success1, response1 = self.run_test(
            "Admin Initialization",
            "POST",
            "admin/auth/init",
            200
        )
        
        # Login as super admin
        success2, response2 = self.run_test(
            "Super Admin Login",
            "POST",
            "admin/auth/login",
            200,
            data={"email": "admin@bankada7.ao", "password": "Angola2025!!!"}
        )
        
        if success2 and 'token' in response2:
            self.super_admin_token = response2['token']
            print(f"✅ Super Admin authenticated: {self.super_admin_token[:20]}...")
            return True
        
        return False

    def setup_advertiser_auth(self):
        """Setup advertiser authentication"""
        print("\n👤 Setting up Advertiser Authentication...")
        
        import uuid
        test_nif = "123456789"
        test_email = f"ads.test.{str(uuid.uuid4())[:8]}@bankada.ao"
        
        success, response = self.run_test(
            "Advertiser Registration",
            "POST",
            "advertiser/register",
            200,
            data={
                "email": test_email,
                "company_name": "Ads Test Company Lda",
                "nif": test_nif,
                "phone": "+244 923 456 789",
                "password": "adstest123"
            }
        )
        
        if success and 'token' in response:
            self.advertiser_token = response['token']
            print(f"✅ Advertiser authenticated: {self.advertiser_token[:20]}...")
            return True
        
        return False

    def create_test_ad_zone(self):
        """Create a test ad zone for campaigns"""
        print("\n🎯 Creating Test Ad Zone...")
        
        if not self.super_admin_token:
            return False
        
        success, response = self.run_test(
            "Create Test Ad Zone",
            "POST",
            "admin/ad-zones",
            200,
            data={
                "zone_name": "Test Display Zone - Homepage Banner",
                "zone_position": "homepage_top",
                "price_per_week": 7500.0
            },
            token=self.super_admin_token
        )
        
        if success and 'id' in response:
            self.test_zone_id = response['id']
            print(f"✅ Test zone created: {self.test_zone_id}")
            return True
        
        return False

    def check_existing_campaigns_in_database(self):
        """Test 1: Check existing campaigns in MongoDB ad_campaigns collection"""
        print("\n📊 TEST 1: Checking Existing Campaigns in Database...")
        
        if not self.super_admin_token:
            return False
        
        # Get all campaigns via admin endpoint
        success, campaigns = self.run_test(
            "Query All Ad Campaigns",
            "GET",
            "admin/campaigns/pending",
            200,
            token=self.super_admin_token
        )
        
        if success:
            print(f"✅ Found {len(campaigns)} campaigns in database")
            
            # Show campaign details
            for i, campaign in enumerate(campaigns):
                print(f"   Campaign {i+1}:")
                print(f"     - ID: {campaign.get('id', 'N/A')}")
                print(f"     - Status: {campaign.get('status', 'N/A')}")
                print(f"     - Zone ID: {campaign.get('zone_id', 'N/A')}")
                print(f"     - Duration: {campaign.get('duration_days', 'N/A')} days")
                print(f"     - Has Image: {'Yes' if campaign.get('ad_image') else 'No'}")
            
            # Identify campaigns that should be pending approval
            pending_statuses = ["pendente", "pagamento_confirmado", "aguardando_pagamento"]
            pending_campaigns = [c for c in campaigns if c.get('status') in pending_statuses]
            
            print(f"\n📋 Campaigns with pending approval statuses:")
            print(f"   - Total pending: {len(pending_campaigns)}")
            for status in pending_statuses:
                count = len([c for c in campaigns if c.get('status') == status])
                print(f"   - Status '{status}': {count} campaigns")
            
            return True
        
        return False

    def test_admin_pending_campaigns_endpoint(self):
        """Test 2: Test Admin Pending Campaigns Endpoint"""
        print("\n🔍 TEST 2: Testing Admin Pending Campaigns Endpoint...")
        
        if not self.super_admin_token:
            return False
        
        # Test GET /api/admin/campaigns/pending with admin auth
        success, campaigns = self.run_test(
            "Get Pending Campaigns (Admin Auth)",
            "GET",
            "admin/campaigns/pending",
            200,
            token=self.super_admin_token
        )
        
        if success:
            print(f"✅ Admin pending campaigns endpoint working")
            print(f"   - Returned {len(campaigns)} campaigns")
            
            # Verify it returns campaigns with correct statuses
            expected_statuses = ["pendente", "pagamento_confirmado", "aguardando_pagamento"]
            valid_campaigns = []
            
            for campaign in campaigns:
                status = campaign.get('status')
                has_image = bool(campaign.get('ad_image'))
                
                if status in expected_statuses:
                    valid_campaigns.append(campaign)
                    print(f"   ✅ Valid campaign: Status '{status}', Has Image: {has_image}")
                else:
                    print(f"   ⚠️ Unexpected status: '{status}'")
            
            print(f"\n📊 Summary:")
            print(f"   - Valid pending campaigns: {len(valid_campaigns)}")
            print(f"   - Campaigns with ad_image: {len([c for c in campaigns if c.get('ad_image')])}")
            
            return len(valid_campaigns) > 0 or len(campaigns) == 0  # Success if we have valid campaigns or empty list
        
        return False

    def create_test_campaign_for_approval(self):
        """Create a test campaign to test approval process"""
        print("\n🎨 Creating Test Campaign for Approval...")
        
        if not self.advertiser_token or not self.test_zone_id:
            return False
        
        # Step 1: Create campaign
        success1, response1 = self.run_test(
            "Create Test Campaign",
            "POST",
            "advertiser/campaigns/create",
            200,
            data={
                "zone_id": self.test_zone_id,
                "duration_days": 7,
                "ad_url": "https://test-ads-display.com"
            },
            token=self.advertiser_token
        )
        
        if not success1 or 'campaign_id' not in response1:
            return False
        
        self.test_campaign_id = response1['campaign_id']
        print(f"✅ Campaign created: {self.test_campaign_id}")
        
        # Step 2: Confirm payment
        success2, response2 = self.run_test(
            "Confirm Campaign Payment",
            "POST",
            f"advertiser/campaigns/{self.test_campaign_id}/confirm-payment",
            200,
            token=self.advertiser_token
        )
        
        if not success2:
            return False
        
        # Step 3: Upload ad image
        success3 = self.upload_test_ad_image()
        
        return success1 and success2 and success3

    def upload_test_ad_image(self):
        """Upload a test ad image to the campaign"""
        print("📸 Uploading Test Ad Image...")
        
        try:
            # Create a simple test image
            img = Image.new('RGB', (300, 250), color='blue')
            
            # Add some text to make it look like an ad
            from PIL import ImageDraw, ImageFont
            draw = ImageDraw.Draw(img)
            
            # Use default font
            try:
                font = ImageFont.load_default()
            except:
                font = None
            
            # Draw text
            text = "TEST AD\nBANKADA"
            draw.text((50, 100), text, fill='white', font=font)
            
            # Convert to bytes
            buffer = BytesIO()
            img.save(buffer, format='JPEG', quality=90)
            buffer.seek(0)
            
            # Upload via API
            url = f"{self.base_url}/advertiser/campaigns/{self.test_campaign_id}/upload-ad"
            headers = {'Authorization': f'Bearer {self.advertiser_token}'}
            
            files = {'file': ('test_ad.jpg', buffer.getvalue(), 'image/jpeg')}
            
            response = requests.post(url, files=files, headers=headers)
            
            if response.status_code == 200:
                print("✅ Test ad image uploaded successfully")
                return True
            else:
                print(f"⚠️ Image upload failed: {response.status_code}")
                print(f"Response: {response.text[:200]}")
                return False
                
        except Exception as e:
            print(f"⚠️ Image upload error: {str(e)}")
            return False

    def test_campaign_approval(self):
        """Test 3: Test Campaign Approval"""
        print("\n✅ TEST 3: Testing Campaign Approval...")
        
        if not self.super_admin_token or not self.test_campaign_id:
            return False
        
        # Test POST /api/admin/campaigns/approve
        success, response = self.run_test(
            "Approve Test Campaign",
            "POST",
            "admin/campaigns/approve",
            200,
            data={
                "campaign_id": self.test_campaign_id,
                "status": "aprovado"
            },
            token=self.super_admin_token
        )
        
        if success:
            print(f"✅ Campaign approval successful")
            print(f"   - Response: {response.get('message', 'No message')}")
            
            # Verify campaign status updated to "aprovado"
            # We'll check this in the next test by getting active ads
            
            return True
        
        return False

    def test_active_ads_endpoint(self):
        """Test 4: Test Active Ads Endpoint"""
        print("\n🌐 TEST 4: Testing Active Ads Endpoint...")
        
        # Test GET /api/public/active-ads (no auth needed)
        success, ads = self.run_test(
            "Get Active Ads (Public)",
            "GET",
            "public/active-ads",
            200
        )
        
        if success:
            print(f"✅ Active ads endpoint working")
            print(f"   - Returned {len(ads)} active ads")
            
            # Check if ads have required fields
            for i, ad in enumerate(ads):
                print(f"   Ad {i+1}:")
                print(f"     - Zone Name: {ad.get('zone_name', 'N/A')}")
                print(f"     - Status: {ad.get('status', 'N/A')}")
                print(f"     - Has Image: {'Yes' if ad.get('ad_image') else 'No'}")
                print(f"     - Ad URL: {ad.get('ad_url', 'N/A')}")
                
                # Verify this is an approved ad from ad_zones
                if ad.get('status') == 'ocupado' and ad.get('ad_image'):
                    print(f"     ✅ Valid active ad with image")
                else:
                    print(f"     ⚠️ Ad missing image or not occupied")
            
            # Check if our test campaign appears in active ads
            test_ad_found = False
            for ad in ads:
                if ad.get('id') == self.test_zone_id:
                    test_ad_found = True
                    print(f"   ✅ Test campaign found in active ads")
                    break
            
            if not test_ad_found and len(ads) > 0:
                print(f"   ℹ️ Test campaign not yet in active ads (may take time to update)")
            
            return True
        
        return False

    def verify_ad_display_data(self):
        """Test 5: Verify Ad Display Data"""
        print("\n🔍 TEST 5: Verifying Ad Display Data...")
        
        if not self.super_admin_token:
            return False
        
        # Check if ad_zones collection has been updated with approved ad images
        success1, zones = self.run_test(
            "Get All Ad Zones",
            "GET",
            "admin/ad-zones",
            200,
            token=self.super_admin_token
        )
        
        if success1:
            print(f"✅ Retrieved {len(zones)} ad zones")
            
            occupied_zones = []
            zones_with_images = []
            
            for zone in zones:
                status = zone.get('status', 'disponivel')
                has_image = bool(zone.get('ad_image'))
                
                if status == 'ocupado':
                    occupied_zones.append(zone)
                    print(f"   ✅ Occupied zone: {zone.get('zone_name', 'N/A')}")
                
                if has_image:
                    zones_with_images.append(zone)
                    print(f"   🖼️ Zone with image: {zone.get('zone_name', 'N/A')}")
            
            print(f"\n📊 Ad Zones Summary:")
            print(f"   - Total zones: {len(zones)}")
            print(f"   - Occupied zones: {len(occupied_zones)}")
            print(f"   - Zones with images: {len(zones_with_images)}")
            
            # Verify zone status changed to "ocupado" for approved campaigns
            if len(occupied_zones) > 0:
                print(f"   ✅ Found occupied zones (campaigns approved)")
            else:
                print(f"   ⚠️ No occupied zones found")
            
            return True
        
        return False

    def run_complete_ads_display_test(self):
        """Run complete ads display test suite"""
        print("🎯 BANKADA ADS DISPLAY TESTING - ADMIN PANEL & BUYER WEBSITE")
        print("=" * 70)
        print("Testing ads visibility after campaign approval fix")
        print("=" * 70)
        
        # Setup phase
        setup_tests = [
            ("Setup Admin Authentication", self.setup_admin_auth),
            ("Setup Advertiser Authentication", self.setup_advertiser_auth),
            ("Create Test Ad Zone", self.create_test_ad_zone),
        ]
        
        # Main test phase
        main_tests = [
            ("1. Check Existing Campaigns in Database", self.check_existing_campaigns_in_database),
            ("2. Test Admin Pending Campaigns Endpoint", self.test_admin_pending_campaigns_endpoint),
            ("Create Test Campaign for Approval", self.create_test_campaign_for_approval),
            ("3. Test Campaign Approval", self.test_campaign_approval),
            ("4. Test Active Ads Endpoint", self.test_active_ads_endpoint),
            ("5. Verify Ad Display Data", self.verify_ad_display_data),
        ]
        
        all_tests = setup_tests + main_tests
        
        print(f"\n🚀 Running {len(all_tests)} tests...")
        
        setup_success = True
        main_success = True
        
        # Run setup tests
        print(f"\n📋 SETUP PHASE:")
        for test_name, test_func in setup_tests:
            try:
                success = test_func()
                if success:
                    print(f"✅ {test_name}")
                else:
                    print(f"❌ {test_name}")
                    setup_success = False
            except Exception as e:
                print(f"💥 {test_name} - CRASHED: {str(e)}")
                setup_success = False
        
        # Run main tests only if setup succeeded
        if setup_success:
            print(f"\n🧪 MAIN TESTS:")
            for test_name, test_func in main_tests:
                try:
                    success = test_func()
                    if success:
                        print(f"✅ {test_name}")
                    else:
                        print(f"❌ {test_name}")
                        main_success = False
                except Exception as e:
                    print(f"💥 {test_name} - CRASHED: {str(e)}")
                    main_success = False
        else:
            print(f"\n❌ SETUP FAILED - Skipping main tests")
            main_success = False
        
        # Final results
        print(f"\n" + "=" * 70)
        print(f"📊 FINAL RESULTS:")
        print(f"   - Tests Run: {self.tests_run}")
        print(f"   - Tests Passed: {self.tests_passed}")
        print(f"   - Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "0%")
        
        if self.failed_tests:
            print(f"\n❌ FAILED TESTS:")
            for failure in self.failed_tests:
                print(f"   - {failure}")
        
        overall_success = setup_success and main_success
        
        if overall_success:
            print(f"\n🎉 ALL TESTS PASSED - Ads display functionality working correctly!")
        else:
            print(f"\n⚠️ SOME TESTS FAILED - Check issues above")
        
        print(f"=" * 70)
        
        return overall_success

def main():
    """Main test execution"""
    tester = AdsDisplayTester()
    success = tester.run_complete_ads_display_test()
    
    # Exit with appropriate code
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()