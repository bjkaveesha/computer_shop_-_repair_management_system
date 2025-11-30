"""FastAPI server for ML Price Prediction and AI Chatbot."""
from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, validator
from typing import Optional, List
import logging
import uuid
from datetime import datetime

from config import config
from price_predictor import MLPricePredictor, SimplePricePredictor
from chatbot import get_chatbot
from database import db

# Setup logging
logging.basicConfig(
    level=getattr(logging, config.LOG_LEVEL),
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(config.LOG_FILE),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Computer Shop ML Service",
    description="Machine Learning Price Prediction & AI Chatbot API",
    version=config.MODEL_VERSION
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize models
try:
    predictor = MLPricePredictor(config.MODEL_PATH, config.PREPROCESSOR_PATH)
    logger.info("Price predictor initialized")
except Exception as e:
    logger.warning(f"ML model not available, using fallback: {e}")
    predictor = SimplePricePredictor()

# Pydantic models
class DeviceSpecs(BaseModel):
    Device_Type: str = Field(..., description="Device type: laptop or desktop")
    Brand: str = Field(..., description="Device brand", min_length=1, max_length=100)
    Model: Optional[str] = Field(None, description="Device model", max_length=200)
    Processor: Optional[str] = Field(None, description="Processor type", max_length=200)
    RAM_GB: int = Field(..., description="RAM in GB", ge=1, le=256)
    Storage_Type: str = Field(..., description="Storage type: HDD, SSD, NVMe, or Hybrid")
    Storage_Capacity_GB: int = Field(..., description="Storage capacity in GB", ge=128)
    Graphics_Card: Optional[str] = Field(None, description="Graphics card model", max_length=200)
    Screen_Size_Inches: Optional[float] = Field(None, description="Screen size in inches", ge=10, le=32)
    Age_Years: float = Field(..., description="Device age in years", ge=0, le=15)
    Condition_Rating: str = Field(..., description="Condition: excellent, good, fair, or poor")
    Operating_System: Optional[str] = Field(None, description="Operating system", max_length=100)
    Customer_Id: Optional[int] = Field(None, description="Customer ID")

    @validator('Device_Type')
    def validate_device_type(cls, v):
        allowed_types = ['laptop', 'desktop', 'workstation', 'gaming_pc']
        if v.lower() not in allowed_types:
            raise ValueError(f'Device type must be one of: {", ".join(allowed_types)}')
        return v.lower()

    @validator('Brand')
    def validate_brand(cls, v):
        if not v or not v.strip():
            raise ValueError('Brand is required and cannot be empty')
        if len(v.strip()) < 2:
            raise ValueError('Brand must be at least 2 characters long')
        return v.strip()

    @validator('Storage_Type')
    def validate_storage_type(cls, v):
        allowed_types = ['HDD', 'SSD', 'NVMe', 'Hybrid']
        if v not in allowed_types:
            raise ValueError(f'Storage type must be one of: {", ".join(allowed_types)}')
        return v

    @validator('Condition_Rating')
    def validate_condition(cls, v):
        allowed_conditions = ['excellent', 'good', 'fair', 'poor']
        if v.lower() not in allowed_conditions:
            raise ValueError(f'Condition rating must be one of: {", ".join(allowed_conditions)}')
        return v.lower()

    @validator('RAM_GB')
    def validate_ram(cls, v):
        if v < 1:
            raise ValueError('RAM must be at least 1 GB')
        if v > 256:
            raise ValueError('RAM cannot exceed 256 GB')
        # Ensure RAM is a reasonable value (power of 2 or common values)
        common_ram_values = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256]
        if v not in common_ram_values:
            logger.warning(f'Unusual RAM value: {v} GB')
        return v

    @validator('Storage_Capacity_GB')
    def validate_storage_capacity(cls, v):
        if v < 128:
            raise ValueError('Storage capacity must be at least 128 GB')
        if v > 10000:
            raise ValueError('Storage capacity cannot exceed 10,000 GB')
        return v

    @validator('Age_Years')
    def validate_age(cls, v):
        if v < 0:
            raise ValueError('Age cannot be negative')
        if v > 15:
            raise ValueError('Age cannot exceed 15 years for accurate predictions')
        return v

    @validator('Screen_Size_Inches')
    def validate_screen_size(cls, v):
        if v is None:
            return v
        if v < 10:
            raise ValueError('Screen size must be at least 10 inches')
        if v > 32:
            raise ValueError('Screen size cannot exceed 32 inches')
        return v

class PredictionResponse(BaseModel):
    prediction_id: Optional[int]
    predicted_price: float
    price_range_min: float
    price_range_max: float
    confidence_score: float
    model_version: str
    currency: str = "LKR"

class ChatMessage(BaseModel):
    message: str = Field(..., description="User's message", min_length=1, max_length=5000)
    session_id: Optional[int] = Field(None, description="Chat session ID")
    customer_id: Optional[int] = Field(None, description="Customer ID")
    conversation_history: Optional[List[dict]] = Field(None, description="Previous messages")

    @validator('message')
    def validate_message(cls, v):
        if not v or not v.strip():
            raise ValueError('Message cannot be empty')
        if len(v.strip()) < 1:
            raise ValueError('Message must contain at least 1 character')
        if len(v) > 5000:
            raise ValueError('Message cannot exceed 5000 characters')
        return v.strip()

class ChatResponse(BaseModel):
    response: str
    intent: str
    session_id: Optional[int] = None
    tokens_used: Optional[int] = None
    cost_usd: Optional[float] = None

