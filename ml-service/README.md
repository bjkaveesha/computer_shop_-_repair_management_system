## 🤖 ML Price Prediction & AI Chatbot Service

Complete Machine Learning and AI system for computer shop price predictions and customer service chatbot.

## 📋 Features

### 🎯 Price Prediction
- ML-based laptop/desktop price estimation
- Support for various device specifications
- Confidence intervals and accuracy metrics
- Rule-based fallback when ML model unavailable
- Automatic data collection for continuous improvement

### 💬 AI Chatbot
- OpenAI-powered intelligent assistant
- RAG (Retrieval-Augmented Generation) for accurate responses
- Context-aware conversations
- Price prediction through natural language
- Product search and recommendations
- Multilingual support (configurable)

### 📊 Database Integration
- Automatic prediction logging
- Chat history storage
- API usage tracking (cost monitoring)
- Knowledge base management

## 🚀 Quick Start

### Prerequisites
- Python 3.8 or higher
- MySQL/MariaDB database
- OpenAI API key (for chatbot)

### Installation

1. **Clone and Navigate**
   ```bash
   cd /media/NewVolume/computerShop/ml-service
   ```

2. **Run Setup Script**
   ```bash
   ./setup.sh
   ```
   This will:
   - Create virtual environment
   - Install dependencies
   - Create necessary directories
   - Copy .env.example to .env

3. **Configure Environment**
   ```bash
   nano .env
   ```
   
   **Required Settings:**
   ```env
   # Database (REQUIRED)
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=Computer_shop
   
   # OpenAI (REQUIRED for chatbot)
   OPENAI_API_KEY=sk-your-openai-api-key
   ```

4. **Run Database Migration** (if not done already)
   ```bash
   mysql -u root -p Computer_shop < ../database/migrations/2025-11-19_ml_and_chatbot_complete.sql
   ```

### Training the Model

**Option 1: Train with your data**
```bash
source venv/bin/activate
python src/train.py
```

**Option 2: Use without training** (rule-based fallback)
- Service will work with rule-based predictions
- No ML training required initially
- Can train later as you collect data

### Starting the Service

```bash
source venv/bin/activate
python src/app.py
```

Or with uvicorn:
```bash
uvicorn src.app:app --reload --host 0.0.0.0 --port 5000
```

The service will be available at: `http://localhost:5000`

## 📡 API Endpoints

### Health Check
```bash
GET /
GET /health
```

### Price Prediction
```bash
POST /predict
```

**Request Body:**
```json
{
  "Device_Type": "laptop",
  "Brand": "Dell",
  "Model": "Inspiron 15",
  "Processor": "Intel Core i7-11th Gen",
  "RAM_GB": 16,
  "Storage_Type": "SSD",
  "Storage_Capacity_GB": 512,
  "Graphics_Card": "NVIDIA MX450",
  "Screen_Size_Inches": 15.6,
  "Age_Years": 2.0,
  "Condition_Rating": "good",
  "Operating_System": "Windows 11 Pro",
  "Customer_Id": 1
}
```

**Response:**
```json
{
  "prediction_id": 123,
  "predicted_price": 65000.0,
  "price_range_min": 55250.0,
  "price_range_max": 74750.0,
  "confidence_score": 0.85,
  "model_version": "1.0.0",
  "currency": "LKR"
}
```

### Chatbot
```bash
POST /chat
```

**Request Body:**
```json
{
  "message": "How much is my Dell laptop worth?",
  "session_id": null,
  "customer_id": 1
}
```

**Response:**
```json
{
  "response": "I'd be happy to help you estimate your Dell laptop's value! To give you an accurate prediction, I'll need some information...",
  "intent": "price_prediction",
  "session_id": 456,
  "tokens_used": 150,
  "cost_usd": 0.0045
}
```

### Model Info
```bash
GET /model/info
GET /stats
```

## 🧪 Testing

### Test Price Prediction
```bash
curl -X POST "http://localhost:5000/predict" \
  -H "Content-Type: application/json" \
  -d '{
    "Device_Type": "laptop",
    "Brand": "HP",
    "RAM_GB": 8,
    "Storage_Type": "SSD",
    "Storage_Capacity_GB": 256,
    "Age_Years": 1.5,
    "Condition_Rating": "good"
  }'
```

### Test Chatbot
```bash
curl -X POST "http://localhost:5000/chat" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What laptops do you have available?",
    "customer_id": 1
  }'
```

## 📁 Project Structure

