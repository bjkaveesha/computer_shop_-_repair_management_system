-- ============================================
-- COMPLETE MIGRATION: ML PRICE PREDICTION + RAG CHATBOT
-- Database: Computer_shop
-- Date: 2025-11-19
-- ============================================

USE Computer_shop;

-- =============================================
-- PART 1: PRICE PREDICTION TABLES
-- =============================================

-- 1. Main price predictions table
CREATE TABLE IF NOT EXISTS price_predictions (
    Prediction_ID INT PRIMARY KEY AUTO_INCREMENT,
    Customer_Id INT,
    
    -- Device Info
    Device_Type ENUM('laptop', 'desktop', 'workstation', 'gaming_pc') NOT NULL,
    Brand VARCHAR(100) NOT NULL,
    Model VARCHAR(255),
    
    -- Hardware Specs
    Processor VARCHAR(255),
    RAM_GB INT NOT NULL,
    Storage_Type ENUM('HDD', 'SSD', 'NVMe', 'Hybrid') NOT NULL,
    Storage_Capacity_GB INT NOT NULL,
    Graphics_Card VARCHAR(255),
    Screen_Size_Inches DECIMAL(4,2),
    Operating_System VARCHAR(100),
    
    -- Condition
    Age_Years DECIMAL(4,2) NOT NULL,
    Condition_Rating ENUM('excellent', 'good', 'fair', 'poor') NOT NULL,
    
    -- ML Results
    Predicted_Price DECIMAL(10,2),
    Price_Range_Min DECIMAL(10,2),
    Price_Range_Max DECIMAL(10,2),
    Confidence_Score DECIMAL(5,4),
    Model_Version VARCHAR(50),
    
    -- Status
    Status ENUM('pending', 'completed', 'expired') DEFAULT 'pending',
    
    -- Source tracking
    Created_Via ENUM('web_form', 'chatbot', 'api', 'admin') DEFAULT 'web_form',
    Chat_Session_ID INT,
    
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (Customer_Id) REFERENCES customer(customer_Id) ON DELETE SET NULL,
    
    INDEX idx_device_type (Device_Type),
    INDEX idx_brand (Brand),
    INDEX idx_created_via (Created_Via),
    INDEX idx_chat_session (Chat_Session_ID)
);

-- 2. Enhance product table with specifications
ALTER TABLE product
ADD COLUMN IF NOT EXISTS Device_Type ENUM('laptop', 'desktop', 'component', 'accessory', 'other') AFTER Brand,
ADD COLUMN IF NOT EXISTS Processor VARCHAR(255) AFTER Device_Type,
ADD COLUMN IF NOT EXISTS RAM_GB INT AFTER Processor,
ADD COLUMN IF NOT EXISTS Storage_Type ENUM('HDD', 'SSD', 'NVMe', 'Hybrid', 'None') AFTER RAM_GB,
ADD COLUMN IF NOT EXISTS Storage_Capacity_GB INT AFTER Storage_Type,
ADD COLUMN IF NOT EXISTS Graphics_Card VARCHAR(255) AFTER Storage_Capacity_GB,
ADD COLUMN IF NOT EXISTS Screen_Size DECIMAL(4,2) AFTER Graphics_Card,
ADD COLUMN IF NOT EXISTS Operating_System VARCHAR(100) AFTER Screen_Size,
ADD COLUMN IF NOT EXISTS Specifications JSON AFTER Description;

-- =============================================
-- PART 2: AI CHATBOT CORE TABLES
-- =============================================