# Health check
@app.get("/")
def root():
    """Health check endpoint."""
    return {
        "service": "Computer Shop ML Service",
        "status": "running",
        "version": config.MODEL_VERSION,
        "endpoints": {
            "price_prediction": "/predict",
            "chatbot": "/chat",
            "health": "/health"
        }
    }

@app.get("/health")
def health_check():
    """Detailed health check."""
    return {
        "status": "healthy",
        "model_loaded": hasattr(predictor, 'model'),
        "model_path": config.MODEL_PATH,
        "database_connected": True,
        "chatbot_available": config.OPENAI_API_KEY != ""
    }

# Price Prediction Endpoints
@app.post("/predict", response_model=PredictionResponse)
async def predict_price(specs: DeviceSpecs):
    """
    Predict device price based on specifications.
    """
    try:
        # Convert to dict
        device_dict = specs.dict()
        
        # Get prediction
        result = predictor.predict(device_dict)
        
        # Save to database
        prediction_data = {
            'customer_id': specs.Customer_Id,
            'device_type': specs.Device_Type,
            'brand': specs.Brand,
            'model': specs.Model,
            'processor': specs.Processor,
            'ram_gb': specs.RAM_GB,
            'storage_type': specs.Storage_Type,
            'storage_capacity_gb': specs.Storage_Capacity_GB,
            'graphics_card': specs.Graphics_Card,
            'screen_size': specs.Screen_Size_Inches,
            'operating_system': specs.Operating_System,
            'age_years': specs.Age_Years,
            'condition_rating': specs.Condition_Rating,
            'predicted_price': result['predicted_price'],
            'price_range_min': result['price_range_min'],
            'price_range_max': result['price_range_max'],
            'confidence_score': result['confidence_score'],
            'model_version': config.MODEL_VERSION,
            'created_via': 'api'
        }
        
        try:
            prediction_id = db.save_prediction(prediction_data)
        except Exception as e:
            logger.error(f"Could not save prediction: {e}")
            prediction_id = None
        
        return PredictionResponse(
            prediction_id=prediction_id,
            predicted_price=result['predicted_price'],
            price_range_min=result['price_range_min'],
            price_range_max=result['price_range_max'],
            confidence_score=result['confidence_score'],
            model_version=config.MODEL_VERSION,
            currency="LKR"
        )
        
    except ValueError as e:
        logger.error(f"Validation error: {e}")
        raise HTTPException(status_code=400, detail=f"Validation error: {str(e)}")
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

@app.post("/predict/batch")
async def predict_batch(devices: List[DeviceSpecs]):
    """
    Batch prediction for multiple devices.
    """
    try:
        devices_list = [device.dict() for device in devices]
        results = predictor.batch_predict(devices_list)
        return {"predictions": results, "count": len(results)}
    except Exception as e:
        logger.error(f"Batch prediction error: {e}")
        raise HTTPException(status_code=500, detail=f"Batch prediction error: {str(e)}")

# Chatbot Endpoints
@app.post("/chat", response_model=ChatResponse)
async def chat(message_data: ChatMessage):
    """
    Chat with AI assistant.
    """
    try:
        bot = get_chatbot()
        
        # Create session if not provided
        session_id = message_data.session_id
        if not session_id and message_data.customer_id:
            try:
                session_id = db.save_chat_session({
                    'session_uuid': str(uuid.uuid4()),
                    'customer_id': message_data.customer_id,
                    'session_title': message_data.message[:50],
                    'session_type': 'general'
                })
            except Exception as e:
                logger.error(f"Could not create session: {e}")
        
        # Get response
        result = bot.chat(
            message=message_data.message,
            session_id=session_id,
            customer_id=message_data.customer_id,
            conversation_history=message_data.conversation_history
        )
        
        return ChatResponse(
            response=result['response'],
            intent=result.get('intent', 'general'),
            session_id=session_id,
            tokens_used=result.get('tokens', {}).get('total'),
            cost_usd=result.get('cost_usd')
        )
        
    except ValueError as e:
        logger.error(f"Validation error: {e}")
        raise HTTPException(status_code=400, detail=f"Validation error: {str(e)}")
    except Exception as e:
        logger.error(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail=f"Chat error: {str(e)}")

@app.get("/model/info")
def model_info():
    """Get information about the loaded model."""
    return {
        "model_version": config.MODEL_VERSION,
        "model_type": type(predictor).__name__,
        "model_path": config.MODEL_PATH,
        "is_ml_model": hasattr(predictor, 'model'),
        "chatbot_model": config.OPENAI_MODEL,
        "database": config.DB_NAME
    }

@app.get("/stats")
def get_stats():
    """Get service statistics."""
    try:
        predictions_df = db.fetch_historical_predictions()
        products_df = db.fetch_products_with_specs()
        
        return {
            "total_predictions": len(predictions_df),
            "total_products": len(products_df),
            "avg_predicted_price": float(predictions_df['Predicted_Price'].mean()) if not predictions_df.empty else 0,
            "model_version": config.MODEL_VERSION
        }
    except Exception as e:
        logger.error(f"Stats error: {e}")
        return {"error": str(e)}

if __name__ == "__main__":
    import uvicorn
    
    logger.info(f"Starting ML Service on {config.ML_SERVICE_HOST}:{config.ML_SERVICE_PORT}")
    uvicorn.run(
        app,
        host=config.ML_SERVICE_HOST,
        port=config.ML_SERVICE_PORT,
        log_level=config.LOG_LEVEL.lower()
    )