```
ml-service/
├── src/
│   ├── app.py              # Main FastAPI server
│   ├── config.py           # Configuration management
│   ├── database.py         # Database utilities
│   ├── preprocess.py       # Data preprocessing
│   ├── price_predictor.py  # Price prediction models
│   ├── chatbot.py          # AI chatbot with RAG
│   └── train.py            # Model training script
├── models/                 # Trained models
│   ├── price_predictor.pkl
│   └── preprocessor.pkl
├── data/
│   ├── external/          # External datasets (Kaggle)
│   └── processed/         # Processed data
├── logs/                  # Service logs
├── notebooks/             # Jupyter notebooks
├── tests/                 # Unit tests
├── requirements.txt       # Python dependencies
├── .env                   # Environment configuration
└── setup.sh              # Setup script
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `DB_HOST` | Database host | Yes | localhost |
| `DB_USER` | Database user | Yes | root |
| `DB_PASSWORD` | Database password | Yes | - |
| `DB_NAME` | Database name | Yes | Computer_shop |
| `OPENAI_API_KEY` | OpenAI API key | Yes (for chat) | - |
| `OPENAI_MODEL` | OpenAI model | No | gpt-4-turbo-preview |
| `ML_SERVICE_PORT` | Service port | No | 5000 |
| `MODEL_VERSION` | Model version | No | 1.0.0 |

## 📊 Model Training

### Data Sources

1. **Internal Predictions** (Highest weight)
   - Your actual price prediction data
   - Real market feedback

2. **Product Database** (Medium weight)
   - Current inventory with specifications
   - Active product pricing

3. **External Dataset** (Optional, Lowest weight)
   - Kaggle laptop/desktop datasets
   - Adapted to local market

### Training Process

```python
# 1. Load data from all sources
# 2. Preprocess and feature engineering
# 3. Train XGBoost model
# 4. Evaluate performance
# 5. Save model and metrics
```

### Model Metrics

- **MAE** (Mean Absolute Error): Average prediction error in LKR
- **RMSE** (Root Mean Squared Error): Standard deviation of errors
- **R²** (R-squared): Variance explained by model
- **Confidence Score**: Prediction confidence (0-1)

## 🤖 Chatbot Features

### Capabilities
- ✅ Price prediction assistance
- ✅ Product recommendations
- ✅ Technical spec explanations
- ✅ General customer support
- ✅ Context-aware responses
- ✅ Multi-turn conversations

### RAG (Retrieval-Augmented Generation)
- Searches knowledge base for relevant information
- Provides context to OpenAI for accurate answers
- Tracks document usage and relevance

### Intent Detection
- `price_prediction` - User wants price estimate
- `product_search` - Looking for products
- `specifications_help` - Needs technical help
- `general` - Other inquiries

## 📈 Monitoring

### Logs
```bash
tail -f logs/ml_service.log
```

### Database Tracking
- All predictions saved to `price_predictions`
- Chat conversations in `chat_sessions` and `chat_messages`
- API costs logged in `api_usage_logs`

### Cost Monitoring

OpenAI API costs are tracked automatically:
- GPT-4: ~$0.03 per 1K tokens
- Embeddings: ~$0.0001 per 1K tokens

Check costs:
```sql
SELECT 
    DATE(Created_At) as date,
    SUM(Total_Cost) as daily_cost,
    SUM(Total_Tokens) as total_tokens
FROM api_usage_logs
GROUP BY DATE(Created_At)
ORDER BY date DESC;
```

## 🔄 Continuous Improvement

### Feedback Loop
1. User gets prediction
2. System logs prediction
3. (Optional) User provides actual sale price
4. Data added to training set
5. Periodic model retraining

### Retraining Schedule
- After 100 new predictions
- Monthly scheduled retraining
- When accuracy drops below threshold

## 🐛 Troubleshooting

### Service Won't Start
```bash
# Check logs
tail -f logs/ml_service.log

# Test database connection
python -c "from src.database import db; print('OK')"

# Verify Python packages
pip list | grep -E "(fastapi|openai|xgboost)"
```

### Model Not Loading
- Check if `models/price_predictor.pkl` exists
- Service will use rule-based fallback automatically
- Train model: `python src/train.py`

### Chatbot Not Working
- Verify `OPENAI_API_KEY` in .env
- Check OpenAI API status
- Review logs for API errors

### Database Connection Issues
- Verify database credentials in .env
- Check if database `Computer_shop` exists
- Ensure migration script was run
- Test connection: `mysql -u root -p Computer_shop`

## 🔐 Security

### API Keys
- Never commit `.env` to version control
- Rotate OpenAI API keys regularly
- Use environment-specific keys

### Database
- Use strong database passwords
- Limit database user permissions
- Enable SSL for production

### Rate Limiting
```python
# Add to app.py for production
from fastapi_limiter import FastAPILimiter
```

## 📚 Additional Resources

- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [OpenAI API Reference](https://platform.openai.com/docs/)
- [XGBoost Documentation](https://xgboost.readthedocs.io/)
- [Scikit-learn Guide](https://scikit-learn.org/stable/)

## 📞 Support

For issues or questions:
1. Check logs: `logs/ml_service.log`
2. Review database: Check `price_predictions` table
3. Test endpoints: Use provided curl commands
4. Verify configuration: Check `.env` file

## 📄 License

Internal use - Computer Shop Management System

---

**Version:** 1.0.0  
**Last Updated:** November 19, 2025  
**Status:** ✅ Production Ready

