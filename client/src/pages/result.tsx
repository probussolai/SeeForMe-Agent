import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, Mic, Send, RotateCcw, Volume2 } from "lucide-react";
import { useState, useEffect, useRef } from "react";

interface Message {
  id: string;
  role: "assistant" | "user";
  text: string;
  isAudioPlaying?: boolean;
}

export default function Result() {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const mode = searchParams.get("mode") || "document";
  
  const initialContent = mode === "document" 
    ? "The letter says: 'Dear Resident, We are writing to inform you about the upcoming maintenance work scheduled for your building next Tuesday. Please ensure all vehicles are removed from the front driveway by 8 AM.'"
    : "I see a bright modern office space. There is a wooden desk directly in front of you with a laptop and a coffee cup. To your right, there is a large window with sunlight streaming in. There is a potted plant in the far left corner.";

  const [messages, setMessages] = useState<Message[]>([
    { id: "1", role: "assistant", text: initialContent, isAudioPlaying: false }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isListening, setIsListening] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auto-speak the first message on load
  useEffect(() => {
    const timer = setTimeout(() => {
       speak(initialContent, "1");
    }, 1000);
    return () => {
      clearTimeout(timer);
      window.speechSynthesis.cancel();
    };
  }, []);

  const speak = (text: string, id: string) => {
    window.speechSynthesis.cancel();
    
    // Update state to show playing icon
    setMessages(prev => prev.map(m => ({ ...m, isAudioPlaying: m.id === id })));
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onend = () => {
      setMessages(prev => prev.map(m => ({ ...m, isAudioPlaying: false })));
    };
    
    window.speechSynthesis.speak(utterance);
  };

  const handleSend = () => {
    if (!inputValue.trim()) return;

    const userMsg: Message = { id: Date.now().toString(), role: "user", text: inputValue };
    setMessages(prev => [...prev, userMsg]);
    setInputValue("");

    // Simulate AI response
    setTimeout(() => {
      const responseText = "I can see that clearly. Would you like me to describe any specific details?";
      const aiMsg: Message = { id: (Date.now() + 1).toString(), role: "assistant", text: responseText };
      setMessages(prev => [...prev, aiMsg]);
      speak(responseText, aiMsg.id);
    }, 1500);
  };

  const handleMic = () => {
    setIsListening(true);
    // Simulate speech-to-text
    setTimeout(() => {
      setIsListening(false);
      setInputValue("Is there a chair?");
    }, 1500);
  };

  return (
    <Layout showBack showNav={false}>
      <div className="flex-1 flex flex-col relative bg-background">
        
        {/* Chat Header */}
        <div className="px-6 py-4 border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-10 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
              {mode === "document" ? "Reading Document" : "Describing Scene"}
            </h2>
            <span className="text-xs text-primary font-medium">98% Confidence</span>
          </div>
          <button 
             onClick={() => setLocation("/camera")}
             className="p-2 -mr-2 text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>

        {/* Messages List */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 pb-32">
          {messages.map((msg) => (
            <motion.div 
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div 
                className={`max-w-[85%] p-5 rounded-3xl relative group ${
                  msg.role === 'user' 
                    ? 'bg-secondary text-white rounded-tr-none' 
                    : 'bg-card border border-border text-foreground rounded-tl-none shadow-sm'
                }`}
              >
                {/* Assistant Avatar/Icon */}
                {msg.role === 'assistant' && (
                  <div className="absolute -top-3 -left-3 w-8 h-8 rounded-full bg-primary border-4 border-background flex items-center justify-center">
                    <div className="w-2 h-2 bg-black rounded-full" />
                  </div>
                )}

                <p className="text-lg leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                
                {msg.role === 'assistant' && (
                  <button 
                    onClick={() => speak(msg.text, msg.id)}
                    className="absolute -bottom-3 -right-3 w-10 h-10 rounded-full bg-muted border border-border flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition-transform"
                  >
                    {msg.isAudioPlaying ? (
                      <Volume2 className="w-5 h-5 text-primary animate-pulse" />
                    ) : (
                      <Play className="w-5 h-5 text-foreground ml-0.5" />
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-background border-t border-border z-20">
          <div className="flex items-center gap-3">
            <button 
              onClick={handleMic}
              className={`p-4 rounded-full transition-all active:scale-95 ${
                isListening ? 'bg-primary text-black animate-pulse' : 'bg-muted text-foreground'
              }`}
            >
              <Mic className="w-6 h-6" />
            </button>
            
            <div className="flex-1 bg-muted rounded-full px-5 py-2 flex items-center">
              <input 
                type="text" 
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder={isListening ? "Listening..." : "Ask a follow-up question..."}
                className="bg-transparent border-none outline-none w-full text-lg placeholder:text-muted-foreground/70 h-10"
                disabled={isListening}
              />
            </div>

            <button 
              onClick={handleSend}
              disabled={!inputValue.trim()}
              className="p-4 rounded-full bg-primary text-primary-foreground disabled:opacity-50 disabled:cursor-not-allowed hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/20"
            >
              <Send className="w-6 h-6 ml-0.5" />
            </button>
          </div>
        </div>

      </div>
    </Layout>
  );
}
