#!/usr/bin/env python3

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from backend_test import BankadaAPITester

def main():
    """Test AdminDashboard tabs functionality"""
    print("🎯 TESTING ADMIN DASHBOARD TABS - BACKEND ENDPOINTS")
    print("=" * 60)
    
    # Initialize tester
    tester = BankadaAPITester()
    
    # Run admin dashboard tests
    success = tester.test_admin_dashboard_tabs()
    
    # Print results
    print("\n" + "=" * 60)
    print("📊 ADMIN DASHBOARD TESTING RESULTS")
    print("=" * 60)
    
    if success:
        print("✅ ALL ADMIN DASHBOARD TESTS PASSED")
        print(f"Tests run: {tester.tests_run}")
        print(f"Tests passed: {tester.tests_passed}")
        print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    else:
        print("❌ SOME ADMIN DASHBOARD TESTS FAILED")
        print(f"Tests run: {tester.tests_run}")
        print(f"Tests passed: {tester.tests_passed}")
        print(f"Tests failed: {len(tester.failed_tests)}")
        print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
        
        if tester.failed_tests:
            print("\n❌ Failed tests:")
            for failed_test in tester.failed_tests:
                print(f"  - {failed_test}")
    
    return success

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)