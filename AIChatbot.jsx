import { useState, useRef, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import api from '../services/api';

// ─── Helper: generate session ID ──────────────────────────────
const generateSessionId = () => `session_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

// ─── Quick reply suggestions by page/role ─────────────────────
const getQuickReplies = (role, pathname) => {
  if (pathname.includes('/admin')) {
    return ['Show pending sellers', 'Explain admin dashboard', 'How to add banner?', 'View flagged products'];
  }
  if (pathname.includes('/seller')) {
    return ['How to add product?', 'View my orders', 'Seller performance tips', 'Update shop profile'];
  }
  if (pathname.includes('/checkout') || pathname.includes('/payment')) {
    return ['Payment options?', 'COD available?', 'Payment failed help', 'Apply coupon code'];
  }
  if (pathname.includes('/my-orders') || pathname.includes('/order')) {
    return ['Track my order', 'How to return item?', 'Cancel order?', 'Download receipt'];
  }
  // Default user/guest
  return ['How to place order?', 'Track my order', 'Return policy', 'Become a seller'];
};

// ─── Message Bubble ────────────────────────────────────────────
const MessageBubble = ({ msg }) => {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold mr-2 flex-shrink-0 mt-1">
          AI
        </div>
      )}
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
          isUser
            ? 'bg-indigo-600 text-white rounded-tr-sm'
            : 'bg-white text-gray-800 border border-gray-100 rounded-tl-sm'
        }`}
        style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
      >
        {msg.content}
        <div className={`text-[10px] mt-1 ${isUser ? 'text-indigo-200 text-right' : 'text-gray-400'}`}>
          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
    </div>
  );
};

// ─── Typing Indicator ─────────────────────────────────────────
const TypingIndicator = () => (
  <div className="flex items-center mb-3">
    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold mr-2 flex-shrink-0">
      AI
    </div>
    <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
      <div className="flex gap-1 items-center">
        <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '0ms' }} />
        <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '150ms' }} />
        <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  </div>
);

