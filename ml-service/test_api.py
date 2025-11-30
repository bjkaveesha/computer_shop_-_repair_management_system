"""Test script for ML service API."""
import requests
import json

BASE_URL = "http://localhost:5000"

def test_health():
    """Test health endpoint."""
    print("\n" + "="*60)
    print("Testing Health Endpoint...")
    print("="*60)
    
    response = requests.get(f"{BASE_URL}/health")
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
    
    return response.status_code == 200

def test_price_prediction():
    """Test price prediction endpoint."""
    print("\n" + "="*60)
    print("Testing Price Prediction...")
    print("="*60)
    
    data = {
        "Device_Type": "laptop",
        "Brand": "Dell",
        "Model": "Inspiron 15 3000",
        "Processor": "Intel Core i5-10th Gen",
        "RAM_GB": 8,
        "Storage_Type": "SSD",
        "Storage_Capacity_GB": 512,
        "Graphics_Card": "Intel UHD",
        "Screen_Size_Inches": 15.6,
        "Age_Years": 1.5,
        "Condition_Rating": "good",
        "Operating_System": "Windows 11",
        "Customer_Id": 1
    }
    
    print(f"Request: {json.dumps(data, indent=2)}")
    
    response = requests.post(f"{BASE_URL}/predict", json=data)
    print(f"\nStatus: {response.status_code}")
    
    if response.status_code == 200:
        result = response.json()
        print(f"Response: {json.dumps(result, indent=2)}")
        print(f"\n💰 Predicted Price: LKR {result['predicted_price']:,.2f}")
        print(f"📊 Price Range: LKR {result['price_range_min']:,.2f} - LKR {result['price_range_max']:,.2f}")
        print(f"✅ Confidence: {result['confidence_score']:.2%}")
        return True
    else:
        print(f"Error: {response.text}")
        return False

def test_chatbot():
    """Test chatbot endpoint."""
    print("\n" + "="*60)
    print("Testing Chatbot...")
    print("="*60)
    
    messages = [
        "Hello! How can you help me?",
        "I want to know the price of my laptop",
        "It's a Dell laptop, 16GB RAM, 512GB SSD, 2 years old"
    ]
    
    session_id = None
    
    for msg in messages:
        print(f"\n👤 User: {msg}")
        
        data = {
            "message": msg,
            "customer_id": 1
        }
        
        if session_id:
            data["session_id"] = session_id
        
        response = requests.post(f"{BASE_URL}/chat", json=data)
        
        if response.status_code == 200:
            result = response.json()
            print(f"🤖 Bot: {result['response'][:200]}...")
            print(f"Intent: {result['intent']}")
            
            if result.get('tokens_used'):
                print(f"Tokens: {result['tokens_used']}, Cost: ${result.get('cost_usd', 0):.4f}")
            
            session_id = result.get('session_id')
        else:
            print(f"Error: {response.text}")
            return False
    
    return True

def test_model_info():
    """Test model info endpoint."""
    print("\n" + "="*60)
    print("Testing Model Info...")
    print("="*60)
    
    response = requests.get(f"{BASE_URL}/model/info")
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
    
    return response.status_code == 200

def main():
    """Run all tests."""
    print("\n" + "="*60)
    print("ML SERVICE API TEST SUITE")
    print("="*60)
    print(f"Testing: {BASE_URL}")
    
    results = {}
    
    try:
        results['Health Check'] = test_health()
    except Exception as e:
        print(f"❌ Health check failed: {e}")
        print("\nMake sure the ML service is running:")
        print("  cd /media/NewVolume/computerShop/ml-service")
        print("  source venv/bin/activate")
        print("  python src/app.py")
        return
    
    try:
        results['Price Prediction'] = test_price_prediction()
    except Exception as e:
        print(f"❌ Price prediction failed: {e}")
        results['Price Prediction'] = False
    
    try:
        results['Chatbot'] = test_chatbot()
    except Exception as e:
        print(f"❌ Chatbot failed: {e}")
        results['Chatbot'] = False
    
    try:
        results['Model Info'] = test_model_info()
    except Exception as e:
        print(f"❌ Model info failed: {e}")
        results['Model Info'] = False
    
    # Summary
    print("\n" + "="*60)
    print("TEST SUMMARY")
    print("="*60)
    
    for test, passed in results.items():
        status = "✅ PASSED" if passed else "❌ FAILED"
        print(f"{test:.<40} {status}")
    
    total = len(results)
    passed = sum(results.values())
    print(f"\n{passed}/{total} tests passed")
    
    if passed == total:
        print("\n🎉 All tests passed! Service is working correctly!")
    else:
        print("\n⚠️  Some tests failed. Check the output above for details.")

if __name__ == "__main__":
    main()

