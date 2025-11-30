"""Train ML price prediction model."""
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split, cross_val_score
import xgboost as xgb
import joblib
import logging
from datetime import datetime
import json

from config import config
from database import db
from preprocess import DataPreprocessor

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class ModelTrainer:
    """Train price prediction model."""
    
    def __init__(self):
        self.db = db
        self.preprocessor = DataPreprocessor()
        self.model = None
        self.metrics = {}
    
    def load_training_data(self) -> pd.DataFrame:
        """Load training data from database and external sources."""
        logger.info("Loading training data...")
        
        data_frames = []
        
        # 1. Load historical predictions
        df_predictions = self.db.fetch_historical_predictions()
        if not df_predictions.empty:
            df_predictions['data_source'] = 'internal'
            df_predictions['sample_weight'] = 1.0  # Higher weight for actual data
            data_frames.append(df_predictions)
            logger.info(f"Loaded {len(df_predictions)} internal predictions")
        
        # 2. Load products with specs (can be used as training data)
        df_products = self.db.fetch_products_with_specs()
        if not df_products.empty:
            # Convert products to prediction format
            df_products = df_products.rename(columns={
                'Screen_Size': 'Screen_Size_Inches',
                'Price': 'Predicted_Price'
            })
            df_products['Age_Years'] = 0.5  # Assume new/recent
            df_products['Condition_Rating'] = 'excellent'
            df_products['data_source'] = 'products'
            df_products['sample_weight'] = 0.7  # Lower weight
            data_frames.append(df_products)
            logger.info(f"Loaded {len(df_products)} product records")
        
        # 3. Load external data if available
        external_path = config.DATA_DIR / "processed" / "adapted_training_data.csv"
        if external_path.exists():
            df_external = pd.read_csv(external_path)
            df_external['data_source'] = 'external'
            df_external['sample_weight'] = 0.5  # Lowest weight (different market)
            data_frames.append(df_external)
            logger.info(f"Loaded {len(df_external)} external records")
        
        # Combine all data
        if not data_frames:
            raise ValueError("No training data available!")
        
        df_combined = pd.concat(data_frames, ignore_index=True)
        
        # Basic cleaning
        df_combined = df_combined.dropna(subset=['Predicted_Price'])
        df_combined = df_combined[df_combined['Predicted_Price'] > 0]
        
        logger.info(f"Total training samples: {len(df_combined)}")
        logger.info(f"Data sources: {df_combined['data_source'].value_counts().to_dict()}")
        
        return df_combined
    
    def train(self, save_model: bool = True):
        """Train the model."""
        # Load data
        df = self.load_training_data()
        
        if len(df) < 20:
            logger.warning("Limited training data! Model may not be accurate.")
            logger.warning("Recommendation: Collect at least 100+ samples")
        
        # Prepare features
        logger.info("Preprocessing data...")
        X, df_processed = self.preprocessor.prepare_features(df, fit=True)
        y = df['Predicted_Price'].values
        sample_weights = df.get('sample_weight', pd.Series([1.0] * len(df))).values
        
        # Split data
        X_train, X_test, y_train, y_test, w_train, w_test = train_test_split(
            X, y, sample_weights, test_size=0.2, random_state=42
        )
        
        # Train model
        logger.info("Training XGBoost model...")
        self.model = xgb.XGBRegressor(
            n_estimators=300,
            learning_rate=0.05,
            max_depth=6,
            min_child_weight=1,
            subsample=0.8,
            colsample_bytree=0.8,
            gamma=0,
            reg_alpha=0,
            reg_lambda=1,
            random_state=42,
            n_jobs=-1
        )
        
        self.model.fit(
            X_train, y_train,
            sample_weight=w_train,
            eval_set=[(X_test, y_test)],
            verbose=False
        )
        
        # Evaluate
        logger.info("Evaluating model...")
        self._evaluate_model(X_train, X_test, y_train, y_test)
        
        # Save if requested
        if save_model:
            self.save_model()
        
        return self.model
    
    def _evaluate_model(self, X_train, X_test, y_train, y_test):
        """Evaluate model performance."""
        from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
        
        y_pred_train = self.model.predict(X_train)
        y_pred_test = self.model.predict(X_test)
        
        # Calculate metrics
        train_mae = mean_absolute_error(y_train, y_pred_train)
        test_mae = mean_absolute_error(y_test, y_pred_test)
        train_rmse = np.sqrt(mean_squared_error(y_train, y_pred_train))
        test_rmse = np.sqrt(mean_squared_error(y_test, y_pred_test))
        train_r2 = r2_score(y_train, y_pred_train)
        test_r2 = r2_score(y_test, y_pred_test)
        
        # Store metrics
        self.metrics = {
            'train_mae': float(train_mae),
            'test_mae': float(test_mae),
            'train_rmse': float(train_rmse),
            'test_rmse': float(test_rmse),
            'train_r2': float(train_r2),
            'test_r2': float(test_r2),
            'training_samples': len(X_train),
            'test_samples': len(X_test),
            'trained_at': datetime.now().isoformat(),
            'model_version': config.MODEL_VERSION
        }
        
        # Print results
        print(f"\n{'='*60}")
        print("Model Performance:")
        print(f"{'='*60}")
        print(f"Train MAE: LKR {train_mae:,.2f}")
        print(f"Test MAE:  LKR {test_mae:,.2f}")
        print(f"Train RMSE: LKR {train_rmse:,.2f}")
        print(f"Test RMSE:  LKR {test_rmse:,.2f}")
        print(f"Train R²: {train_r2:.4f}")
        print(f"Test R²:  {test_r2:.4f}")
        print(f"{'='*60}\n")
        
        # Feature importance
        self._show_feature_importance()
    
    def _show_feature_importance(self):
        """Display feature importance."""
        feature_names = self.preprocessor.get_feature_columns()
        importances = self.model.feature_importances_
        
        # Create DataFrame
        importance_df = pd.DataFrame({
            'feature': feature_names,
            'importance': importances
        }).sort_values('importance', ascending=False)
        
        print("Top 10 Most Important Features:")
        print(importance_df.head(10).to_string(index=False))
        print()
    
    def save_model(self):
        """Save model and preprocessor."""
        # Save model
        model_path = config.MODEL_PATH
        joblib.dump(self.model, model_path)
        logger.info(f"Model saved to {model_path}")
        
        # Save preprocessor
        preprocessor_path = config.PREPROCESSOR_PATH
        self.preprocessor.save(preprocessor_path)
        
        # Save metrics
        metrics_path = config.MODEL_DIR / "metrics.json"
        with open(metrics_path, 'w') as f:
            json.dump(self.metrics, f, indent=2)
        logger.info(f"Metrics saved to {metrics_path}")
        
        logger.info("✅ Model training and saving completed!")

def main():
    """Main training function."""
    logger.info("Starting model training...")
    
    trainer = ModelTrainer()
    model = trainer.train(save_model=True)
    
    logger.info("Training completed successfully!")

if __name__ == '__main__':
    main()

