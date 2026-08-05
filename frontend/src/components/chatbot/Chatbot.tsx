import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, type Variants } from 'framer-motion';
import { HiX, HiPaperAirplane } from 'react-icons/hi';
import { BsStars } from 'react-icons/bs';
import ReactMarkdown from 'react-markdown';
import { API_BASE_URL } from '@/api/api';

interface ChatMessage {
  id: string;
  text: string;
  sender: 'user' | 'bot';
}

export const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleChatbotClick = () => {
    setIsOpen((prev) => !prev);
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const newUserMessage: ChatMessage = {
      id: Date.now().toString(),
      text,
      sender: 'user',
    };
    setMessages((prev) => [...prev, newUserMessage]);
    setInputValue('');
    setIsLoading(true);

    const botMessageId = Date.now().toString() + '-bot';
    setMessages((prev) => [
      ...prev,
      { id: botMessageId, text: '...', sender: 'bot' },
    ]);

    try {
      const response = await fetch(`${API_BASE_URL}/api/chatbot/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data = await response.json();
      const reply = data.reply || "I'm sorry, I couldn't get a response. Please try again.";

      setMessages((prev) =>
        prev.map((m) => (m.id === botMessageId ? { ...m, text: reply } : m))
      );
    } catch (error) {
      console.error('Chatbot error:', error);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === botMessageId
            ? {
                ...m,
                text: "Sorry, I couldn't connect to the server. Please try again later.",
              }
            : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const chatWindowVariants: Variants = {
    hidden: { opacity: 0, scale: 0.9, y: 30 },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
    },
    exit: {
      opacity: 0,
      scale: 0.9,
      y: 30,
      transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
    },
  };

  return (
    <>
      <AnimatePresence>
        {/* Chatbot Toggle Button */}
        <motion.div
          key="chatbot-button"
          className="fixed bottom-4 right-4 z-[1000] w-16 h-16 cursor-pointer"
          onClick={handleChatbotClick}
          aria-label="Open Nika Chat"
          animate={isOpen ? { rotate: 360 } : { rotate: 0 }}
          transition={{ duration: 0.5, ease: 'easeInOut' }}
        >
          <div className="w-full h-full rounded-full bg-gradient-to-br from-congo-yellow to-congo-red flex items-center justify-center shadow-lg hover:shadow-xl transition-shadow">
            <BsStars className="w-7 h-7 text-white" />
          </div>
        </motion.div>

        {isOpen && (
          <motion.div
            key="chat-window"
            variants={chatWindowVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed bottom-24 right-6 z-[1000] w-[calc(100%-3rem)] max-w-sm h-[80vh] max-h-[600px] bg-card border border-border rounded-3xl shadow-xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 flex items-center justify-between border-b border-border bg-card/80 backdrop-blur-lg flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-congo-yellow to-congo-red flex items-center justify-center">
                    <BsStars className="w-5 h-5 text-white" />
                  </div>
                  <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-green-400 border-2 border-card" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-lg text-foreground">Nika</h3>
                  <p className="text-xs text-muted-foreground">
                    {isLoading ? 'Typing...' : 'Online'}
                  </p>
                </div>
              </div>
              <button
                className="p-2 rounded-full text-muted-foreground hover:bg-accent transition-colors"
                onClick={() => setIsOpen(false)}
                aria-label="Close Chatbot"
              >
                <HiX className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              {messages.length === 0 && (
                <div className="text-center text-muted-foreground space-y-4 px-4 py-8">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-congo-yellow to-congo-red flex items-center justify-center mx-auto mb-4">
                    <BsStars className="w-8 h-8 text-white" />
                  </div>
                  <p className="font-semibold text-foreground text-base">Hello! I'm Nika</p>
                  <p className="text-sm">
                    Your assistant for the Congolese Association at NEU. How can I help you?
                  </p>
                </div>
              )}

              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.2 }}
                  className={`flex items-start gap-3 ${
                    message.sender === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {message.sender === 'bot' && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-congo-yellow to-congo-red flex items-center justify-center flex-shrink-0 mt-1">
                      <BsStars className="w-4 h-4 text-white" />
                    </div>
                  )}
                  <div
                    className={`prose prose-sm max-w-[85%] p-3 rounded-2xl shadow-sm ${
                      message.sender === 'user'
                        ? 'bg-primary text-primary-foreground rounded-br-none'
                        : 'bg-muted text-muted-foreground rounded-bl-none'
                    }`}
                  >
                    {message.text === '...' ? (
                      <div className="flex items-center space-x-1.5 py-1">
                        <div className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <div className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <div className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-bounce" />
                      </div>
                    ) : (
                      <ReactMarkdown>{message.text}</ReactMarkdown>
                    )}
                  </div>
                </motion.div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="border-t border-border p-3 bg-card/80 backdrop-blur-lg flex-shrink-0">
              <div className="relative">
                <input
                  type="text"
                  className="w-full p-3 pr-14 rounded-full border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary transition-all duration-200 text-foreground text-sm placeholder:text-muted-foreground"
                  placeholder="Ask your question..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(inputValue);
                    }
                  }}
                  disabled={isLoading}
                />
                <motion.button
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-primary text-primary-foreground rounded-full p-2.5 shadow-sm hover:bg-primary/90 transition-colors duration-300 disabled:opacity-40 disabled:cursor-not-allowed"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleSendMessage(inputValue)}
                  disabled={!inputValue.trim() || isLoading}
                  aria-label="Send Message"
                >
                  <HiPaperAirplane className="w-5 h-5 -rotate-45" />
                </motion.button>
              </div>
              <p className="text-center text-muted-foreground text-xs mt-2">
                Powered by Nika · Built by Christian Malonga
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
