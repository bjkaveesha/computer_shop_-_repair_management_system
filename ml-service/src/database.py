"""Database connection and utilities."""
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import QueuePool
import pandas as pd
from typing import List, Dict, Any, Optional
import logging

from config import config

logger = logging.getLogger(__name__)

class Database:
    """Database connection manager."""
    
    def __init__(self):
        """Initialize database connection."""
        self.engine = create_engine(
            config.DATABASE_URL,
            poolclass=QueuePool,
            pool_size=5,
            max_overflow=10,
            pool_pre_ping=True
        )
        self.Session = sessionmaker(bind=self.engine)
        logger.info(f"Database connection established: {config.DB_NAME}")
    
    def get_session(self):
        """Get a new database session."""
        return self.Session()
    
    def execute_query(self, query: str, params: Optional[Dict] = None) -> pd.DataFrame:
        """Execute a query and return results as DataFrame."""
        try:
            with self.engine.connect() as conn:
                result = pd.read_sql(text(query), conn, params=params)
            return result
        except Exception as e:
            logger.error(f"Query execution error: {e}")
            raise
    
    def fetch_historical_predictions(self) -> pd.DataFrame:
        """Fetch all historical price predictions for training."""
        query = """
        SELECT 
            Device_Type,
            Brand,
            Model,
            Processor,
            RAM_GB,
            Storage_Type,
            Storage_Capacity_GB,
            Graphics_Card,
            Screen_Size_Inches,
            Operating_System,
            Age_Years,
            Condition_Rating,
            Predicted_Price,
            Status,
            Created_At
        FROM price_predictions
        WHERE Status = 'completed' 
        AND Predicted_Price IS NOT NULL
        ORDER BY Created_At DESC
        """
        
        try:
            df = self.execute_query(query)
            logger.info(f"Fetched {len(df)} historical predictions")
            return df
        except Exception as e:
            logger.warning(f"Could not fetch predictions: {e}")
            return pd.DataFrame()
    
    def fetch_products_with_specs(self) -> pd.DataFrame:
        """Fetch products with specifications (for training data)."""
        query = """
        SELECT 
            Product_Id,
            Product_Name,
            Brand,
            Device_Type,
            Processor,
            RAM_GB,
            Storage_Type,
            Storage_Capacity_GB,
            Graphics_Card,
            Screen_Size,
            Operating_System,
            Price,
            Cost_Price,
            Quantity,
            Created_At,
            Updated_At
        FROM product
        WHERE Is_Active = 1
        AND Device_Type IN ('laptop', 'desktop')
        AND Price IS NOT NULL
        ORDER BY Created_At DESC
        """
        
        try:
            df = self.execute_query(query)
            logger.info(f"Fetched {len(df)} products with specs")
            return df
        except Exception as e:
            logger.warning(f"Could not fetch products: {e}")
            return pd.DataFrame()
    
    def save_prediction(self, prediction_data: Dict[str, Any]) -> int:
        """Save a price prediction to database."""
        query = """
        INSERT INTO price_predictions (
            Customer_Id, Device_Type, Brand, Model, Processor,
            RAM_GB, Storage_Type, Storage_Capacity_GB, Graphics_Card,
            Screen_Size_Inches, Operating_System, Age_Years, Condition_Rating,
            Predicted_Price, Price_Range_Min, Price_Range_Max,
            Confidence_Score, Model_Version, Status, Created_Via
        ) VALUES (
            :customer_id, :device_type, :brand, :model, :processor,
            :ram_gb, :storage_type, :storage_capacity_gb, :graphics_card,
            :screen_size, :operating_system, :age_years, :condition_rating,
            :predicted_price, :price_range_min, :price_range_max,
            :confidence_score, :model_version, 'completed', :created_via
        )
        """
        
        try:
            with self.engine.connect() as conn:
                result = conn.execute(text(query), prediction_data)
                conn.commit()
                prediction_id = result.lastrowid
                logger.info(f"Saved prediction with ID: {prediction_id}")
                return prediction_id
        except Exception as e:
            logger.error(f"Error saving prediction: {e}")
            raise
    
    def fetch_knowledge_base_documents(self, limit: int = 100) -> pd.DataFrame:
        """Fetch knowledge base documents for RAG."""
        query = """
        SELECT 
            Document_ID,
            Title,
            Content,
            Content_Type,
            Keywords,
            Summary,
            Applies_To_Category,
            Applies_To_Brand
        FROM knowledge_base_documents
        WHERE Is_Active = 1
        AND Is_Public = 1
        ORDER BY Usage_Count DESC, Created_At DESC
        LIMIT :limit
        """
        
        try:
            df = self.execute_query(query, {"limit": limit})
            logger.info(f"Fetched {len(df)} knowledge base documents")
            return df
        except Exception as e:
            logger.warning(f"Could not fetch knowledge base: {e}")
            return pd.DataFrame()
    
    def save_chat_session(self, session_data: Dict[str, Any]) -> int:
        """Create a new chat session."""
        query = """
        INSERT INTO chat_sessions (
            Session_UUID, Customer_Id, Session_Title, Session_Type, Is_Active
        ) VALUES (
            :session_uuid, :customer_id, :session_title, :session_type, 1
        )
        """
        
        try:
            with self.engine.connect() as conn:
                result = conn.execute(text(query), session_data)
                conn.commit()
                session_id = result.lastrowid
                logger.info(f"Created chat session: {session_id}")
                return session_id
        except Exception as e:
            logger.error(f"Error creating chat session: {e}")
            raise
    
    def save_chat_message(self, message_data: Dict[str, Any]) -> int:
        """Save a chat message."""
        query = """
        INSERT INTO chat_messages (
            Session_ID, Role, Content, Model_Used, Tokens_Used,
            Prompt_Tokens, Completion_Tokens, Action_Type, Action_Data, Action_Result
        ) VALUES (
            :session_id, :role, :content, :model_used, :tokens_used,
            :prompt_tokens, :completion_tokens, :action_type, :action_data, :action_result
        )
        """
        
        try:
            with self.engine.connect() as conn:
                result = conn.execute(text(query), message_data)
                conn.commit()
                message_id = result.lastrowid
                return message_id
        except Exception as e:
            logger.error(f"Error saving chat message: {e}")
            raise
    
    def log_api_usage(self, usage_data: Dict[str, Any]):
        """Log API usage for cost tracking."""
        query = """
        INSERT INTO api_usage_logs (
            API_Provider, Model_Used, Request_Type, Total_Tokens,
            Total_Cost, Session_ID, Customer_Id, Response_Time_Ms, Status_Code
        ) VALUES (
            :api_provider, :model_used, :request_type, :total_tokens,
            :total_cost, :session_id, :customer_id, :response_time_ms, :status_code
        )
        """
        
        try:
            with self.engine.connect() as conn:
                conn.execute(text(query), usage_data)
                conn.commit()
        except Exception as e:
            logger.error(f"Error logging API usage: {e}")
    
    def close(self):
        """Close database connection."""
        self.engine.dispose()
        logger.info("Database connection closed")

# Global database instance
db = Database()

