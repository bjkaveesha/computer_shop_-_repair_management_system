# 🚀 Quick Start - ML Service

## ⚡ Get Started in 5 Minutes

### Step 1: Setup (1 minute)
```bash
cd /media/NewVolume/computerShop/ml-service
./setup.sh
```

### Step 2: Configure (2 minutes)
```bash
nano .env
```

**Add these required values:**
```env
DB_PASSWORD=your_mysql_password
OPENAI_API_KEY=sk-your-openai-key  # Get from platform.openai.com
```

### Step 3: Start (1 minute)
```bash
source venv/bin/activate
python src/app.py
```

### Step 4: Test (1 minute)
Open new terminal:
```bash
cd /media/NewVolume/computerShop/ml-service
source venv/bin/activate
python test_api.py
```

## ✅ That's it!

Service running at: **http://localhost:5000**

API Documentation: **http://localhost:5000/docs**

---

## 📋 Common Commands

### Start Service
```bash
cd /media/NewVolume/computerShop/ml-service
source venv/bin/activate
python src/app.py
```

### Test API
```bash
python test_api.py
```

### Train Model (Optional)
```bash
python src/train.py
```

### View Logs
```bash
tail -f logs/ml_service.log
```

---

## 🧪 Quick Test

### Test Price Prediction
```bash
curl -X POST http://localhost:5000/predict \
  -H "Content-Type: application/json" \
  -d '{"Device_Type":"laptop","Brand":"Dell","RAM_GB":16,"Storage_Type":"SSD","Storage_Capacity_GB":512,"Age_Years":2,"Condition_Rating":"good"}'
```

### Test Chatbot
```bash
curl -X POST http://localhost:5000/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"How much is my laptop worth?","customer_id":1}'
```

---

## 🆘 Troubleshooting

### Service won't start?
1. Check `.env` file has correct values
2. Verify database is running: `mysql -u root -p Computer_shop`
3. Check logs: `tail -f logs/ml_service.log`

### Database connection error?
```bash
# Test connection
python -c "from src.database import db; print('Connected!')"

# Check if migration was run
mysql -u root -p -e "USE Computer_shop; SHOW TABLES LIKE '%prediction%';"
```

### Chatbot not working?
- Add OpenAI API key to `.env`
- Price prediction still works without it!

---

## 📞 Need Help?

1. Check **README.md** for complete documentation
2. View **ML_SERVICE_IMPLEMENTATION_COMPLETE.md** for details
3. Check logs: `tail -f logs/ml_service.log`
4. Test endpoints: http://localhost:5000/docs

---

**🎉 You're all set! Start making predictions!**