-- 3. Chat Sessions
CREATE TABLE IF NOT EXISTS chat_sessions (
    Session_ID INT PRIMARY KEY AUTO_INCREMENT,
    Session_UUID VARCHAR(36) UNIQUE NOT NULL,
    Customer_Id INT,
    
    Session_Title VARCHAR(255),
    Session_Type ENUM('general', 'price_inquiry', 'product_search', 'support', 'mixed') DEFAULT 'general',
    
    Is_Active BOOLEAN DEFAULT TRUE,
    Last_Activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    Message_Count INT DEFAULT 0,
    Total_Tokens_Used INT DEFAULT 0,
    
    User_Agent TEXT,
    IP_Address VARCHAR(45),
    
    Started_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Ended_At TIMESTAMP NULL,
    
    FOREIGN KEY (Customer_Id) REFERENCES customer(customer_Id) ON DELETE SET NULL,
    
    INDEX idx_customer (Customer_Id),
    INDEX idx_active (Is_Active),
    INDEX idx_session_type (Session_Type)
);

-- 4. Chat Messages
CREATE TABLE IF NOT EXISTS chat_messages (
    Message_ID INT PRIMARY KEY AUTO_INCREMENT,
    Session_ID INT NOT NULL,
    
    Role ENUM('user', 'assistant', 'system') NOT NULL,
    Content TEXT NOT NULL,
    Content_Type ENUM('text', 'json', 'markdown') DEFAULT 'text',
    
    Retrieved_Documents JSON,
    Context_Used TEXT,
    
    Model_Used VARCHAR(100),
    Tokens_Used INT,
    Prompt_Tokens INT,
    Completion_Tokens INT,
    
    Action_Type ENUM('none', 'price_prediction', 'product_search', 'order_inquiry', 'repair_status') DEFAULT 'none',
    Action_Data JSON,
    Action_Result JSON,
    
    User_Rating INT CHECK (User_Rating >= 1 AND User_Rating <= 5),
    Was_Helpful BOOLEAN,
    
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (Session_ID) REFERENCES chat_sessions(Session_ID) ON DELETE CASCADE,
    
    INDEX idx_session (Session_ID),
    INDEX idx_role (Role),
    INDEX idx_action_type (Action_Type)
);

-- Now add the foreign key constraint from price_predictions to chat_sessions
ALTER TABLE price_predictions
ADD CONSTRAINT fk_price_pred_chat_session 
FOREIGN KEY (Chat_Session_ID) REFERENCES chat_sessions(Session_ID) ON DELETE SET NULL;

-- =============================================
-- PART 3: RAG TABLES
-- =============================================

-- 5. Knowledge Base Documents
CREATE TABLE IF NOT EXISTS knowledge_base_documents (
    Document_ID INT PRIMARY KEY AUTO_INCREMENT,
    
    Title VARCHAR(500) NOT NULL,
    Content LONGTEXT NOT NULL,
    Content_Type ENUM('product_info', 'faq', 'policy', 'technical_spec', 'price_guide', 'tutorial', 'other') NOT NULL,
    
    Source_Type ENUM('manual', 'product_db', 'website', 'api', 'uploaded') DEFAULT 'manual',
    Source_URL VARCHAR(1000),
    Source_Reference VARCHAR(255),
    
    Language VARCHAR(10) DEFAULT 'en',
    Word_Count INT,
    
    Is_Active BOOLEAN DEFAULT TRUE,
    Is_Public BOOLEAN DEFAULT TRUE,
    
    Keywords TEXT,
    Summary TEXT,
    
    Applies_To_Category VARCHAR(255),
    Applies_To_Brand VARCHAR(100),
    Applies_To_Product_ID INT,
    
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    Last_Used_At TIMESTAMP,
    
    Usage_Count INT DEFAULT 0,
    Average_Relevance_Score DECIMAL(5,4),
    
    FOREIGN KEY (Applies_To_Product_ID) REFERENCES product(Product_Id) ON DELETE SET NULL,
    
    INDEX idx_content_type (Content_Type),
    INDEX idx_active (Is_Active),
    FULLTEXT INDEX idx_fulltext_search (Title, Content, Keywords)
);

