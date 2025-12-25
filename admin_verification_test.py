#!/usr/bin/env python3
"""
BANKADA Admin Panel Verification Test
Specifically tests the user requirements for the admin panel
"""

import requests
import json

class AdminPanelVerifier:
    def __init__(self):
        self.base_url = "https://vehicle-bazaar-14.preview.emergentagent.com/api"
        self.admin_token = None
        
    def test_admin_credentials(self):
        """Test the specific admin credentials: admin@bankada7.ao / Angola2025!!!"""
        print("🔐 Testing Admin Credentials...")
        
        # First initialize admin if needed
        init_response = requests.post(f"{self.base_url}/admin/auth/init")
        print(f"Admin init: {init_response.json().get('message', 'Unknown')}")
        
        # Test login with exact credentials
        login_data = {
            "email": "admin@bankada7.ao",
            "password": "Angola2025!!!"
        }
        
        response = requests.post(f"{self.base_url}/admin/auth/login", json=login_data)
        
        if response.status_code == 200:
            data = response.json()
            self.admin_token = data['token']
            print(f"✅ Admin login successful with credentials: admin@bankada7.ao / Angola2025!!!")
            print(f"Admin user: {data['user']['name']} ({data['user']['email']})")
            return True
        else:
            print(f"❌ Admin login failed: {response.status_code} - {response.text}")
            return False
    
    def verify_ad_zones_count(self):
        """Verify we have at least 7 ad zones as required"""
        print("\n📊 Verifying Ad Zones Count...")
        
        if not self.admin_token:
            print("❌ No admin token available")
            return False
        
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        response = requests.get(f"{self.base_url}/admin/ad-zones", headers=headers)
        
        if response.status_code == 200:
            zones = response.json()
            print(f"✅ Found {len(zones)} ad zones")
            
            if len(zones) >= 7:
                print("✅ Requirement met: At least 7 ad zones available")
                
                # Show zone details
                print("\n📋 Ad Zones List:")
                for i, zone in enumerate(zones[:7], 1):
                    print(f"  {i}. {zone['zone_name']} - {zone['price_per_week']} Kzs/week")
                
                return True
            else:
                print(f"⚠️ Only {len(zones)} zones found, requirement is 7")
                return False
        else:
            print(f"❌ Failed to get ad zones: {response.status_code}")
            return False
    
    def verify_all_4_tabs(self):
        """Verify all 4 required tabs have working endpoints"""
        print("\n🎯 Verifying All 4 Required Tabs...")
        
        if not self.admin_token:
            return False
        
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        
        tabs = [
            ("1️⃣ Gestão de Anúncios", "admin/ad-zones"),
            ("2️⃣ Editor de Tema", "admin/theme"),
            ("3️⃣ Controle de Conteúdo", "admin/content"),
            ("4️⃣ Zonas de Entrega", "admin/delivery-zones")
        ]
        
        all_working = True
        
        for tab_name, endpoint in tabs:
            response = requests.get(f"{self.base_url}/{endpoint}", headers=headers)
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    count = len(data)
                    print(f"✅ {tab_name}: {count} items found")
                else:
                    print(f"✅ {tab_name}: Configuration loaded")
            else:
                print(f"❌ {tab_name}: Failed ({response.status_code})")
                all_working = False
        
        return all_working
    
    def test_portuguese_responses(self):
        """Test that API responses contain Portuguese text as required"""
        print("\n🇵🇹 Verifying Portuguese Language Support...")
        
        if not self.admin_token:
            return False
        
        headers = {'Authorization': f'Bearer {self.admin_token}'}
        
        # Test content endpoint for Portuguese text
        response = requests.get(f"{self.base_url}/admin/content", headers=headers)
        if response.status_code == 200:
            content = response.json()
            
            # Check for Portuguese text
            portuguese_found = False
            if 'home_title' in content and 'BANKADA' in content['home_title']:
                print(f"✅ Portuguese title: {content['home_title']}")
                portuguese_found = True
            
            if 'tagline' in content and any(word in content['tagline'].lower() for word in ['encontre', 'melhores', 'peças']):
                print(f"✅ Portuguese tagline: {content['tagline']}")
                portuguese_found = True
            
            if 'footer_text' in content and 'direitos reservados' in content['footer_text'].lower():
                print(f"✅ Portuguese footer: {content['footer_text']}")
                portuguese_found = True
            
            return portuguese_found
        
        return False
    
    def run_verification(self):
        """Run complete verification"""
        print("🚀 BANKADA Admin Panel Requirements Verification")
        print("=" * 60)
        
        results = []
        
        # Test 1: Admin credentials
        results.append(("Admin Credentials (admin@bankada7.ao / Angola2025!!!)", self.test_admin_credentials()))
        
        # Test 2: 7 ad zones
        results.append(("At least 7 Ad Zones", self.verify_ad_zones_count()))
        
        # Test 3: All 4 tabs working
        results.append(("All 4 Tabs Working", self.verify_all_4_tabs()))
        
        # Test 4: Portuguese language
        results.append(("Portuguese Language Support", self.test_portuguese_responses()))
        
        # Summary
        print("\n" + "=" * 60)
        print("📋 VERIFICATION SUMMARY")
        print("=" * 60)
        
        passed = 0
        for requirement, success in results:
            status = "✅ PASS" if success else "❌ FAIL"
            print(f"{status} - {requirement}")
            if success:
                passed += 1
        
        print(f"\n🎯 Requirements Met: {passed}/{len(results)}")
        
        if passed == len(results):
            print("🎉 ALL REQUIREMENTS VERIFIED SUCCESSFULLY!")
            print("\n✅ Admin Panel is ready for use with:")
            print("   - Login: admin@bankada7.ao / Angola2025!!!")
            print("   - 4 Tabs: Gestão de Anúncios, Editor de Tema, Controle de Conteúdo, Zonas de Entrega")
            print("   - Portuguese language support")
            print("   - Secure authentication")
        else:
            print("⚠️ Some requirements need attention")
        
        return passed == len(results)

if __name__ == "__main__":
    verifier = AdminPanelVerifier()
    verifier.run_verification()