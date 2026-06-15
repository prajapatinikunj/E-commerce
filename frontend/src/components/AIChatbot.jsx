import { useState, useRef, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import api from '../services/api';

// ─── Session ID (persistent per browser tab) ──────────────────
const getSessionId = () => {
  try {
    let sid = sessionStorage.getItem('chatbot_session_id');
    if (!sid) {
      sid = `s_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      sessionStorage.setItem('chatbot_session_id', sid);
    }
    return sid;
  } catch {
    return `s_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }
};

// ─── Quick replies based on current page ──────────────────────
const getQuickReplies = (pathname) => {
  if (pathname.includes('/seller/products')) return ['How to add product?', 'Edit product?', 'Delete a product?', 'Upload product image?'];
  if (pathname.includes('/seller/orders')) return ['Process an order?', 'Order status update?', 'Pending orders?'];
  if (pathname.includes('/seller')) return ['View my orders', 'Add new product', 'Check performance', 'Update shop profile'];
  if (pathname.includes('/checkout') || pathname.includes('/payment')) return ['Payment options?', 'COD available?', 'Apply coupon?', 'Payment failed help'];
  if (pathname.includes('/my-orders') || pathname.includes('/order')) return ['Track my order', 'Return item?', 'Cancel order?', 'Download receipt'];
  if (pathname.includes('/product')) return ['Is this in stock?', 'Return policy?', 'Add to wishlist?', 'Shipping info?'];
  if (pathname.includes('/cart')) return ['Apply coupon?', 'Remove item?', 'Proceed to checkout?'];
  return ['How to place order?', 'Track my order', 'Return policy', 'Become a seller'];
};

// ─── Welcome message based on role ───────────────────────────
const getWelcomeMessage = (user) => {
  const name = user?.name || user?.shopName || null;
  const role = user?.role === 'customer' ? 'user' : user?.role;

  if (role === 'seller') {
    return `Namaste ${name}! 👋 Hu MEJOR AI chhu — aapna seller dashboard, products, orders sab mate madad karvanu hazu chhu!\n\n(Hi ${name}! I'm MEJOR AI, ready to help with your seller account.)`;
  }
  if (name) {
    return `Namaste ${name}! 👋 Hu MEJOR AI chhu. Shopping, orders, returns — koi pan sawaalmate hazu chhu! 😊\n\n(Hi ${name}! I'm MEJOR AI. Ask me anything about shopping, orders, or returns!)`;
  }
  return `Hello! 👋 Welcome to MEJOR! Hu MEJOR AI chhu — aapni shopping journey easy banava mate hazu chhu!\n\n(I'm MEJOR AI — here to make your shopping experience smooth and easy!)`;
};

// ─── Parse AI response text (convert **bold** to styled spans) ─
const ParsedText = ({ text }) => {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i} className="font-bold">{part.slice(2, -2)}</strong>;
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
};

// ─── Message Bubble ───────────────────────────────────────────
const MessageBubble = ({ msg }) => {
  const isUser = msg.role === 'user';
  const timeStr = msg.timestamp
    ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3 gap-2`}>
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0 mt-1 shadow-sm">
          AI
        </div>
      )}
      <div
        className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
          isUser
            ? 'bg-indigo-600 text-white rounded-tr-sm'
            : 'bg-white text-gray-800 border border-gray-100 rounded-tl-sm'
        }`}
        style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
      >
        <ParsedText text={msg.content} />
        {timeStr && (
          <div className={`text-[10px] mt-1.5 ${isUser ? 'text-indigo-200 text-right' : 'text-gray-400'}`}>
            {timeStr}
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Typing Indicator ─────────────────────────────────────────
const TypingIndicator = () => (
  <div className="flex items-center gap-2 mb-3">
    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0 shadow-sm">
      AI
    </div>
    <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
      <div className="flex gap-1 items-center h-3">
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </div>
    </div>
  </div>
);

// ─── Main AIChatbot Component ─────────────────────────────────
export default function AIChatbot() {
  const authState = useSelector((s) => s.auth);
  const user = authState?.user || null;
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [hasGreeted, setHasGreeted] = useState(false);
  const [error, setError] = useState(null);

  const sessionId = useRef(getSessionId()).current;
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const isLoadingRef = useRef(false); // prevent double-send

  const quickReplies = getQuickReplies(location.pathname);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Greet when opened for first time
  useEffect(() => {
    if (isOpen && !hasGreeted) {
      setMessages([{
        role: 'assistant',
        content: getWelcomeMessage(user),
        timestamp: new Date().toISOString(),
      }]);
      setHasGreeted(true);
    }
    if (isOpen) {
      setUnreadCount(0);
      // Focus input after animation
      const t = setTimeout(() => inputRef.current?.focus(), 200);
      return () => clearTimeout(t);
    }
  }, [isOpen, hasGreeted, user]);

  // Build conversation history for API (last 18 messages, exclude greeting)
  const buildHistory = useCallback((msgs) => {
    return msgs
      .slice(1) // skip greeting
      .slice(-18) // keep last 18
      .map((m) => ({ role: m.role, content: m.content }));
  }, []);

  // Send message
  const sendMessage = useCallback(
    async (text) => {
      const msgText = (typeof text === 'string' ? text : input).trim();
      if (!msgText || isLoadingRef.current) return;

      isLoadingRef.current = true;
      setIsLoading(true);
      setError(null);
      setInput('');

      const userMsg = {
        role: 'user',
        content: msgText,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => {
        const next = [...prev, userMsg];
        // Build history from current messages before state updates
        return next;
      });

      // Use functional update to get latest messages for history
      let historyForApi = [];
      setMessages((prev) => {
        historyForApi = buildHistory(prev.slice(0, -1)); // exclude just-added user msg
        return prev;
      });

      try {
        const { data } = await api.post('/chatbot/message', {
          message: msgText,
          sessionId,
          pageContext: location.pathname,
          conversationHistory: historyForApi,
        });

        if (data?.success && data?.reply) {
          const aiMsg = {
            role: 'assistant',
            content: data.reply,
            timestamp: new Date().toISOString(),
          };
          setMessages((prev) => [...prev, aiMsg]);
          // Increment unread if chat is minimized
          if (isMinimized) setUnreadCount((c) => c + 1);
        } else {
          throw new Error(data?.message || 'Empty response from server');
        }
      } catch (err) {
        const errText =
          err?.response?.status === 429
            ? '⏱️ Thodi var raho. Bahej vakhte request gaya che.\n\n(Too many requests. Please wait a moment.)'
            : err?.response?.status === 504 || err?.code === 'ECONNABORTED'
            ? '⌛ Response time out thayo. Please fari try karo.\n\n(Response timed out. Please try again.)'
            : '⚠️ Koi error aavyo. Please fari try karo ya /contact par jao.\n\n(Something went wrong. Please try again or visit /contact for support.)';

        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: errText, timestamp: new Date().toISOString() },
        ]);
        setError(errText);
      } finally {
        isLoadingRef.current = false;
        setIsLoading(false);
        setTimeout(() => inputRef.current?.focus(), 50);
      }
    },
    [input, sessionId, location.pathname, isMinimized, buildHistory]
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
    setError(null);
    isLoadingRef.current = false;
    setIsLoading(false);
  };

  const handleOpen = () => {
    setIsOpen(true);
    setIsMinimized(false);
  };

  // Don't show on admin pages
  if (location.pathname.startsWith('/admin')) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col items-end">
      {/* ── Chat Window ── */}
      {isOpen && (
        <div
          className={`mb-3 bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden transition-all duration-300 ease-out ${
            isMinimized ? 'h-[58px] w-72' : 'h-[520px] w-80 sm:w-96'
          }`}
          style={{ maxHeight: 'calc(100dvh - 110px)' }}
          role="dialog"
          aria-label="MEJOR AI Chatbot"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-3 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white font-bold text-xs shadow-sm">
                AI
              </div>
              <div>
                <div className="text-white font-semibold text-sm leading-tight">MEJOR AI</div>
                <div className="text-indigo-200 text-[10px] flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" />
                  Online • Always here to help
                </div>
              </div>
            </div>
            <div className="flex items-center gap-0.5">
              <button
                onClick={handleClear}
                className="text-white/70 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                title="Clear chat"
                aria-label="Clear chat"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
              <button
                onClick={() => setIsMinimized((m) => !m)}
                className="text-white/70 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                title={isMinimized ? 'Expand' : 'Minimize'}
                aria-label={isMinimized ? 'Expand chat' : 'Minimize chat'}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isMinimized ? 'M5 15l7-7 7 7' : 'M19 9l-7 7-7-7'} />
                </svg>
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="text-white/70 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                title="Close"
                aria-label="Close chat"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Body (hidden when minimized) */}
          {!isMinimized && (
            <>
              {/* Messages */}
              <div
                className="flex-1 overflow-y-auto px-4 py-3 bg-gray-50 min-h-0 scroll-smooth"
                aria-live="polite"
                aria-label="Chat messages"
              >
                {messages.map((msg, i) => (
                  <MessageBubble key={`${msg.role}-${i}`} msg={msg} />
                ))}
                {isLoading && <TypingIndicator />}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Replies (show only at start) */}
              {messages.length <= 1 && !isLoading && (
                <div className="px-3 py-2 border-t border-gray-100 bg-gray-50 flex gap-1.5 overflow-x-auto flex-shrink-0 scrollbar-none">
                  {quickReplies.map((qr, i) => (
                    <button
                      key={i}
                      onClick={() => sendMessage(qr)}
                      disabled={isLoading}
                      className="flex-shrink-0 text-[11px] bg-white border border-indigo-100 text-indigo-700 rounded-full px-3 py-1.5 hover:bg-indigo-50 hover:border-indigo-300 transition-colors disabled:opacity-50"
                    >
                      {qr}
                    </button>
                  ))}
                </div>
              )}

              {/* Input */}
              <div className="px-3 py-3 border-t border-gray-100 bg-white flex-shrink-0">
                <div className="flex gap-2 items-end">
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={(e) => {
                      setInput(e.target.value);
                      // Auto-resize
                      e.target.style.height = 'auto';
                      e.target.style.height = Math.min(e.target.scrollHeight, 80) + 'px';
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Message... (Enter to send)"
                    disabled={isLoading}
                    rows={1}
                    maxLength={2000}
                    className="flex-1 resize-none text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-100 disabled:bg-gray-50 transition-colors"
                    style={{ maxHeight: '80px', minHeight: '38px' }}
                    aria-label="Type your message"
                  />
                  <button
                    onClick={() => sendMessage()}
                    disabled={isLoading || !input.trim()}
                    className="w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-200 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors flex-shrink-0 shadow-sm"
                    aria-label="Send message"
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
                  Powered by MEJOR AI •{' '}
                  <a href="/contact" className="text-indigo-400 hover:underline" tabIndex={-1}>
                    Human support
                  </a>
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── Floating Button ── */}
      <button
        onClick={isOpen ? () => setIsOpen(false) : handleOpen}
        className="relative w-14 h-14 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all duration-200 flex items-center justify-center text-white"
        aria-label={isOpen ? 'Close chat' : 'Open AI assistant'}
      >
        {isOpen ? (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        ) : (
          <>
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            {/* Pulse ring */}
            <span className="absolute inset-0 rounded-full animate-ping bg-indigo-400 opacity-20 pointer-events-none" />
          </>
        )}
        {/* Unread badge */}
        {!isOpen && unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
    </div>
  );
}
