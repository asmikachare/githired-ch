"use client";
import { useState, useEffect } from "react";
import { Send, Play, ChevronRight, Clock, CheckCircle, XCircle, Sparkles } from "lucide-react";
import Editor from "@monaco-editor/react";
import Link from "next/link";

interface TestResult {
  input: string;
  expected: string;
  output: string;
  passed: boolean;
}

export default function AssessmentPage() {
  const [language, setLanguage] = useState("javascript");
  const [code, setCode] = useState("");
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hey! I'm here to help. Feel free to ask for hints, explanations, or debugging assistance." },
  ]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [input, setInput] = useState("");
  const [activeTab, setActiveTab] = useState("description");
  const [testResults, setTestResults] = useState<TestResult[] | null>(null);

  // Function to format message content with code blocks
  const formatMessageContent = (content: string) => {
    // Split content by code blocks (```code``` or `code`)
    const parts = content.split(/(```[\s\S]*?```|`[^`]+`)/);

    return parts.map((part, index) => {
      if (part.startsWith('```') && part.endsWith('```')) {
        // Multi-line code block
        const code = part.slice(3, -3).trim();
        return (
          <pre key={index} className="bg-[#1A1D21] border border-gray-700 rounded p-3 my-2 overflow-x-auto">
            <code className="text-green-400 text-xs font-mono whitespace-pre">{code}</code>
          </pre>
        );
      } else if (part.startsWith('`') && part.endsWith('`')) {
        // Inline code
        const code = part.slice(1, -1);
        return (
          <code key={index} className="bg-[#1A1D21] text-green-400 px-1 py-0.5 rounded text-xs font-mono">
            {code}
          </code>
        );
      } else {
        // Regular text - preserve line breaks
        return part.split('\n').map((line, lineIndex) => (
          <span key={`${index}-${lineIndex}`}>
            {line}
            {lineIndex < part.split('\n').length - 1 && <br />}
          </span>
        ));
      }
    });
  };

  // API Configuration
  const API_BASE_URL = 'http://localhost:5001';

  // API Functions
  const createSession = async () => {
    console.log('Creating new session...');

    try {
      console.log('Sending request to:', `${API_BASE_URL}/api/chat/create_session`);

      const response = await fetch(`${API_BASE_URL}/api/chat/create_session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          role: 'frontend',
          challenge: 'Palindrome Checker',
          student_name: 'Student'
        }),
      });

      console.log('Create session response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Create session error:', errorText);
        throw new Error('Failed to create session');
      }

      const data = await response.json();
      console.log('Session created:', data);

      setSessionId(data.session_id);

      // Update messages with initial AI response
      setMessages([
        { role: "assistant", content: data.message },
      ]);
    } catch (error) {
      console.error('Error creating session:', error);
      setMessages([
        { role: "assistant", content: "Sorry, I'm having trouble connecting to the AI assistant. Please try refreshing the page." },
      ]);
    }
  };

  const sendMessageToAI = async (message: string) => {
    console.log('sendMessageToAI called with:', message, 'sessionId:', sessionId);

    if (!sessionId) {
      console.error('No session ID available');
      setMessages(prev => [
        ...prev,
        { role: "assistant", content: "Session not initialized. Please refresh the page." }
      ]);
      return;
    }

    try {
      setIsLoading(true);
      console.log('Sending request to:', `${API_BASE_URL}/api/chat/send_message`);

      const response = await fetch(`${API_BASE_URL}/api/chat/send_message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          session_id: sessionId,
          message: message
        }),
      });

      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Response error:', errorText);
        throw new Error(`Failed to send message: ${response.status}`);
      }

      const data = await response.json();
      console.log('Response data:', data);

      setMessages(prev => [
        ...prev,
        { role: "assistant", content: data.response }
      ]);
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => [
        ...prev,
        { role: "assistant", content: "Sorry, I had trouble processing your message. Please try again." }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Initialize session on component mount
  useEffect(() => {
    createSession();
  }, []);

  const codeTemplates: Record<string, string> = {
    javascript: `function isPalindrome(str) {
  // Write your code here
  return false;
}

// Test your function
console.log(isPalindrome("madam"));  // Should return true
console.log(isPalindrome("hello"));  // Should return false`,
    python: `def is_palindrome(s):
    # Write your code here
    return False

# Test your function
print(is_palindrome("madam"))  # Should return True
print(is_palindrome("hello"))  # Should return False`,
    java: `public class Solution {
    public static boolean isPalindrome(String s) {
        // Write your code here
        return false;
    }

    public static void main(String[] args) {
        System.out.println(isPalindrome("madam")); // Should return true
        System.out.println(isPalindrome("hello")); // Should return false
    }
}`,
    cpp: `#include <iostream>
#include <string>
using namespace std;

bool isPalindrome(string s) {
    // Write your code here
    return false;
}

int main() {
    cout << isPalindrome("madam") << endl; // Should return true
    cout << isPalindrome("hello") << endl; // Should return false
    return 0;
}`,
  };

  // when user changes language, load template
  const handleLanguageChange = (lang: string) => {
    setLanguage(lang);
    setCode(codeTemplates[lang]);
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setMessages([...messages, { role: "user", content: userMessage }]);
    setInput("");

    // Send message to AI
    await sendMessageToAI(userMessage);
  };

  const handleRunCode = () => {
    setActiveTab("testcases");
    setTestResults([
      { input: '"madam"', expected: 'true', output: 'true', passed: true },
      { input: '"hello"', expected: 'false', output: 'false', passed: true },
    ]);
  };

  return (
    <div className="h-screen w-full overflow-hidden bg-[#0A0B0D] text-gray-100 flex flex-col">
      {/* Header */}
      <header className="flex-shrink-0 h-14 flex items-center justify-between px-6 border-b border-gray-800 bg-[#0A0B0D]">
        <div className="flex items-center gap-4">
          <Link href="/" className="text-xl font-bold text-white hover:text-gray-300 transition-colors">
            GitHired
          </Link>
          <nav className="flex items-center gap-4">
            <button className="text-gray-400 hover:text-white text-sm">Practice</button>
            <button className="text-gray-400 hover:text-white text-sm">Compete</button>
            <button className="text-gray-400 hover:text-white text-sm">Jobs</button>
          </nav>
          <ChevronRight className="w-4 h-4 text-gray-600" />
          <span className="text-sm font-medium text-green-500">Easy</span>
          <ChevronRight className="w-4 h-4 text-gray-600" />
          <h2 className="text-sm font-semibold text-white">Palindrome Checker</h2>
          <span className="bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded text-xs border border-blue-500/30">String</span>
          <span className="bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded text-xs border border-purple-500/30">Two Pointers</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Clock className="w-4 h-4" />
            <span>45:00</span>
          </div>
          <button className="text-white text-sm px-4 py-1.5 hover:text-gray-300">Learn More</button>
          <button 
            onClick={handleRunCode}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-1.5 rounded-lg text-sm flex items-center gap-2"
          >
            <Play className="w-3 h-3" fill="white" />
            Run Code
          </button>
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-lg text-sm">Submit</button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left side */}
        <div className="w-[400px] flex-shrink-0 flex flex-col border-r border-gray-800 bg-[#0F1114]">
          <div className="flex-shrink-0 h-11 flex border-b border-gray-800">
            {["description", "testcases", "submissions"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 text-sm font-medium border-b-2 ${
                  activeTab === tab
                    ? "border-blue-500 text-white"
                    : "border-transparent text-gray-400 hover:text-white"
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {activeTab === "description" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-semibold text-blue-400 mb-3">Problem Statement</h3>
                  <p className="text-sm text-gray-300 leading-relaxed break-words whitespace-pre-wrap">
                    Write a function to determine if a given string is a palindrome. A palindrome is a word, phrase, number, or sequence that reads the same forward and backward.
                  </p>
                </div>
              </div>
            )}
            {activeTab === "testcases" && (
              <div className="space-y-3">
                <h3 className="text-base font-semibold text-blue-400">Test Results</h3>
                {testResults ? testResults.map((t: TestResult, i: number) => (
                  <div key={i} className="bg-[#1A1D21] border border-gray-800 rounded-lg p-3 text-xs font-mono text-gray-400">
                    Input: {t.input} | Expected: {t.expected} | Output: {t.output}
                  </div>
                )) : <p className="text-sm text-gray-500">Run your code to see test results</p>}
              </div>
            )}
            {activeTab === "submissions" && (
              <p className="text-sm text-gray-500">No submissions yet.</p>
            )}
          </div>
        </div>

        {/* Middle - Editor */}
        <div className="flex-1 flex flex-col bg-[#1A1D21]">
          <div className="flex-shrink-0 h-11 flex items-center justify-between px-4 border-b border-gray-800 bg-[#0F1114]">
            <div className="flex items-center gap-4">
              <select
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="text-sm border border-gray-700 rounded px-2 py-1 bg-[#1A1D21] text-gray-300"
              >
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
                <option value="java">Java</option>
                <option value="cpp">C++</option>
              </select>
              <button className="text-sm text-gray-400 hover:text-white">Reset Code</button>
            </div>
            <div className="text-xs text-gray-500 flex items-center gap-2">
              <span>Auto-save enabled</span>
              <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
            </div>
          </div>

          <Editor
            height="100%"
            language={language}
            value={code || codeTemplates[language]}
            onChange={(v) => setCode(v ?? "")}
            theme="vs-dark"
            options={{
              fontSize: 14,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              automaticLayout: true,
              lineNumbers: "on",
              renderLineHighlight: "all",
              padding: { top: 16, bottom: 16 },
              fontFamily: "'Fira Code', monospace",
            }}
          />
        </div>

        {/* Right - AI Assistant */}
        <div className="w-[380px] flex-shrink-0 flex flex-col border-l border-gray-800 bg-[#0F1114]">
          <div className="flex-shrink-0 h-12 flex items-center justify-between px-4 border-b border-gray-800 bg-[#0A0B0D]">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-400" />
                AI Assistant
              </h3>
            </div>
            <button
              onClick={createSession}
              className="text-xs text-gray-500 hover:text-gray-300"
            >
              Clear Chat
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg, idx) => (
              <div key={idx} className={msg.role === "assistant" ? "mr-4" : "ml-4"}>
                <div className={`text-xs font-medium mb-1 ${msg.role === "assistant" ? "text-blue-400" : "text-gray-400"}`}>
                  {msg.role === "assistant" ? "AI Assistant" : "You"}
                </div>
                <div className={`p-3 rounded-lg text-sm ${msg.role === "assistant"
                    ? "bg-[#1A1D21] border border-gray-800 text-gray-200"
                    : "bg-blue-600/10 border border-blue-600/30 text-gray-200"
                  }`}>
                  {msg.role === "assistant" ? formatMessageContent(msg.content) : (
                    <pre className="whitespace-pre-wrap font-sans">{msg.content}</pre>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex-shrink-0 border-t border-gray-800 bg-[#0A0B0D] p-4">
            <div className="flex gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !isLoading) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                className="flex-1 bg-[#1A1D21] border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:border-blue-500 resize-none min-h-[40px] max-h-[120px] font-mono"
                placeholder="Ask for hints or paste your code (Shift+Enter for new line)..."
                rows={1}
                style={{
                  height: 'auto',
                  minHeight: '40px',
                  maxHeight: '120px',
                  overflowY: input.split('\n').length > 3 ? 'auto' : 'hidden'
                }}
                onInput={(e) => {
                  const target = e.target as HTMLTextAreaElement;
                  target.style.height = 'auto';
                  target.style.height = Math.min(target.scrollHeight, 120) + 'px';
                }}
              />
              <button
                onClick={handleSend}
                disabled={isLoading || !input.trim()}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white p-2 rounded-lg self-end"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>
            <div className="text-xs text-gray-500 mt-1">
              Tip: Use ``` to wrap code blocks, or ` for inline code
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
