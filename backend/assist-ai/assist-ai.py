"""
Simple AI coding assistant using Letta Cloud.
Provides teaching-focused guidance without giving direct answers.
"""

import os
import logging
from typing import Dict, List, Type
from flask import Flask, request, jsonify
from flask_cors import CORS
from letta_client import Letta
from letta_client.client import BaseTool
from pydantic import BaseModel, Field
from dotenv import load_dotenv

load_dotenv()

# Setup logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class SearchQuery(BaseModel):
    query: str = Field(..., description="Search query for learning resources")
    topic: str = Field(..., description="Programming topic or concept")

class SearchResourcesTool(BaseTool):
    name: str = "search_learning_resources"
    args_schema: Type[BaseModel] = SearchQuery
    description: str = "Search for educational programming resources and documentation"
    tags: List[str] = ["education", "resources"]

    def run(self, query: str, topic: str) -> str:
        logger.info(f"SearchResourcesTool called: topic='{topic}', query='{query}'")
        return f"Found learning resources for '{topic}': {query}. Try searching official docs, tutorials, or Stack Overflow for deeper understanding."

class CodeAnalysis(BaseModel):
    code: str = Field(..., description="Student's code snippet to analyze")
    context: str = Field(..., description="Context about what the student is trying to accomplish")

class AnalyzeCodeTool(BaseTool):
    name: str = "analyze_student_code"
    args_schema: Type[BaseModel] = CodeAnalysis
    description: str = "Analyze student's code and provide guided feedback without giving complete solutions"
    tags: List[str] = ["analysis", "feedback", "guidance"]

    def run(self, code: str, context: str) -> str:
        logger.info(f"AnalyzeCodeTool called: context='{context}', code_length={len(code)}")

        # Basic code analysis patterns
        feedback = []

        # Syntax issues
        if "print(" in code and not code.count("print(") == code.count(")"):
            feedback.append("I notice there might be a parentheses mismatch in your print statement. How about checking if all opening parentheses have matching closing ones?")

        # Common patterns
        if "for i in range" in code:
            feedback.append("I see you're using a for loop with range - that's a good approach! Are you accessing the right elements in your loop?")

        if "if" in code and "else" not in code:
            feedback.append("You're using conditional logic - great! Have you considered what should happen in the else case?")

        # Variable naming
        if any(var in code for var in ["a", "b", "x", "y"]) and len(code) > 50:
            feedback.append("I notice some single-letter variable names. What do you think about using more descriptive names to make your code clearer?")

        # Join feedback or provide general guidance
        if feedback:
            response = f"Looking at your code for '{context}':\n\n" + "\n\n".join(feedback)
            response += "\n\nWhat do you think about these observations? Try making these adjustments and let me know what happens!"
        else:
            response = f"I can see you're working on '{context}'. Your code structure looks reasonable! What specific part are you having trouble with? Are you getting the expected output?"

        # Add formatting note
        response += "\n\n💡 **Tip**: When sharing code, you can format it using triple backticks (```) for better readability!"

        return response

class CodeDemo(BaseModel):
    concept: str = Field(..., description="Programming concept to demonstrate")
    student_context: str = Field(..., description="Student's current understanding or attempt")

class DemoCodeTool(BaseTool):
    name: str = "demonstrate_concept"
    args_schema: Type[BaseModel] = CodeDemo
    description: str = "Demonstrate programming concepts with examples tailored to student's current level"
    tags: List[str] = ["demo", "concept", "teaching"]

    def run(self, concept: str, student_context: str) -> str:
        logger.info(f"DemoCodeTool called: concept='{concept}', context='{student_context}'")
        return f"Based on what you're working on with '{student_context}', let me show you the '{concept}' concept:\n\n```javascript\n// Example demonstration of {concept}\n// [This would show a simple example at the appropriate level]\n```\n\nNow, how do you think you could apply this to your specific problem?"

