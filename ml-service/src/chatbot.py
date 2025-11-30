"""AI Chatbot with RAG (Retrieval-Augmented Generation)."""
import openai
from openai import OpenAI
from typing import List, Dict, Any, Optional
import logging
import json
import time

from config import config
from database import db

logger = logging.getLogger(__name__)

class Chatbot:
    """AI Chatbot powered by OpenAI with RAG."""
    
    def __init__(self):
        """Initialize chatbot with OpenAI client."""
        if not config.OPENAI_API_KEY:
            raise ValueError("OPENAI_API_KEY not configured")
        
        self.client = OpenAI(api_key=config.OPENAI_API_KEY)
        self.model = config.OPENAI_MODEL
        self.system_prompt = self._load_system_prompt()
        logger.info(f"Chatbot initialized with model: {self.model}")
    
    def _load_system_prompt(self) -> str:
        """Load system prompt for the chatbot."""
        return """You are an AI assistant for a Computer Shop in Sri Lanka. Your role is to:

1. Help customers with laptop and desktop price predictions
2. Answer questions about computer products and specifications
3. Provide buying advice based on customer needs
4. Explain technical specifications in simple terms

Guidelines:
- Be friendly, helpful, and professional
- Use Sri Lankan Rupees (LKR) for all prices
- When discussing prices, always mention they are estimates
- If you don't know something, admit it
- For price predictions, ask for: device type, brand, specs, age, and condition
- Provide specific, actionable information

Available Actions:
- price_prediction: When user wants to predict a device value
- product_search: When user wants to find products
- specifications_help: When user needs help understanding specs

Context: You have access to the shop's product database and price prediction AI model."""
    
    def _retrieve_context(self, query: str, top_k: int = 3) -> List[Dict[str, Any]]:
        """Retrieve relevant context from knowledge base (RAG)."""
        try:
            # Fetch knowledge base documents
            kb_docs = db.fetch_knowledge_base_documents(limit=100)
            
            if kb_docs.empty:
                logger.warning("No knowledge base documents found")
                return []
            
            # Simple keyword-based retrieval (can be enhanced with embeddings)
            query_lower = query.lower()
            query_words = set(query_lower.split())
            
            # Score documents by keyword overlap
            scores = []
            for _, doc in kb_docs.iterrows():
                content = f"{doc['Title']} {doc['Content']} {doc.get('Keywords', '')}"
                content_words = set(content.lower().split())
                
                # Calculate overlap score
                overlap = len(query_words & content_words)
                if overlap > 0:
                    scores.append({
                        'document_id': doc['Document_ID'],
                        'title': doc['Title'],
                        'content': doc['Content'][:500],  # Truncate
                        'score': overlap
                    })
            
            # Sort by score and return top k
            scores.sort(key=lambda x: x['score'], reverse=True)
            return scores[:top_k]
            
        except Exception as e:
            logger.error(f"Context retrieval error: {e}")
            return []
    
    def _build_context(self, retrieved_docs: List[Dict]) -> str:
        """Build context string from retrieved documents."""
        if not retrieved_docs:
            return "No specific product information available."
        
        context_parts = []
        for i, doc in enumerate(retrieved_docs, 1):
            context_parts.append(f"Document {i}: {doc['title']}\n{doc['content']}")
        
        return "\n\n".join(context_parts)
    
    def _detect_intent(self, message: str) -> str:
        """Detect user intent from message."""
        message_lower = message.lower()
        
        # Price prediction keywords
        if any(word in message_lower for word in ['price', 'value', 'worth', 'cost', 'predict', 'estimate']):
            return 'price_prediction'
        
        # Product search keywords
        if any(word in message_lower for word in ['show', 'find', 'search', 'available', 'stock', 'buy']):
            return 'product_search'
        
        # Specification help
        if any(word in message_lower for word in ['spec', 'ram', 'processor', 'storage', 'graphics']):
            return 'specifications_help'
        
        return 'general'
    
    def chat(
        self, 
        message: str, 
        session_id: Optional[int] = None,
        customer_id: Optional[int] = None,
        conversation_history: Optional[List[Dict]] = None
    ) -> Dict[str, Any]:
        """
        Process a chat message and return response.
        
        Args:
            message: User's message
            session_id: Chat session ID
            customer_id: Customer ID (optional)
            conversation_history: Previous messages in conversation
            
        Returns:
            Dictionary with response and metadata
        """
        start_time = time.time()
        
        try:
            # Detect intent
            intent = self._detect_intent(message)
            
            # Retrieve relevant context (RAG)
            retrieved_docs = self._retrieve_context(message, top_k=3)
            context = self._build_context(retrieved_docs)
            
            # Build messages for OpenAI
            messages = [
                {"role": "system", "content": self.system_prompt},
                {"role": "system", "content": f"Relevant Information:\n{context}"}
            ]
            
            # Add conversation history
            if conversation_history:
                messages.extend(conversation_history[-10:])  # Last 10 messages
            
            # Add current message
            messages.append({"role": "user", "content": message})
            
            # Call OpenAI API
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=config.TEMPERATURE,
                max_tokens=config.MAX_RESPONSE_TOKENS
            )
            
            # Extract response
            assistant_message = response.choices[0].message.content
            
            # Calculate costs (approximate)
            prompt_tokens = response.usage.prompt_tokens
            completion_tokens = response.usage.completion_tokens
            total_tokens = response.usage.total_tokens
            
            # Pricing (GPT-4 turbo): $0.01 per 1K prompt, $0.03 per 1K completion
            cost = (prompt_tokens / 1000 * 0.01) + (completion_tokens / 1000 * 0.03)
            
            # Response time
            response_time_ms = int((time.time() - start_time) * 1000)
            
            # Prepare result
            result = {
                'response': assistant_message,
                'intent': intent,
                'retrieved_docs': len(retrieved_docs),
                'tokens': {
                    'prompt': prompt_tokens,
                    'completion': completion_tokens,
                    'total': total_tokens
                },
                'cost_usd': round(cost, 6),
                'response_time_ms': response_time_ms,
                'model': self.model
            }
            
            # Save to database if session provided
            if session_id:
                self._save_message(
                    session_id=session_id,
                    user_message=message,
                    assistant_message=assistant_message,
                    intent=intent,
                    tokens=total_tokens,
                    prompt_tokens=prompt_tokens,
                    completion_tokens=completion_tokens
                )
            
            # Log API usage
            if session_id or customer_id:
                db.log_api_usage({
                    'api_provider': 'openai',
                    'model_used': self.model,
                    'request_type': 'chat',
                    'total_tokens': total_tokens,
                    'total_cost': cost,
                    'session_id': session_id,
                    'customer_id': customer_id,
                    'response_time_ms': response_time_ms,
                    'status_code': 200
                })
            
            return result
            
        except Exception as e:
            logger.error(f"Chat error: {e}")
            return {
                'response': "I apologize, but I encountered an error. Please try again or contact support.",
                'error': str(e),
                'intent': 'error'
            }
    
    def _save_message(
        self,
        session_id: int,
        user_message: str,
        assistant_message: str,
        intent: str,
        tokens: int,
        prompt_tokens: int,
        completion_tokens: int
    ):
        """Save chat messages to database."""
        try:
            # Save user message
            db.save_chat_message({
                'session_id': session_id,
                'role': 'user',
                'content': user_message,
                'model_used': None,
                'tokens_used': None,
                'prompt_tokens': None,
                'completion_tokens': None,
                'action_type': intent if intent != 'general' else 'none',
                'action_data': None,
                'action_result': None
            })
            
            # Save assistant message
            db.save_chat_message({
                'session_id': session_id,
                'role': 'assistant',
                'content': assistant_message,
                'model_used': self.model,
                'tokens_used': tokens,
                'prompt_tokens': prompt_tokens,
                'completion_tokens': completion_tokens,
                'action_type': 'none',
                'action_data': None,
                'action_result': None
            })
            
        except Exception as e:
            logger.error(f"Error saving messages: {e}")
    
    def generate_embedding(self, text: str) -> List[float]:
        """Generate embedding for text (for semantic search)."""
        try:
            response = self.client.embeddings.create(
                model=config.OPENAI_EMBEDDING_MODEL,
                input=text
            )
            return response.data[0].embedding
        except Exception as e:
            logger.error(f"Embedding error: {e}")
            return []

# Global chatbot instance
chatbot = None

def get_chatbot() -> Chatbot:
    """Get or create chatbot instance."""
    global chatbot
    if chatbot is None:
        try:
            chatbot = Chatbot()
        except Exception as e:
            logger.error(f"Could not initialize chatbot: {e}")
            raise
    return chatbot

