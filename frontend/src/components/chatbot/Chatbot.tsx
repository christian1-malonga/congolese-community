import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { useTranslation } from "react-i18next";
import { HiX, HiPaperAirplane } from "react-icons/hi";
import { BsStars } from "react-icons/bs";
import ReactMarkdown from "react-markdown";
import { API_BASE_URL } from "@/api/api";

interface ChatMessage {
  id: string;
  text: string;
  sender: "user" | "bot";
}

const promptKeys = [
  "chatbot.prompt_help",
  "chatbot.prompt_know",
  "chatbot.prompt_assist",
];

const getGreetingKey = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "chatbot.greeting_morning";
  if (hour < 18) return "chatbot.greeting_afternoon";
  if (hour < 22) return "chatbot.greeting_evening";
  return "chatbot.greeting_hello";
};

export function Chatbot() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [promptIndex, setPromptIndex] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);

  const greetingKey = useMemo(getGreetingKey, [isOpen]);
  const prompt = t(promptKeys[promptIndex % promptKeys.length]);
  const greeting = t(greetingKey);

  useEffect(() => {
    if (!isOpen || messages.length) return;
    const interval = window.setInterval(() => setPromptIndex((index) => index + 1), 6500);
    return () => window.clearInterval(interval);
  }, [isOpen, messages.length]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;
    const cleanText = text.trim();
    const botId = `${Date.now()}-bot`;

    setMessages((previous) => [
      ...previous,
      { id: Date.now().toString(), text: cleanText, sender: "user" },
      { id: botId, text: "...", sender: "bot" },
    ]);
    setInputValue("");
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/chatbot/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: cleanText }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `Server error: ${response.status}`);
      setMessages((previous) => previous.map((message) => (
        message.id === botId
          ? { ...message, text: data.reply || t("chatbot.error_response") }
          : message
      )));
    } catch (error) {
      console.error("Chatbot error:", error);
      setMessages((previous) => previous.map((message) => (
        message.id === botId
          ? { ...message, text: t("chatbot.error_connection") }
          : message
      )));
    } finally {
      setIsLoading(false);
    }
  };

  const panelVariants: Variants = {
    hidden: { opacity: 0, y: 18 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.24, ease: "easeOut" } },
    exit: { opacity: 0, y: 18, transition: { duration: 0.16 } },
  };

  return (
    <>
      {/* The floating launcher is intentionally unchanged. */}
      <motion.div
        key="chatbot-button"
        className={`fixed bottom-4 right-4 z-[1000] h-16 w-16 cursor-pointer sm:bottom-6 sm:right-6 ${isOpen ? 'hidden sm:block' : ''}`}
        onClick={() => setIsOpen((previous) => !previous)}
        aria-label={t("chatbot.open")}
        animate={isOpen ? { rotate: 360 } : { rotate: 0 }}
        transition={{ duration: 0.5, ease: "easeInOut" }}
      >
        <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-congo-yellow to-congo-red shadow-lg transition-shadow hover:shadow-xl">
          <BsStars className="h-7 w-7 text-white" />
        </div>
      </motion.div>

      <AnimatePresence>
        {isOpen && (
          <motion.section
            variants={panelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            aria-label={t("chatbot.name")}
            className="fixed inset-x-0 bottom-0 z-[999] flex h-[min(700px,calc(100dvh-1rem))] max-h-[calc(100dvh-1rem)] w-full flex-col overflow-hidden rounded-t-xl border border-[#353535] bg-[#151515] pb-[env(safe-area-inset-bottom)] text-[#f4f1ec] shadow-[0_-20px_65px_rgba(0,0,0,0.38)] sm:inset-x-auto sm:bottom-24 sm:right-6 sm:h-[min(640px,calc(100dvh-8rem))] sm:max-h-[calc(100dvh-8rem)] sm:w-[min(410px,calc(100vw-3rem))] sm:rounded-xl"
          >
            <header className="flex shrink-0 items-center justify-between border-b border-[#2c2c2c] px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#292929] text-[#e48a62]">
                  <BsStars className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-heading text-[15px] font-semibold tracking-tight text-[#f4f1ec]">{t("chatbot.name")}</h2>
                  <p className="mt-0.5 text-[11px] text-[#99948e]">{t("chatbot.assistant_label")}</p>
                </div>
              </div>
              <button type="button" onClick={() => setIsOpen(false)} aria-label={t("chatbot.close")} className="rounded-lg p-2 text-[#aaa49c] transition-colors hover:bg-[#282828] hover:text-white">
                <HiX className="h-5 w-5" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto bg-[#151515] px-5 py-6 sm:px-8 sm:py-8">
              {messages.length === 0 ? (
                <div className="flex min-h-full flex-col items-center justify-center text-center">
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-full bg-[#292929] text-[#e48a62]">
                    <BsStars className="h-5 w-5" />
                  </div>
                  <motion.h1
                    key={greeting}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.42 }}
                    className="max-w-[410px] font-heading text-[28px] font-medium leading-tight tracking-[-0.035em] text-[#f4f1ec] sm:text-[34px]"
                  >
                    {greeting}
                  </motion.h1>
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={prompt}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      transition={{ duration: 0.35 }}
                      className="mt-4 max-w-[330px] text-[14px] leading-6 text-[#aaa49c]"
                    >
                      {prompt}
                    </motion.p>
                  </AnimatePresence>
                </div>
              ) : (
                <div className="mx-auto max-w-[350px] space-y-7">
                  {messages.map((message) => (
                    <motion.div key={message.id} initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} className={message.sender === "user" ? "flex justify-end" : "flex items-start justify-start gap-2.5"}>
                      {message.sender === "bot" && <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#292929] text-[#e48a62]"><BsStars className="h-3.5 w-3.5" /></div>}
                      <div className={message.sender === "user" ? "max-w-[84%] break-words rounded-2xl rounded-br-md bg-[#303030] px-4 py-3 text-[14px] leading-6 text-[#f4f1ec] [overflow-wrap:anywhere]" : "max-w-[88%] break-words text-[14px] leading-7 text-[#e6e1da] [overflow-wrap:anywhere]"}>
                        {message.text === "..." ? (
                          <span className="flex gap-1 py-2"><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#e48a62]" /><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#d8aa55] [animation-delay:150ms]" /><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#a8a29a] [animation-delay:300ms]" /></span>
                        ) : <ReactMarkdown>{message.text}</ReactMarkdown>}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
              <div ref={endRef} />
            </div>

            <footer className="shrink-0 bg-[#151515] px-4 pb-3 pt-2 sm:px-5">
              <form onSubmit={(event) => { event.preventDefault(); handleSendMessage(inputValue); }}>
                <div className="rounded-xl border border-[#404040] bg-[#202020] px-2.5 py-2 transition-colors focus-within:border-[#77716a]">
                  <div className="flex items-end gap-2">
                    <textarea value={inputValue} onChange={(event) => setInputValue(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); handleSendMessage(inputValue); } }} placeholder={t("chatbot.placeholder")} rows={1} className="max-h-20 min-h-8 flex-1 resize-none border-0 bg-transparent px-1 py-0 text-[13px] leading-5 text-[#f4f1ec] outline-none placeholder:text-[#817c76]" />
                    <button type="submit" disabled={!inputValue.trim() || isLoading} aria-label={t("chatbot.send")} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#e48a62] text-[#171717] transition-colors hover:bg-[#f0a17e] disabled:cursor-not-allowed disabled:opacity-30">
                      <HiPaperAirplane className="h-4 w-4 -rotate-45" />
                    </button>
                  </div>
                </div>
              </form>
              <p className="pt-2 text-center text-[9px] text-[#77716a]">{t("chatbot.powered_by_prefix")} <span className="text-[#aaa49c]">{t("chatbot.name")}</span></p>
            </footer>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}

export default Chatbot;
