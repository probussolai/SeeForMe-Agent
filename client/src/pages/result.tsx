import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { motion } from "framer-motion";
import { Play, Pause, Mic, Send, RotateCcw, Volume2 } from "lucide-react";
import { useState, useEffect, useRef } from "react";

interface Message {
  id: number;
  role: string;
  content: string;
  isAudioPlaying?: boolean;
}

export default function Result() {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const conversationId = searchParams.get("conversationId");
  const mode = searchParams.get("mode") || "document";
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (conversationId) {
      fetchConversation();
    }
  }, [conversationId]);

  useEffect(() => {
    if (messages.length > 0) {
      const firstMessage = messages[0];
      if (firstMessage.role === "assistant") {
        const timer = setTimeout(() => {
          speak(firstMessage.content, firstMessage.id);
        }, 1000);
        return () => {
          clearTimeout(timer);
          window.speechSynthesis.cancel();
        };
      }
    }
  }, [messages.length > 0]);

  const fetchConversation = async () => {
    try {
      const response = await fetch(`/api/conversations/${conversationId}`);
      const data = await response.json();
      setMessages(data.messages || []);
      setIsLoading(false);
    } catch (error) {
      console.error("Failed to fetch conversation:", error);
      setIsLoading(false);
    }
  };

  const speak = (text: string, id: number) => {
    window.speechSynthesis.cancel();
    
    setMessages(prev => prev.map(m => ({ ...m, isAudioPlaying: m.id === id })));
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onend = () => {
      setMessages(prev => prev.map(m => ({ ...m, isAudioPlaying: false })));
    };
    
    window.speechSynthesis.speak(utterance);
  };

  const handleSend = async () => {
    if (!inputValue.trim() || !conversationId || isSending) return;

    const userMessage = inputValue;
    setInputValue("");
    setIsSending(true);

    setMessages(prev => [...prev, { 
      id: Date.now(), 
      role: "user", 
      content: userMessage 
    }]);

    try {
      const response = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userMessage, role: "user" }),
      });

      if (!response.ok) throw new Error("Failed to send message");

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";
      let fullResponse = "";

      const assistantMsgId = Date.now() + 1;
      setMessages(prev => [...prev, { 
        id: assistantMsgId, 
        role: "assistant", 
        content: "" 
      }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;

          try {
            const event = JSON.parse(line.slice(6));
            if (event.content) {
              fullResponse += event.content;
              setMessages(prev => prev.map(m => 
                m.id === assistantMsgId 
                  ? { ...m, content: fullResponse }
                  : m
              ));
            }
            if (event.done) {
              speak(fullResponse, assistantMsgId);
            }
          } catch (e) {
            // Ignore parse errors
          }
        }
      }

      setIsSending(false);
    } catch (error) {
      console.error("Error sending message:", error);
      setIsSending(false);
    }
  };

  const handleMic = () => {
    setIsListening(true);
    setTimeout(() => {
      setIsListening(false);
      setInputValue("Can you explain that in more detail?");
    }, 1500);
  };

  if (isLoading) {
    return (
      <Layout showBack showNav={false}>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout showBack showNav={false}>
      <div className="flex-1 flex flex-col relative bg-background">
        
        <div className="px-6 py-4 border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-10 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
              {mode === "document" ? "Reading Document" : "Describing Scene"}
            </h2>
            <span className="text-xs text-primary font-medium">AI Assistant</span>
          </div>
          <button 
             onClick={() => setLocation("/camera?mode=" + mode)}
             className="p-2 -mr-2 text-muted-foreground hover:text-foreground"
             data-testid="button-rescan"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>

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
                data-testid={`message-${msg.role}`}
              >
                {msg.role === 'assistant' && (
                  <div className="absolute -top-3 -left-3 w-8 h-8 rounded-full bg-primary border-4 border-background flex items-center justify-center">
                    <div className="w-2 h-2 bg-black rounded-full" />
                  </div>
                )}

                <p className="text-lg leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                
                {msg.role === 'assistant' && (
                  <button 
                    onClick={() => speak(msg.content, msg.id)}
                    className="absolute -bottom-3 -right-3 w-10 h-10 rounded-full bg-muted border border-border flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition-transform"
                    data-testid="button-play-audio"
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

        <div className="absolute bottom-0 left-0 right-0 p-4 bg-background border-t border-border z-20">
          <div className="flex items-center gap-3">
            <button 
              onClick={handleMic}
              disabled={isSending}
              className={`p-4 rounded-full transition-all active:scale-95 ${
                isListening ? 'bg-primary text-black animate-pulse' : 'bg-muted text-foreground'
              }`}
              data-testid="button-mic"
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
                disabled={isListening || isSending}
                data-testid="input-message"
              />
            </div>

            <button 
              onClick={handleSend}
              disabled={!inputValue.trim() || isSending}
              className="p-4 rounded-full bg-primary text-primary-foreground disabled:opacity-50 disabled:cursor-not-allowed hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/20"
              data-testid="button-send"
            >
              <Send className="w-6 h-6 ml-0.5" />
            </button>
          </div>
        </div>

      </div>
    </Layout>
  );
}
