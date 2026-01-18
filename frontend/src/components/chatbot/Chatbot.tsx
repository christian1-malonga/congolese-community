import { GoogleGenerativeAI } from '@google/generative-ai';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiX, HiPaperAirplane } from 'react-icons/hi';
import { BsStars } from 'react-icons/bs';
import { franc } from 'franc'; // Import franc
import ReactMarkdown from 'react-markdown';


interface ChatMessage {
  id: string;
  text: string;
  sender: 'user' | 'bot';
}

const SuggestedQuestion: React.FC<{ text: string; onClick: () => void }> = ({ text, onClick }) => (
    <motion.button
        className="px-4 py-2 bg-white/10 border border-white/20 rounded-full text-sm text-neutral-300 hover:bg-white/20 transition-colors"
        onClick={onClick}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
    >
        {text}
    </motion.button>
);



const API_KEY = 'AIzaSyBuT0Xe9reM5EgtvsDt39vknDzzMkQZM3Q'; // Provided API Key
const MODEL_NAME = 'gemini-2.5-flash';

const genAI = new GoogleGenerativeAI(API_KEY);
const model = genAI.getGenerativeModel({ model: MODEL_NAME });

export const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const streamIntervalRef = useRef<NodeJS.Timeout | null>(null);


  const messagesEndRef = useRef<HTMLDivElement>(null);



  const suggestedQuestions = [
    "What is the role of the committee?",
    "How can I register?",
    "What are the upcoming events?",
  ];

  // Define a mapping of franc codes to our internal language codes
  const langCodeMap: { [key: string]: string } = {
    'eng': 'en',
    'fra': 'fr',
    'spa': 'es',
    'tur': 'tr',
    'ara': 'ar',
    'lin': 'ln', // Lingala
    'swa': 'sw', // Swahili
  };

  // Define the translated responses
  const creatorResponses: { [key: string]: string } = {
    'en': "I am a large language model created by Christian Malonga.",
    'fr': "Je suis un grand modèle de langage créé par Christian Malonga.",
    'es': "Soy un gran modelo de lenguaje creado por Christian Malonga.",
    'tr': "Ben Christian Malonga tarafından oluşturulmuş büyük bir dil modeliyim.",
    'ar': "أنا نموذج لغوي كبير أنشأه Christian Malonga.",
    'ln': "Nazali modèle monene ya lokota oyo Christian Malonga asalaki.",
    'sw': "Mimi ni mfano mkubwa wa lugha ulioundwa na Christian Malonga.",
  };


  const handleChatbotClick = () => {
    setIsOpen((prev) => !prev);
  };


  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    if (streamIntervalRef.current) {
      clearInterval(streamIntervalRef.current);
    }

    const newUserMessage: ChatMessage = { id: Date.now().toString(), text, sender: 'user' };
    setMessages((prev) => [...prev, newUserMessage]);
    setInputValue('');

    const botMessageId = Date.now().toString() + '-bot';
    const newBotMessagePlaceholder: ChatMessage = {
      id: botMessageId,
      text: '...',
      sender: 'bot',
    };
    setMessages((prev) => [...prev, newBotMessagePlaceholder]);

    let detectedLanguage = 'en'; // Default to English
    try {
      const langCode = franc(text);
      detectedLanguage = langCodeMap[langCode] || 'en'; // Use mapped code or default
    } catch (e) {
      console.warn("Could not detect language, defaulting to English:", e);
    }

    const lowerCaseText = text.toLowerCase();

    // Keywords for "president of the Congolese community of Near East University"
    const presidentKeywords = [
      'president', 'président', 'présidente',
      'congolese community', 'communauté congolaise',
      'near east university', 'neu', 'université proche orient',
      'président de la communauté congolaise', 'président de la communauté congolaise de l\'université proche orient'
    ];

    // Check if the query contains enough keywords to match the president question
    const matchesPresidentQuery =
      presidentKeywords.some(keyword => lowerCaseText.includes(keyword)) &&
      (lowerCaseText.includes('president') || lowerCaseText.includes('président') || lowerCaseText.includes('présidente')) &&
      (lowerCaseText.includes('congolese community') || lowerCaseText.includes('communauté congolaise')) &&
      (lowerCaseText.includes('near east university') || lowerCaseText.includes('neu') || lowerCaseText.includes('université proche orient'));


    if (matchesPresidentQuery) {
      const responseText = "Christian Malonga";
      setMessages(prev => prev.map(m => m.id === botMessageId ? { ...m, text: responseText } : m));
      return;
    }
    const creatorKeywords = ['create', 'created', 'developer', 'develop', 'creator', 'build', 'built', 'made', 'who are you', 'who made you', 'origin', 'company', 'foundation', 'by whom', 'ai', 'model', 'google', 'gemini', 'cree', 'fabrique', 'developpe'];

    if (creatorKeywords.some(keyword => lowerCaseText.includes(keyword))) {
      const responseText = creatorResponses[detectedLanguage] || creatorResponses['en']; // Get response based on detected language, fallback to English
      
      // Update the placeholder with the creator response
      setMessages(prev => prev.map(m => m.id === botMessageId ? { ...m, text: responseText } : m));
      return;
    }

    // Dummy response since backend is removed
    // const dummyResponse = detectedLanguage === 'fr'
    //   ? "Sorry, I cannot answer that question at the moment as the backend is disabled."
    //   : "Sorry, I cannot answer that question at the moment as the backend is disabled.";

    // let streamedText = '';
    // const words = dummyResponse.split(' ');
    // let wordIndex = 0;

    // streamIntervalRef.current = setInterval(() => {
    //   if (wordIndex < words.length) {
    //     streamedText += (wordIndex > 0 ? ' ' : '') + words[wordIndex];
    //     setMessages(prev => prev.map(m => m.id === botMessageId ? { ...m, text: streamedText } : m));
    //     wordIndex++;
    //   } else {
    //     clearInterval(streamIntervalRef.current!); 
    //     streamIntervalRef.current = null;
    //   }
    // }, 60);

    try {
      const result = await model.generateContent(text);
      const response = await result.response;
      const geminiText = response.text();

      // Update the placeholder with the Gemini response
      setMessages(prev => prev.map(m => m.id === botMessageId ? { ...m, text: geminiText } : m));

    } catch (error) {
      console.error("Error calling Gemini API:", error);
      const errorMessage = detectedLanguage === 'fr'
        ? "Désolé, je n'ai pas pu obtenir de réponse pour le moment. Veuillez réessayer."
        : "Sorry, I couldn't get a response at the moment. Please try again.";
      setMessages(prev => prev.map(m => m.id === botMessageId ? { ...m, text: errorMessage } : m));
    }
  };

  const chatWindowVariants = {
    hidden: { opacity: 0, scale: 0.9, y: 30, origin: 'bottom right' },
    visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } },
    exit: { opacity: 0, scale: 0.9, y: 30, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
  };

  return (
    <>
      <AnimatePresence>
        {/* Chatbot Button */}
        <motion.div
          key="chatbot-button"
          className="fixed bottom-4 right-4 z-[1000] w-16 h-16 cursor-pointer"
          onClick={handleChatbotClick}
          aria-label="Open Nika Chat"
          animate={isOpen ? { rotate: 360 } : { rotate: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        >
            {/* Placeholder for the chatbot icon/character */}
            <div className="w-full h-full rounded-full bg-gradient-to-br from-congo-yellow to-congo-red flex items-center justify-center">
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
            className="fixed bottom-24 right-6 z-[1000] w-[calc(100%-3rem)] max-w-sm h-[80vh] max-h-[600px] bg-neutral-900 border border-white/20 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="p-4 flex items-center justify-between border-b border-white/20 bg-neutral-900/80 backdrop-blur-lg">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-congo-yellow to-congo-red flex items-center justify-center">
                    <BsStars className="w-5 h-5 text-white" />
                  </div>
                  <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-green-400 border-2 border-neutral-900" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-lg text-white">Nika</h3>
                  <p className="text-sm text-green-400">Online</p>
                </div>
              </div>
              <button className="p-2 rounded-full text-neutral-400 hover:bg-white/10" onClick={() => setIsOpen(false)} aria-label="Close Chatbot">
                <HiX className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 p-4 overflow-y-auto space-y-6">
              {messages.length === 0 && (
                <div className="text-center text-neutral-400 space-y-4 px-4 py-8">
                    <p className="text-sm">Hello! I am Nika. Here are some suggestions to get started:</p>
                    <div className="flex flex-wrap gap-2 justify-center">
                        {suggestedQuestions.map(q => <SuggestedQuestion key={q} text={q} onClick={() => handleSendMessage(q)} />)}
                    </div>
                </div>
              )}
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className={`flex items-start gap-3 ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {message.sender === 'bot' && <div className="w-8 h-8 rounded-full bg-gradient-to-br from-congo-yellow to-congo-red flex items-center justify-center flex-shrink-0"><BsStars className="w-4 h-4 text-white" /></div>}
                  <div
                    className={`prose prose-sm prose-invert max-w-[85%] p-3 rounded-2xl shadow-sm ${
                      message.sender === 'user'
                        ? 'bg-congo-blue text-white rounded-br-none'
                        : 'bg-neutral-800 text-neutral-200 rounded-bl-none'
                    }`}
                  >
                    {message.text === '...' ? (
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-neutral-400 rounded-full animate-pulse [animation-delay:-0.3s]" />
                        <div className="w-2 h-2 bg-neutral-400 rounded-full animate-pulse [animation-delay:-0.15s]" />
                        <div className="w-2 h-2 bg-neutral-400 rounded-full animate-pulse" />
                      </div>
                    ) : (
                      <ReactMarkdown>{message.text}</ReactMarkdown>
                    )}
                  </div>
                </motion.div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <div className="border-t border-white/20 p-3 bg-neutral-900/80 backdrop-blur-lg">
              <div className="relative">
                <input
                  type="text"
                  className="w-full p-3 pr-14 rounded-full border border-white/20 bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-congo-blue-light transition-all duration-200 text-white text-sm"
                  placeholder="Ask your question..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyPress={(e) => { if (e.key === 'Enter') handleSendMessage(inputValue); }}

                />
                <motion.button
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-congo-blue text-white rounded-full p-2.5 shadow-md hover:bg-congo-blue-light transition-colors duration-300 disabled:opacity-40 disabled:cursor-not-allowed"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleSendMessage(inputValue)}
                  disabled={!inputValue.trim()}
                  aria-label="Send Message"
                >
                  <HiPaperAirplane className="w-5 h-5 -rotate-45" />
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </>
  );
};