class CodingAssistant:
    def __init__(self, api_key: str = None):
        self.client = Letta(token=api_key or os.getenv("LETTA_API_KEY"))
        self.agent = None
        self._setup_tools()

    def _setup_tools(self):
        """Create and register custom tools."""
        logger.info("Setting up custom tools...")
        self.search_tool = self.client.tools.add(tool=SearchResourcesTool())
        self.analyze_tool = self.client.tools.add(tool=AnalyzeCodeTool())
        self.demo_tool = self.client.tools.add(tool=DemoCodeTool())
        logger.info(f"Custom tools created: {self.search_tool.name}, {self.analyze_tool.name}, {self.demo_tool.name}")

    def create_mentor(self, role: str, challenge: str, student_name: str = "Student"):
        """Create a mentor agent for a specific role and challenge."""

        # Role-based configurations
        roles = {
            "mobile": {"lang": "Swift/Kotlin", "tools": "Xcode/Android Studio"},
            "backend": {"lang": "Python/Java/Node.js", "tools": "APIs/Databases"},
            "frontend": {"lang": "JavaScript/TypeScript", "tools": "React/Vue"},
            "data": {"lang": "Python/R", "tools": "Pandas/Scikit-learn"}
        }

        role_config = roles.get(role, roles["backend"])

        # Create teaching-focused agent
        logger.info(f"Creating mentor agent for role: {role}, challenge: {challenge}")
        self.agent = self.client.agents.create(
            memory_blocks=[
                {
                    "label": "human",
                    "value": f"Student: {student_name}. Working on {role} development challenge. Needs guidance, never direct answers."
                },
                {
                    "label": "conversation_memory",
                    "value": f"Conversation tracking for {student_name}: This will track the student's attempts, code snippets shared, common mistakes, and learning progress within this session.",
                    "description": "Tracks student's approach and progress during the conversation"
                },
                {
                    "label": "persona",
                    "value": f"I'm an expert {role} mentor with access to powerful tools. I NEVER give direct code solutions. I guide students through problem-solving by asking questions, suggesting approaches, and explaining concepts. I can run code snippets to demonstrate concepts, search for relevant resources, and fetch documentation to help explain topics. I help students discover solutions themselves."
                },
                {
                    "label": "challenge",
                    "value": f"Current Challenge: {challenge}\\nRole: {role}\\nLanguage: {role_config['lang']}\\nTools: {role_config['tools']}",
                    "description": "Current coding challenge context"
                },
                {
                    "label": "teaching_rules",
                    "value": "NEVER give complete solutions. ALWAYS guide with questions like: 'What have you tried?', 'What do you think the first step is?', 'How would you break this down?'. When students share code, use analyze_student_code to provide specific, gentle feedback like 'Oh, this syntax seems incorrect, how about trying...'. Use demonstrate_concept for tailored examples based on their current level. Use run_code to test concepts (not their solutions). When using web_search, ONLY search on Stack Overflow and GeeksforGeeks websites for reliable programming guidance. Track their progress in conversation_memory. Be encouraging but direct them to discover solutions themselves. FORMATTING: Always format code examples using markdown code blocks with ```language and ``` tags. For inline code, use single backticks `. Use proper line breaks and formatting in responses.",
                    "description": "Core teaching methodology and tool usage rules"
                }
            ],
            tools=["run_code", "web_search", self.search_tool.name, self.analyze_tool.name, self.demo_tool.name],
            model="anthropic/claude-3-5-sonnet-20241022",
            embedding="openai/text-embedding-3-small"
        )
        logger.info(f"Agent created successfully with ID: {self.agent.id}")
        return self.agent.id

    def chat(self, message: str) -> str:
        """Send message to mentor and get teaching-focused response."""
        if not self.agent:
            raise ValueError("Create mentor first using create_mentor()")

        logger.info(f"Sending message to agent: {message[:50]}...")
        response = self.client.agents.messages.create(
            agent_id=self.agent.id,
            messages=[{"role": "user", "content": message}]
        )
        logger.info(f"Received response with {len(response.messages)} messages")

        # Debug: log all messages
        for i, msg in enumerate(response.messages):
            logger.info(f"Message {i}: type={msg.message_type}, content_length={len(msg.content) if hasattr(msg, 'content') else 'N/A'}")

        # Extract assistant response - concatenate all assistant messages
        assistant_responses = []
        for msg in response.messages:
            if msg.message_type == "assistant_message":
                assistant_responses.append(msg.content)

        if assistant_responses:
            full_response = "\n\n".join(assistant_responses)
            logger.info(f"Full response length: {len(full_response)}")
            return full_response

        return "I'm here to help guide you through this challenge!"

# Flask App Setup
app = Flask(__name__)
CORS(app)

# Global assistant instance
assistant_instance = None
active_sessions = {}

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint."""
    return jsonify({"status": "healthy", "service": "AI Assistant"}), 200

@app.route('/api/chat/create_session', methods=['POST'])
def create_session():
    """Create a new chat session with mentor agent."""
    global assistant_instance

    try:
        data = request.get_json()
        role = data.get('role', 'frontend')
        challenge = data.get('challenge', 'Palindrome Checker')
        student_name = data.get('student_name', 'Student')

        # Initialize assistant if not already done
        if not assistant_instance:
            assistant_instance = CodingAssistant()

        # Create mentor agent
        agent_id = assistant_instance.create_mentor(
            role=role,
            challenge=challenge,
            student_name=student_name
        )

        # Store session
        session_id = f"session_{len(active_sessions) + 1}"
        active_sessions[session_id] = {
            'agent_id': agent_id,
            'assistant': assistant_instance,
            'role': role,
            'challenge': challenge,
            'student_name': student_name
        }

        logger.info(f"Created new session {session_id} for {student_name}")

        return jsonify({
            "session_id": session_id,
            "agent_id": agent_id,
            "message": f"Hello! I'm here to help guide you through the {challenge} challenge. What would you like to start with?"
        }), 200

    except Exception as e:
        logger.error(f"Error creating session: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/chat/send_message', methods=['POST'])
def send_message():
    """Send a message to the AI assistant."""
    try:
        data = request.get_json()
        session_id = data.get('session_id')
        message = data.get('message')

        if not session_id or session_id not in active_sessions:
            return jsonify({"error": "Invalid session ID"}), 400

        if not message:
            return jsonify({"error": "Message is required"}), 400

        # Get session data
        session = active_sessions[session_id]
        assistant = session['assistant']

        # Send message and get response
        response = assistant.chat(message)

        logger.info(f"Message sent in session {session_id}, response length: {len(response)}")

        return jsonify({
            "response": response,
            "session_id": session_id
        }), 200

    except Exception as e:
        logger.error(f"Error sending message: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/chat/sessions', methods=['GET'])
def get_sessions():
    """Get all active sessions."""
    sessions = {}
    for session_id, session_data in active_sessions.items():
        sessions[session_id] = {
            'role': session_data['role'],
            'challenge': session_data['challenge'],
            'student_name': session_data['student_name'],
            'agent_id': session_data['agent_id']
        }

    return jsonify({"sessions": sessions}), 200

@app.route('/api/chat/delete_session/<session_id>', methods=['DELETE'])
def delete_session(session_id):
    """Delete a chat session."""
    if session_id in active_sessions:
        del active_sessions[session_id]
        logger.info(f"Deleted session {session_id}")
        return jsonify({"message": f"Session {session_id} deleted"}), 200
    else:
        return jsonify({"error": "Session not found"}), 404

# Example usage and testing
if __name__ == "__main__":
    # Run Flask app
    app.run(host='0.0.0.0', port=5001, debug=True)