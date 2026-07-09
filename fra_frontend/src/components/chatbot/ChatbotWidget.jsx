import { useState, useRef, useEffect } from 'react';
import { X, RotateCcw, ChevronUp, ChevronDown } from 'lucide-react';
import TreeBot from './TreeBot';
import MessageBubble from './MessageBubble';
import QuestionBrowser from './QuestionBrowser';
import SectionModal from './SectionModal';
import { RESPONSES } from '../../data/fraChatbotData';
import './Chatbot.css';

const WELCOME = {
  id: 'welcome',
  role: 'bot',
  type: 'text',
  answer: "Namaste! 🌿 I'm your **Forest Rights Act Assistant**. I can help you understand your rights under the FRA 2006 — eligibility, claim procedures, Gram Sabha, appeals, and more.\n\nSelect a question below to get started.",
  explanation: '',
  sections: [],
  suggestions: [],
};

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME]);
  const [activeSection, setActiveSection] = useState(null);
  const [showQuestions, setShowQuestions] = useState(true);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function handleQuestionSelect(question) {
    const userMsg = { id: Date.now(), role: 'user', text: question.text };
    setMessages((prev) => [...prev, userMsg]);
    setShowQuestions(false);

    const typingId = Date.now() + 1;
    setMessages((prev) => [...prev, { id: typingId, role: 'bot', type: 'typing' }]);

    setTimeout(() => {
      const response = RESPONSES[question.id];
      const botMsg = {
        id: Date.now() + 2,
        role: 'bot',
        type: 'answer',
        answer: response?.answer || "I don't have specific information on that. Please consult your local Gram Sabha or tribal welfare office.",
        explanation: response?.explanation || '',
        sections: response?.sections || [],
        suggestions: response?.suggestions || [],
      };
      setMessages((prev) => prev.filter((m) => m.id !== typingId).concat(botMsg));
    }, 700);
  }

  function handleReset() {
    setMessages([WELCOME]);
    setShowQuestions(true);
  }

  return (
    <div className="chatbot-root">
      {isOpen && (
        <div className="chat-panel" role="dialog" aria-label="Forest Rights Assistant">
          <div className="chat-panel-header">
            <TreeBot size={34} />
            <div className="chat-panel-headtext">
              <p className="chat-panel-title">Forest Rights Assistant</p>
              <p className="chat-panel-sub">Forest Rights Act, 2006</p>
            </div>
            <button type="button" onClick={handleReset} className="chat-icon-btn" title="Reset chat">
              <RotateCcw size={15} />
            </button>
            <button type="button" onClick={() => setIsOpen(false)} className="chat-icon-btn" title="Close">
              <X size={17} />
            </button>
          </div>

          <div className="chat-messages">
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                onSectionClick={setActiveSection}
                onQuestionClick={handleQuestionSelect}
              />
            ))}
            <div ref={bottomRef} />
          </div>

          <div className="chat-qbrowser-wrap">
            <button type="button" onClick={() => setShowQuestions((v) => !v)} className="chat-qbrowser-toggle">
              <span>📋 Browse Questions</span>
              {showQuestions ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>
            {showQuestions && (
              <div className="chat-qbrowser-panel">
                <QuestionBrowser onSelect={handleQuestionSelect} />
              </div>
            )}
          </div>

          <div className="chat-panel-footer">
            Information based on FRA 2006 &amp; Rules 2008. Verify with official sources.
          </div>
        </div>
      )}

      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="chat-fab"
          title="Open Forest Rights Assistant"
        >
          <span className="chat-fab-pulse" />
          <TreeBot size={40} />
        </button>
      )}

      {activeSection && <SectionModal sectionKey={activeSection} onClose={() => setActiveSection(null)} />}
    </div>
  );
}