-- 6. Document Chunks
CREATE TABLE IF NOT EXISTS document_chunks (
    Chunk_ID INT PRIMARY KEY AUTO_INCREMENT,
    Document_ID INT NOT NULL,
    
    Chunk_Text TEXT NOT NULL,
    Chunk_Index INT NOT NULL,
    Chunk_Type ENUM('paragraph', 'heading', 'list', 'table') DEFAULT 'paragraph',
    
    Word_Count INT,
    Has_Embedding BOOLEAN DEFAULT FALSE,
    
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (Document_ID) REFERENCES knowledge_base_documents(Document_ID) ON DELETE CASCADE,
    
    INDEX idx_document (Document_ID),
    FULLTEXT INDEX idx_chunk_search (Chunk_Text)
);

-- 7. Vector Embeddings
CREATE TABLE IF NOT EXISTS vector_embeddings (
    Embedding_ID INT PRIMARY KEY AUTO_INCREMENT,
    
    Source_Type ENUM('document', 'chunk', 'product', 'message') NOT NULL,
    Source_ID INT NOT NULL,
    
    Model_Used VARCHAR(100),
    Embedding_Dimensions INT,
    
    Embedding_Vector JSON,
    
    External_Vector_ID VARCHAR(255),
    Vector_DB_Name VARCHAR(100),
    
    Metadata JSON,
    
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_source (Source_Type, Source_ID),
    INDEX idx_external (External_Vector_ID)
);

-- 8. RAG Retrieval Logs
CREATE TABLE IF NOT EXISTS rag_retrieval_logs (
    Log_ID INT PRIMARY KEY AUTO_INCREMENT,
    Message_ID INT,
    Session_ID INT,
    
    User_Query TEXT NOT NULL,
    Retrieval_Method ENUM('semantic', 'keyword', 'hybrid', 'sql') NOT NULL,
    
    Documents_Retrieved JSON,
    Top_K INT,
    Average_Similarity_Score DECIMAL(5,4),
    
    Retrieval_Time_Ms INT,
    Was_Answer_Accurate BOOLEAN,
    
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (Message_ID) REFERENCES chat_messages(Message_ID) ON DELETE CASCADE,
    FOREIGN KEY (Session_ID) REFERENCES chat_sessions(Session_ID) ON DELETE CASCADE,
    
    INDEX idx_session (Session_ID)
);

-- =============================================
-- PART 4: CHATBOT INTELLIGENCE
-- =============================================

-- 9. Common Q&A Pairs
CREATE TABLE IF NOT EXISTS chatbot_qa_pairs (
    QA_ID INT PRIMARY KEY AUTO_INCREMENT,
    
    Question_Text TEXT NOT NULL,
    Question_Variations JSON,
    Answer_Text TEXT NOT NULL,
    
    Category VARCHAR(100),
    Tags JSON,
    
    Is_Active BOOLEAN DEFAULT TRUE,
    Times_Used INT DEFAULT 0,
    Average_Rating DECIMAL(3,2),
    
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_category (Category),
    FULLTEXT INDEX idx_question_search (Question_Text)
);

-- 10. Chatbot Intents
CREATE TABLE IF NOT EXISTS chatbot_intents (
    Intent_ID INT PRIMARY KEY AUTO_INCREMENT,
    
    Intent_Name VARCHAR(100) UNIQUE NOT NULL,
    Intent_Description TEXT,
    
    Trigger_Keywords JSON,
    Example_Phrases JSON,
    
    Action_Type ENUM('api_call', 'database_query', 'external_service', 'form_fill') NOT NULL,
    Action_Endpoint VARCHAR(500),
    Action_Parameters JSON,
    
    Response_Template TEXT,
    Success_Message TEXT,
    Error_Message TEXT,
    
    Is_Active BOOLEAN DEFAULT TRUE,
    Times_Triggered INT DEFAULT 0,
    
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_intent_name (Intent_Name)
);

