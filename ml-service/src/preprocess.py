"""Data preprocessing for ML price prediction."""
import pandas as pd
import numpy as np
from sklearn.preprocessing import LabelEncoder, StandardScaler
from typing import Tuple, Dict
import logging
import joblib

logger = logging.getLogger(__name__)

class DataPreprocessor:
    """Preprocess device data for price prediction."""
    
    def __init__(self):
        self.label_encoders = {}
        self.scaler = StandardScaler()
        self.fitted = False
        
    def extract_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Extract and engineer features from raw data."""
        df = df.copy()
        
        # Convert categorical variables
        df['Device_Type'] = df['Device_Type'].fillna('laptop')
        df['Brand'] = df['Brand'].fillna('unknown').str.lower()
        df['Storage_Type'] = df['Storage_Type'].fillna('HDD')
        df['Condition_Rating'] = df['Condition_Rating'].fillna('good')
        
        # Fill numeric values
        df['RAM_GB'] = df['RAM_GB'].fillna(8)
        df['Storage_Capacity_GB'] = df['Storage_Capacity_GB'].fillna(512)
        df['Age_Years'] = df['Age_Years'].fillna(2)
        df['Screen_Size_Inches'] = df['Screen_Size_Inches'].fillna(15.6)
        
        # Feature Engineering
        # 1. Brand Premium (1 for premium brands, 0 otherwise)
        premium_brands = ['apple', 'alienware', 'msi', 'razer', 'asus rog']
        df['Is_Premium_Brand'] = df['Brand'].apply(
            lambda x: 1 if any(brand in str(x).lower() for brand in premium_brands) else 0
        )
        
        # 2. Has Dedicated GPU
        df['Has_GPU'] = df['Graphics_Card'].notna().astype(int)
        df['Has_Gaming_GPU'] = df['Graphics_Card'].apply(
            lambda x: 1 if pd.notna(x) and any(gpu in str(x).upper() for gpu in ['RTX', 'GTX', 'RADEON RX']) else 0
        )
        
        # 3. Storage per GB value (SSD is more valuable)
        storage_multiplier = {
            'SSD': 1.5,
            'NVMe': 1.8,
            'HDD': 1.0,
            'Hybrid': 1.2
        }
        df['Storage_Value'] = df.apply(
            lambda row: row['Storage_Capacity_GB'] * storage_multiplier.get(row['Storage_Type'], 1.0),
            axis=1
        )
        
        # 4. Age depreciation factor (exponential decay)
        df['Depreciation_Factor'] = np.exp(-0.15 * df['Age_Years'])
        
        # 5. Condition score
        condition_scores = {
            'excellent': 1.0,
            'good': 0.75,
            'fair': 0.50,
            'poor': 0.30
        }
        df['Condition_Score'] = df['Condition_Rating'].map(condition_scores)
        
        # 6. RAM efficiency (log scale, as RAM impact diminishes)
        df['RAM_Score'] = np.log1p(df['RAM_GB'])
        
        # 7. Device age category
        df['Age_Category'] = pd.cut(
            df['Age_Years'], 
            bins=[0, 1, 3, 5, 100],
            labels=['new', 'recent', 'old', 'very_old']
        )
        
        # 8. Performance tier based on RAM + Storage
        df['Performance_Score'] = (
            df['RAM_GB'] / 32 * 0.4 +  # RAM contribution
            df['Storage_Value'] / 1000 * 0.3 +  # Storage contribution
            df['Has_Gaming_GPU'] * 0.3  # GPU contribution
        )
        
        return df
    
    def encode_categorical(self, df: pd.DataFrame, fit: bool = True) -> pd.DataFrame:
        """Encode categorical variables."""
        df = df.copy()
        categorical_cols = ['Device_Type', 'Brand', 'Storage_Type', 'Condition_Rating', 'Age_Category']
        
        for col in categorical_cols:
            if col not in df.columns:
                continue
                
            if fit:
                le = LabelEncoder()
                df[f'{col}_Encoded'] = le.fit_transform(df[col].astype(str))
                self.label_encoders[col] = le
            else:
                if col not in self.label_encoders:
                    logger.warning(f"LabelEncoder for {col} not found, skipping")
                    continue
                le = self.label_encoders[col]
                # Handle unseen labels
                df[f'{col}_Encoded'] = df[col].apply(
                    lambda x: le.transform([str(x)])[0] if str(x) in le.classes_ else -1
                )
        
        return df
    
    def get_feature_columns(self) -> list:
        """Return list of feature columns for model."""
        return [
            'Device_Type_Encoded',
            'Brand_Encoded',
            'RAM_GB',
            'Storage_Type_Encoded',
            'Storage_Capacity_GB',
            'Age_Years',
            'Condition_Rating_Encoded',
            'Age_Category_Encoded',
            'Is_Premium_Brand',
            'Has_GPU',
            'Has_Gaming_GPU',
            'Storage_Value',
            'Depreciation_Factor',
            'Condition_Score',
            'RAM_Score',
            'Performance_Score',
            'Screen_Size_Inches'
        ]
    
    def prepare_features(self, df: pd.DataFrame, fit: bool = True) -> Tuple[np.ndarray, pd.DataFrame]:
        """Complete feature preparation pipeline."""
        # Extract features
        df = self.extract_features(df)
        
        # Encode categorical
        df = self.encode_categorical(df, fit=fit)
        
        # Get feature columns
        feature_cols = self.get_feature_columns()
        
        # Select only available columns
        available_cols = [col for col in feature_cols if col in df.columns]
        if len(available_cols) < len(feature_cols):
            missing = set(feature_cols) - set(available_cols)
            logger.warning(f"Missing feature columns: {missing}")
        
        X = df[available_cols]
        
        # Scale features
        if fit:
            X_scaled = self.scaler.fit_transform(X)
            self.fitted = True
        else:
            if not self.fitted:
                raise ValueError("Preprocessor must be fitted before transform")
            X_scaled = self.scaler.transform(X)
        
        return X_scaled, df
    
    def save(self, path: str):
        """Save preprocessor to file."""
        joblib.dump(self, path)
        logger.info(f"Preprocessor saved to {path}")
    
    @classmethod
    def load(cls, path: str):
        """Load preprocessor from file."""
        preprocessor = joblib.load(path)
        logger.info(f"Preprocessor loaded from {path}")
        return preprocessor