// ─── Main Chatbot Component ────────────────────────────────────
export default function AIChatbot() {
  const { user } = useSelector((s) => s.auth);
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId] = useState(generateSessionId);
  const [unreadCount, setUnreadCount] = useState(0);
  const [hasGreeted, setHasGreeted] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const userRole = user
    ? user.role === 'customer' ? 'user' : user.role
    : 'guest';
  const userName = user?.name || user?.shopName || 'there';

  const quickReplies = getQuickReplies(userRole, location.pathname);

  // Auto-scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, scrollToBottom]);

  // Greeting message when chat opens
  useEffect(() => {
    if (isOpen && !hasGreeted) {
      const greet = {
        role: 'assistant',
        content: user
          ? `Namaste ${userName}! 👋 Hu MEJOR AI chhu. Aaj hoon kevi rite madad kari shakun? 😊\n\n(Hi ${userName}! I'm MEJOR AI. How can I help you today?)`
          : `Hello! 👋 Welcome to MEJOR! Hu MEJOR AI chhu — shopping, orders, aur koi pan sawaal mate hazu chhu!\n\n(I'm MEJOR AI — here to help with shopping, orders, and anything else!)`,
        timestamp: new Date(),
      };
      setMessages([greet]);
      setHasGreeted(true);
    }
    if (isOpen) {
      setUnreadCount(0);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, hasGreeted, user, userName]);

  // Send message handler
  const sendMessage = useCallback(
    async (text) => {
      const msgText = (text || input).trim();
      if (!msgText || isLoading) return;

      const userMsg = { role: 'user', content: msgText, timestamp: new Date() };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setIsLoading(true);

      // Build history for API (exclude first greeting from AI)
      const history = messages
        .filter((m) => !(m.role === 'assistant' && messages.indexOf(m) === 0))
        .map((m) => ({ role: m.role, content: m.content }));

      try {
        const { data } = await api.post('/chatbot/message', {
          message: msgText,
          sessionId,
          pageContext: location.pathname,
          conversationHistory: history,
        });

        if (data.success) {
          const aiMsg = {
            role: 'assistant',
            content: data.reply,
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, aiMsg]);
          if (!isOpen || isMinimized) setUnreadCount((c) => c + 1);
        } else {
          throw new Error(data.message);
        }
      } catch (err) {
        const errMsg = {
          role: 'assistant',
          content:
            '⚠️ Sorry, koi technical issue aavi. Please thodi var raho aur phir try karo.\n\n(Sorry, a technical issue occurred. Please wait a moment and try again.)',
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, errMsg]);
      } finally {
        setIsLoading(false);
        setTimeout(() => inputRef.current?.focus(), 50);
      }
    },
    [input, isLoading, messages, sessionId, location.pathname, isOpen, isMinimized]
  );

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleClear = () => {
    setMessages([]);
    setHasGreeted(false);
  };

  // Don't show chatbot on admin pages (admin has separate panel)
  if (location.pathname.startsWith('/admin')) return null;

  return (
    <>
      {/* ── Floating Button ── */}
      <div className="fixed bottom-6 right-6 z-[9999]">
        {!isOpen && (
          <button
            onClick={() => setIsOpen(true)}
            className="relative w-14 h-14 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200 flex items-center justify-center text-white"
            aria-label="Open AI Chatbot"
          >
            {/* Chat icon */}
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
              />
            </svg>
            {/* Unread badge */}
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
            {/* Pulse ring */}
            <span className="absolute inset-0 rounded-full animate-ping bg-indigo-400 opacity-20" />
          </button>
        )}

        {/* ── Chat Window ── */}
        {isOpen && (
          <div
            className={`bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col transition-all duration-300 ${
              isMinimized ? 'h-14 w-72 overflow-hidden' : 'w-80 sm:w-96 h-[520px]'
            }`}
            style={{ maxHeight: 'calc(100vh - 100px)' }}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-t-2xl px-4 py-3 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white font-bold text-xs">
                  AI
                </div>
                <div>
                  <div className="text-white font-semibold text-sm">MEJOR AI</div>
                  <div className="text-indigo-200 text-[10px] flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" />
                    Online • Instant replies
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={handleClear}
                  className="text-white/70 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition"
                  title="Clear chat"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
                <button
                  onClick={() => setIsMinimized((m) => !m)}
                  className="text-white/70 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition"
                  title={isMinimized ? 'Expand' : 'Minimize'}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isMinimized ? 'M5 15l7-7 7 7' : 'M19 9l-7 7-7-7'} />
                  </svg>
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-white/70 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition"
                  title="Close"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto px-4 py-3 bg-gray-50 min-h-0">
                  {messages.map((msg, i) => (
                    <MessageBubble key={i} msg={msg} />
                  ))}
                  {isLoading && <TypingIndicator />}
                  <div ref={messagesEndRef} />
                </div>

                {/* Quick Replies */}
                {messages.length <= 2 && (
                  <div className="px-3 py-2 bg-gray-50 border-t border-gray-100 flex gap-1.5 overflow-x-auto flex-shrink-0 scrollbar-none">
                    {quickReplies.map((qr, i) => (
                      <button
                        key={i}
                        onClick={() => sendMessage(qr)}
                        disabled={isLoading}
                        className="flex-shrink-0 text-xs bg-white border border-indigo-200 text-indigo-700 rounded-full px-3 py-1.5 hover:bg-indigo-50 hover:border-indigo-400 transition disabled:opacity-50"
                      >
                        {qr}
                      </button>
                    ))}
                  </div>
                )}

                {/* Input Area */}
                <div className="px-3 py-3 border-t border-gray-100 bg-white rounded-b-2xl flex-shrink-0">
                  <div className="flex gap-2 items-end">
                    <textarea
                      ref={inputRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Type your message... (Enter to send)"
                      disabled={isLoading}
                      rows={1}
                      className="flex-1 resize-none text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-200 disabled:bg-gray-50 transition"
                      style={{ maxHeight: '80px', minHeight: '38px' }}
                      onInput={(e) => {
                        e.target.style.height = 'auto';
                        e.target.style.height = Math.min(e.target.scrollHeight, 80) + 'px';
                      }}
                    />
                    <button
                      onClick={() => sendMessage()}
                      disabled={isLoading || !input.trim()}
                      className="w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white flex items-center justify-center transition flex-shrink-0"
                    >
                      {isLoading ? (
                        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                        </svg>
                      )}
                    </button>
                  </div>
                  <p className="text-[10px] text-gray-400 text-center mt-1.5">
                    Powered by MEJOR AI • Human support at{' '}
                    <a href="/contact" className="text-indigo-400 hover:underline">
                      /contact
                    </a>
                  </p>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
