#!/bin/bash
# Setup script for ML Price Prediction Service

set -e  # Exit on error

echo "🚀 Setting up ML Price Prediction Service..."
echo ""

# Get the directory where the script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Step 1: Check Python version
echo "📋 Checking Python version..."
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}❌ Python 3 not found. Please install Python 3.8+${NC}"
    exit 1
fi

PYTHON_VERSION=$(python3 --version | cut -d' ' -f2)
echo -e "${GREEN}✓${NC} Python $PYTHON_VERSION found"
echo ""

# Step 2: Create virtual environment
echo "🐍 Creating virtual environment..."
if [ ! -d "venv" ]; then
    python3 -m venv venv
    echo -e "${GREEN}✓${NC} Virtual environment created"
else
    echo -e "${YELLOW}⚠${NC}  Virtual environment already exists"
fi
echo ""

# Step 3: Activate virtual environment
echo "🔄 Activating virtual environment..."
source venv/bin/activate
echo -e "${GREEN}✓${NC} Virtual environment activated"
echo ""

# Step 4: Upgrade pip
echo "📦 Upgrading pip..."
pip install --upgrade pip > /dev/null 2>&1
echo -e "${GREEN}✓${NC} pip upgraded"
echo ""

# Step 5: Install dependencies
echo "📚 Installing dependencies..."
pip install -r requirements.txt
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓${NC} Dependencies installed successfully"
else
    echo -e "${RED}❌ Failed to install dependencies${NC}"
    exit 1
fi
echo ""

# Step 6: Create .env file if not exists
echo "⚙️  Setting up configuration..."
if [ ! -f ".env" ]; then
    cp .env.example .env
    echo -e "${YELLOW}⚠${NC}  Created .env file from .env.example"
    echo -e "${YELLOW}⚠${NC}  Please edit .env and add your database credentials and OpenAI API key!"
else
    echo -e "${GREEN}✓${NC} .env file already exists"
fi
echo ""

# Step 7: Create necessary directories
echo "📁 Creating directories..."
mkdir -p models data/external data/processed logs notebooks
echo -e "${GREEN}✓${NC} Directories created"
echo ""

# Step 8: Test database connection
echo "🔍 Testing database connection..."
python3 -c "from src.database import db; print('Database connection: OK')" 2>/dev/null
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓${NC} Database connection successful"
else
    echo -e "${YELLOW}⚠${NC}  Database connection failed. Please check your .env configuration"
fi
echo ""

# Step 9: Check if model exists
echo "🤖 Checking for trained model..."
if [ -f "models/price_predictor.pkl" ]; then
    echo -e "${GREEN}✓${NC} Trained model found"
else
    echo -e "${YELLOW}⚠${NC}  No trained model found. Run 'python src/train.py' to train"
fi
echo ""

# Summary
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo -e "${GREEN}✅ Setup completed!${NC}"
echo ""
echo "Next steps:"
echo ""
echo "1. Configure your environment:"
echo "   nano .env"
echo ""
echo "2. (Optional) Train the model with your data:"
echo "   python src/train.py"
echo ""
echo "3. Start the ML service:"
echo "   python src/app.py"
echo ""
echo "   Or with uvicorn:"
echo "   uvicorn src.app:app --reload --host 0.0.0.0 --port 5000"
echo ""
echo "4. Test the API:"
echo "   curl http://localhost:5000/health"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"







