"""Price prediction ML model."""
import numpy as np
import pandas as pd
from typing import Dict, Any, Tuple
import logging
import joblib

from preprocess import DataPreprocessor

logger = logging.getLogger(__name__)

class SimplePricePredictor:
    """Rule-based price predictor (used when ML model not trained yet)."""
    
    # Base prices by brand and device type (in LKR)
    BRAND_BASE_PRICES = {
        'apple': {'laptop': 180000, 'desktop': 200000},
        'dell': {'laptop': 70000, 'desktop': 55000},
        'hp': {'laptop': 65000, 'desktop': 50000},
        'lenovo': {'laptop': 68000, 'desktop': 52000},
        'asus': {'laptop': 72000, 'desktop': 58000},
        'acer': {'laptop': 55000, 'desktop': 45000},
        'msi': {'laptop': 120000, 'desktop': 100000},
        'alienware': {'laptop': 180000, 'desktop': 160000},
        'custom': {'laptop': 50000, 'desktop': 45000},
    }
    
    CONDITION_MULTIPLIERS = {
        'excellent': 1.0,
        'good': 0.75,
        'fair': 0.50,
        'poor': 0.30,
    }
    
    DEPRECIATION_RATE = 0.15  # 15% per year
    
    def predict(self, device_specs: Dict[str, Any]) -> Dict[str, float]:
        """Predict price using rule-based logic."""
        device_type = device_specs.get('Device_Type', 'laptop').lower()
        brand = device_specs.get('Brand', 'custom').lower()
        
        # Get base price
        brand_prices = self.BRAND_BASE_PRICES.get(brand, self.BRAND_BASE_PRICES['custom'])
        base_price = brand_prices.get(device_type, brand_prices['laptop'])
        
        # RAM adjustment
        ram_gb = device_specs.get('RAM_GB', 8)
        ram_adjustment = ram_gb * 2000  # LKR 2000 per GB
        
        # Storage adjustment
        storage_type = device_specs.get('Storage_Type', 'HDD')
        storage_capacity = device_specs.get('Storage_Capacity_GB', 512)
        
        storage_multipliers = {'NVMe': 20, 'SSD': 15, 'Hybrid': 10, 'HDD': 5}
        storage_adjustment = storage_capacity * storage_multipliers.get(storage_type, 10)
        
        # Graphics card bonus
        graphics_bonus = 0
        graphics_card = device_specs.get('Graphics_Card', '')
        if graphics_card:
            gpu_lower = str(graphics_card).lower()
            if 'rtx' in gpu_lower or 'radeon rx' in gpu_lower:
                graphics_bonus = 35000
            elif 'gtx' in gpu_lower or 'nvidia' in gpu_lower:
                graphics_bonus = 20000
        
        # Age depreciation
        age_years = device_specs.get('Age_Years', 0)
        depreciation = (1 - self.DEPRECIATION_RATE) ** age_years
        
        # Condition
        condition = device_specs.get('Condition_Rating', 'good').lower()
        condition_mult = self.CONDITION_MULTIPLIERS.get(condition, 0.75)
        
        # Calculate final price
        raw_price = (base_price + ram_adjustment + storage_adjustment + graphics_bonus) * depreciation * condition_mult
        predicted_price = max(10000, round(raw_price, -2))  # Min 10k LKR
        
        # Price range (±15%)
        price_range_min = round(predicted_price * 0.85, -2)
        price_range_max = round(predicted_price * 1.15, -2)
        
        return {
            'predicted_price': float(predicted_price),
            'price_range_min': float(price_range_min),
            'price_range_max': float(price_range_max),
            'confidence_score': 0.7  # Lower confidence for rule-based
        }


class MLPricePredictor:
    """ML-based price predictor."""
    
    def __init__(self, model_path: str, preprocessor_path: str):
        """Initialize with trained model and preprocessor."""
        try:
            self.model = joblib.load(model_path)
            self.preprocessor = DataPreprocessor.load(preprocessor_path)
            self.is_ml_model = True
            logger.info("ML model loaded successfully")
        except Exception as e:
            logger.warning(f"Could not load ML model: {e}. Using rule-based fallback.")
            self.fallback_predictor = SimplePricePredictor()
            self.is_ml_model = False
    
    def predict(self, device_specs: Dict[str, Any]) -> Dict[str, float]:
        """Predict price for a device."""
        if not self.is_ml_model:
            return self.fallback_predictor.predict(device_specs)
        
        # Convert to DataFrame
        df = pd.DataFrame([device_specs])
        
        # Preprocess
        try:
            X_scaled, df_processed = self.preprocessor.prepare_features(df, fit=False)
        except Exception as e:
            logger.error(f"Preprocessing error: {e}")
            return self.fallback_predictor.predict(device_specs)
        
        # Predict
        try:
            predicted_price = self.model.predict(X_scaled)[0]
            
            # Calculate confidence interval
            if hasattr(self.model, 'estimators_'):
                # For ensemble models
                predictions = np.array([
                    estimator.predict(X_scaled)[0] 
                    for estimator in self.model.estimators_[:50]  # Sample 50 trees
                ])
                std_dev = predictions.std()
                confidence_margin = std_dev * 1.96  # 95% CI
                confidence_score = min(0.95, 1.0 - (std_dev / predicted_price))
            else:
                # Default confidence
                confidence_margin = predicted_price * 0.15
                confidence_score = 0.85
            
            price_min = max(10000, predicted_price - confidence_margin)
            price_max = predicted_price + confidence_margin
            
            return {
                'predicted_price': round(float(predicted_price), 2),
                'price_range_min': round(float(price_min), 2),
                'price_range_max': round(float(price_max), 2),
                'confidence_score': round(float(confidence_score), 4)
            }
            
        except Exception as e:
            logger.error(f"Prediction error: {e}")
            return self.fallback_predictor.predict(device_specs)
    
    def batch_predict(self, devices_list: list) -> list:
        """Predict prices for multiple devices."""
        results = []
        for device in devices_list:
            try:
                result = self.predict(device)
                results.append(result)
            except Exception as e:
                logger.error(f"Batch prediction error: {e}")
                results.append({'error': str(e)})
        return results

