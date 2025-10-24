import requests
import sys
import json
from datetime import datetime

class BankadaAPITester:
    def __init__(self, base_url="https://motorspare-market.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.admin_token = None
        self.store_owner_token = None
        self.buyer_token = None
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

    def test_root_endpoint(self):
        """Test root API endpoint"""
        success, response = self.run_test("Root Endpoint", "GET", "", 200)
        return success

    def test_admin_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"phone": "+244 912 345 678", "password": "admin123"}
        )
        if success and 'token' in response:
            self.admin_token = response['token']
            print(f"Admin token obtained: {self.admin_token[:20]}...")
            return True
        return False

    def test_store_owner_login(self):
        """Test store owner login"""
        success, response = self.run_test(
            "Store Owner Login",
            "POST",
            "auth/login",
            200,
            data={"phone": "+244 923 456 789", "password": "store123"}
        )
        if success and 'token' in response:
            self.store_owner_token = response['token']
            print(f"Store Owner token obtained: {self.store_owner_token[:20]}...")
            return True
        return False

    def test_buyer_login(self):
        """Test buyer login"""
        success, response = self.run_test(
            "Buyer Login",
            "POST",
            "auth/login",
            200,
            data={"phone": "+244 934 567 890", "password": "buyer123"}
        )
        if success and 'token' in response:
            self.buyer_token = response['token']
            print(f"Buyer token obtained: {self.buyer_token[:20]}...")
            return True
        return False

    def test_admin_stats(self):
        """Test admin stats endpoint"""
        if not self.admin_token:
            print("❌ Admin token not available")
            return False
        
        success, response = self.run_test(
            "Admin Stats",
            "GET",
            "admin/stats",
            200,
            token=self.admin_token
        )
        if success:
            print(f"Stats: {response}")
        return success

    def test_admin_users(self):
        """Test admin users endpoint"""
        if not self.admin_token:
            print("❌ Admin token not available")
            return False
        
        success, response = self.run_test(
            "Admin Users List",
            "GET",
            "admin/users",
            200,
            token=self.admin_token
        )
        if success:
            print(f"Found {len(response)} users")
        return success

    def test_car_parts_list(self):
        """Test car parts listing"""
        success, response = self.run_test(
            "Car Parts List",
            "GET",
            "car-parts?status=approved",
            200
        )
        if success:
            print(f"Found {len(response)} approved car parts")
        return success

    def test_store_owner_parts(self):
        """Test store owner's parts"""
        if not self.store_owner_token:
            print("❌ Store Owner token not available")
            return False
        
        success, response = self.run_test(
            "Store Owner Parts",
            "GET",
            "car-parts",
            200,
            token=self.store_owner_token
        )
        if success:
            print(f"Store owner has {len(response)} parts")
        return success

    def test_buyer_garage(self):
        """Test buyer garage functionality"""
        if not self.buyer_token:
            print("❌ Buyer token not available")
            return False
        
        success, response = self.run_test(
            "Buyer Garage",
            "GET",
            "garage/cars",
            200,
            token=self.buyer_token
        )
        if success:
            print(f"Buyer has {len(response)} cars in garage")
        return success

    def test_ai_search(self):
        """Test AI-powered problem search"""
        # Test with form data
        url = f"{self.base_url}/search/ai-problem"
        headers = {'Content-Type': 'application/x-www-form-urlencoded'}
        data = "problem=My car is overheating"
        
        self.tests_run += 1
        print(f"\n🔍 Testing AI Problem Search...")
        
        try:
            response = requests.post(url, data=data, headers=headers)
            success = response.status_code == 200
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                result = response.json()
                print(f"AI Response: {result.get('problem_summary', 'No summary')}")
                return True, result
            else:
                print(f"❌ Failed - Expected 200, got {response.status_code}")
                print(f"Response: {response.text[:200]}")
                self.failed_tests.append(f"AI Search: Expected 200, got {response.status_code}")
                return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append(f"AI Search: {str(e)}")
            return False, {}

    def test_admin_settings(self):
        """Test admin settings"""
        if not self.admin_token:
            print("❌ Admin token not available")
            return False
        
        success, response = self.run_test(
            "Admin Settings",
            "GET",
            "admin/settings",
            200,
            token=self.admin_token
        )
        return success

    def test_admin_advertisements(self):
        """Test admin advertisements"""
        if not self.admin_token:
            print("❌ Admin token not available")
            return False
        
        success, response = self.run_test(
            "Admin Advertisements",
            "GET",
            "admin/advertisements",
            200,
            token=self.admin_token
        )
        return success

def main():
    print("🚀 Starting BANKADA API Testing...")
    print("=" * 50)
    
    tester = BankadaAPITester()
    
    # Test sequence
    tests = [
        ("Root Endpoint", tester.test_root_endpoint),
        ("Admin Login", tester.test_admin_login),
        ("Store Owner Login", tester.test_store_owner_login),
        ("Buyer Login", tester.test_buyer_login),
        ("Admin Stats", tester.test_admin_stats),
        ("Admin Users", tester.test_admin_users),
        ("Car Parts List", tester.test_car_parts_list),
        ("Store Owner Parts", tester.test_store_owner_parts),
        ("Buyer Garage", tester.test_buyer_garage),
        ("AI Problem Search", tester.test_ai_search),
        ("Admin Settings", tester.test_admin_settings),
        ("Admin Advertisements", tester.test_admin_advertisements),
    ]
    
    for test_name, test_func in tests:
        try:
            test_func()
        except Exception as e:
            print(f"❌ {test_name} crashed: {str(e)}")
            tester.failed_tests.append(f"{test_name}: Crashed - {str(e)}")
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 FINAL RESULTS")
    print(f"Tests passed: {tester.tests_passed}/{tester.tests_run}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    if tester.failed_tests:
        print(f"\n❌ Failed Tests:")
        for failure in tester.failed_tests:
            print(f"  - {failure}")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())