-- 11. API Usage Logs
CREATE TABLE IF NOT EXISTS api_usage_logs (
    Log_ID INT PRIMARY KEY AUTO_INCREMENT,
    
    API_Provider ENUM('openai', 'pinecone', 'other') NOT NULL,
    Model_Used VARCHAR(100),
    
    Request_Type ENUM('chat', 'embedding', 'completion') NOT NULL,
    Total_Tokens INT,
    Total_Cost DECIMAL(10,6),
    
    Session_ID INT,
    Customer_Id INT,
    
    Response_Time_Ms INT,
    Status_Code INT,
    
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_provider (API_Provider),
    INDEX idx_created_at (Created_At)
);

-- =============================================
-- PART 5: TEST DATA (Safe to run)
-- =============================================

-- First, check if test customer exists, if not create one
INSERT IGNORE INTO customer (Name, Address, Contact_number, email, UserName, Password)
VALUES 
('Test Customer', '123 Test Street', '0771234567', 'test@example.com', 'test_user', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'),
('Chat Bot Tester', '456 Bot Avenue', '0779876543', 'chatbot@example.com', 'chatbot_tester', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');

-- Get the first customer ID (will use this for tests)
SET @test_customer_id = (SELECT customer_Id FROM customer LIMIT 1);

-- Create a test chat session
INSERT INTO chat_sessions (Session_UUID, Customer_Id, Session_Title, Session_Type)
VALUES (UUID(), @test_customer_id, 'Test Chat Session', 'price_inquiry');

SET @test_session_id = LAST_INSERT_ID();

-- Create a test chat message
INSERT INTO chat_messages (Session_ID, Role, Content, Model_Used)
VALUES (@test_session_id, 'user', 'I want to know the price of my Dell laptop', 'gpt-4');

SET @test_message_id = LAST_INSERT_ID();

-- Now we can safely create a price prediction linked to real IDs
INSERT INTO price_predictions (
    Customer_Id, Device_Type, Brand, Model, RAM_GB, Storage_Type, 
    Storage_Capacity_GB, Age_Years, Condition_Rating,
    Processor, Graphics_Card, Screen_Size_Inches, Operating_System,
    Created_Via, Chat_Session_ID, Status
) VALUES (
    @test_customer_id, 'laptop', 'Dell', 'Inspiron 15', 16, 'SSD', 
    512, 2.0, 'good',
    'Intel Core i7-10th Gen', 'NVIDIA GTX 1650', 15.6, 'Windows 11',
    'chatbot', @test_session_id, 'pending'
);

-- Update the message with the prediction action
UPDATE chat_messages 
SET Action_Type = 'price_prediction',
    Action_Data = JSON_OBJECT('prediction_id', LAST_INSERT_ID()),
    Action_Result = JSON_OBJECT('predicted_price', 45000, 'status', 'pending')
WHERE Message_ID = @test_message_id;

-- Add some knowledge base documents for RAG
INSERT INTO knowledge_base_documents (Title, Content, Content_Type, Source_Type, Is_Public, Keywords)
VALUES 
('Laptop Price Factors', 
 'The price of a laptop depends on several key factors: processor speed and generation, RAM capacity (8GB, 16GB, 32GB), storage type (HDD vs SSD), graphics card (integrated vs dedicated), screen size, brand reputation, and condition. Dell and HP laptops are generally mid-range, while Apple MacBooks command premium prices. Age significantly affects value - laptops depreciate 15-20% per year.',
 'price_guide', 'manual', TRUE, 'laptop,price,factors,processor,RAM,storage,depreciation'),

('Understanding Laptop Conditions',
 'Laptop condition ratings: EXCELLENT - Like new, no scratches, battery 90%+. GOOD - Minor wear, fully functional, battery 70-90%. FAIR - Visible wear, all features work, battery 50-70%. POOR - Significant wear, possible issues, battery <50%.',
 'price_guide', 'manual', TRUE, 'condition,rating,laptop,battery,excellent,good,fair,poor'),

('Popular Laptop Brands in Sri Lanka',
 'Most popular laptop brands: Dell (reliable, good service), HP (affordable, wide range), Lenovo (business-focused, durable), Asus (gaming, performance), Acer (budget-friendly), Apple (premium, creative work). Availability and pricing vary by model and specifications.',
 'product_info', 'manual', TRUE, 'brands,dell,hp,lenovo,asus,acer,apple,sri lanka');

-- Add some common Q&A pairs
INSERT INTO chatbot_qa_pairs (Question_Text, Question_Variations, Answer_Text, Category, Is_Active)
VALUES 
('How do you calculate laptop prices?',
 JSON_ARRAY('How is laptop price calculated?', 'What factors affect laptop price?', 'How to determine laptop value?'),
 'We calculate laptop prices based on: 1) Brand and model, 2) Processor type and generation, 3) RAM capacity, 4) Storage type and size, 5) Graphics card, 6) Age and depreciation, 7) Physical condition. Our ML model analyzes thousands of market data points to give you accurate estimates.',
 'price_prediction', TRUE),

('What information do I need for price prediction?',
 JSON_ARRAY('What details are needed?', 'What specs should I provide?', 'What do I need to tell you?'),
 'To predict your laptop price, I need: Brand (Dell, HP, etc.), RAM (in GB), Storage type (HDD/SSD) and capacity, Age (in years), and Condition (excellent/good/fair/poor). Optional but helpful: Processor model, Graphics card, Screen size.',
 'price_prediction', TRUE),

('How accurate are your predictions?',
 JSON_ARRAY('Are predictions reliable?', 'Can I trust the estimate?', 'How good is the accuracy?'),
 'Our ML model achieves 85-90% accuracy within 15% of actual market prices. Accuracy improves as we collect more local market data. Predictions include a price range to account for market variations.',
 'general', TRUE);

-- Add chatbot intents
INSERT INTO chatbot_intents (Intent_Name, Intent_Description, Trigger_Keywords, Example_Phrases, Action_Type, Action_Endpoint, Response_Template, Is_Active)
VALUES 
('price_prediction',
 'User wants to predict laptop/desktop price',
 JSON_ARRAY('price', 'value', 'worth', 'cost', 'predict', 'estimate', 'valuation'),
 JSON_ARRAY('How much is my laptop worth?', 'Predict my laptop price', 'What is the value of my Dell laptop?'),
 'api_call',
 '/api/price-predictions',
 'I can help you predict your device price! I''ll need some information about your {device_type}. Let''s start with the brand - is it Dell, HP, Lenovo, or another brand?',
 TRUE),

('product_search',
 'User wants to find products',
 JSON_ARRAY('search', 'find', 'looking for', 'need', 'buy', 'purchase', 'show me'),
 JSON_ARRAY('Show me laptops', 'I''m looking for a gaming laptop', 'What Dell products do you have?'),
 'database_query',
 '/api/products/search',
 'I''ll help you find the perfect product. What specifications are you looking for?',
 TRUE);

-- =============================================
-- VERIFICATION QUERIES
-- =============================================

-- Show what was created
SELECT 'Created Tables:' as Info;
SELECT TABLE_NAME FROM information_schema.TABLES 
WHERE TABLE_SCHEMA = 'Computer_shop' 
AND TABLE_NAME IN ('price_predictions', 'chat_sessions', 'chat_messages', 'knowledge_base_documents', 'document_chunks', 'vector_embeddings');

SELECT 'Test Data Summary:' as Info;
SELECT 
    (SELECT COUNT(*) FROM price_predictions) as Total_Predictions,
    (SELECT COUNT(*) FROM chat_sessions) as Total_Sessions,
    (SELECT COUNT(*) FROM chat_messages) as Total_Messages,
    (SELECT COUNT(*) FROM knowledge_base_documents) as Total_KB_Docs,
    (SELECT COUNT(*) FROM chatbot_qa_pairs) as Total_QA_Pairs,
    (SELECT COUNT(*) FROM chatbot_intents) as Total_Intents;

-- ✅ MIGRATION COMPLETE!
SELECT '✅ Database migration completed successfully!' as Status;







