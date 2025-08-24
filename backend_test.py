import requests
import sys
import json
import base64
from datetime import datetime

class HabitTrackerAPITester:
    def __init__(self, base_url="https://teethtracker.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_habit_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}" if endpoint else self.base_url
        default_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            default_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            default_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=default_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=default_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=default_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=default_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root Endpoint", "GET", "", 200)

    def test_register(self, name, email, password):
        """Test user registration"""
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data={"name": name, "email": email, "password": password}
        )
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            print(f"   Token obtained: {self.token[:20]}...")
            return True
        return False

    def test_login(self, email, password):
        """Test user login"""
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data={"email": email, "password": password}
        )
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            print(f"   Token obtained: {self.token[:20]}...")
            return True
        return False

    def test_get_me(self):
        """Test get current user"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_create_habit(self, name, description, color="#3B82F6", icon="Target", target_frequency=1):
        """Test creating a habit"""
        success, response = self.run_test(
            "Create Habit",
            "POST",
            "habits",
            200,
            data={
                "name": name,
                "description": description,
                "color": color,
                "icon": icon,
                "target_frequency": target_frequency
            }
        )
        if success and 'id' in response:
            self.created_habit_id = response['id']
            print(f"   Created habit ID: {self.created_habit_id}")
            return True
        return False

    def test_get_habits(self):
        """Test getting user habits"""
        success, response = self.run_test(
            "Get User Habits",
            "GET",
            "habits",
            200
        )
        return success

    def test_update_habit(self, habit_id, name, description):
        """Test updating a habit"""
        success, response = self.run_test(
            "Update Habit",
            "PUT",
            f"habits/{habit_id}",
            200,
            data={
                "name": name,
                "description": description,
                "color": "#10B981",
                "icon": "CheckCircle",
                "target_frequency": 2
            }
        )
        return success

    def test_log_habit(self, habit_id, notes="Test log entry"):
        """Test logging a habit"""
        # Create a simple base64 test image
        test_image_data = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        
        success, response = self.run_test(
            "Log Habit",
            "POST",
            f"habits/{habit_id}/log",
            200,
            data={
                "habit_id": habit_id,
                "photo_data": test_image_data,
                "notes": notes
            }
        )
        return success

    def test_get_habit_logs(self, habit_id):
        """Test getting habit logs"""
        success, response = self.run_test(
            "Get Habit Logs",
            "GET",
            f"habits/{habit_id}/logs",
            200
        )
        return success

    def test_get_habit_progress(self, habit_id):
        """Test getting habit progress"""
        success, response = self.run_test(
            "Get Habit Progress",
            "GET",
            f"habits/{habit_id}/progress",
            200
        )
        return success

    def test_get_dashboard(self):
        """Test getting dashboard data"""
        success, response = self.run_test(
            "Get Dashboard",
            "GET",
            "dashboard",
            200
        )
        return success

    def test_delete_habit(self, habit_id):
        """Test deleting a habit"""
        success, response = self.run_test(
            "Delete Habit",
            "DELETE",
            f"habits/{habit_id}",
            200
        )
        return success

    def test_invalid_token(self):
        """Test with invalid token"""
        original_token = self.token
        self.token = "invalid_token"
        
        success, response = self.run_test(
            "Invalid Token Test",
            "GET",
            "auth/me",
            401
        )
        
        self.token = original_token
        return success

def main():
    print("🚀 Starting Habit Tracker API Tests")
    print("=" * 50)
    
    # Setup
    tester = HabitTrackerAPITester()
    timestamp = datetime.now().strftime('%H%M%S')
    test_email = f"test_user_{timestamp}@example.com"
    test_password = "TestPass123!"
    test_name = f"Test User {timestamp}"

    # Test sequence
    tests = [
        # Basic connectivity
        ("Root Endpoint", lambda: tester.test_root_endpoint()),
        
        # Authentication tests
        ("User Registration", lambda: tester.test_register(test_name, test_email, test_password)),
        ("Get Current User", lambda: tester.test_get_me()),
        ("Invalid Token", lambda: tester.test_invalid_token()),
        
        # Habit management tests
        ("Create Habit", lambda: tester.test_create_habit("Brush Teeth", "Brush teeth twice daily", "#10B981", "Smile", 2)),
        ("Get Habits", lambda: tester.test_get_habits()),
        ("Update Habit", lambda: tester.test_update_habit(tester.created_habit_id, "Brush Teeth Updated", "Updated description") if tester.created_habit_id else False),
        
        # Habit logging tests
        ("Log Habit", lambda: tester.test_log_habit(tester.created_habit_id) if tester.created_habit_id else False),
        ("Get Habit Logs", lambda: tester.test_get_habit_logs(tester.created_habit_id) if tester.created_habit_id else False),
        ("Get Habit Progress", lambda: tester.test_get_habit_progress(tester.created_habit_id) if tester.created_habit_id else False),
        
        # Dashboard test
        ("Get Dashboard", lambda: tester.test_get_dashboard()),
        
        # Cleanup
        ("Delete Habit", lambda: tester.test_delete_habit(tester.created_habit_id) if tester.created_habit_id else False),
    ]

    # Run all tests
    for test_name, test_func in tests:
        try:
            result = test_func()
            if not result:
                print(f"⚠️  Test '{test_name}' failed but continuing...")
        except Exception as e:
            print(f"💥 Test '{test_name}' crashed: {str(e)}")

    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())