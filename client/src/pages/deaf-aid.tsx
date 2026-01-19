import { Layout } from "@/components/layout";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, MicOff, Trash2, Volume2, Loader2, Settings } from "lucide-react";
import { useState, useRef, useEffect } from "react";

interface Transcript {
  id: number;
  text: string;
  timestamp: Date;
  isFinal: boolean;
}

export default function DeafAid() {
  const [isListening, setIsListening] = useState(false);
  const [transcripts, setTranscripts] = useState<Transcript[]>([]);
  const [currentText, setCurrentText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [fontSize, setFontSize] = useState<"normal" | "large" | "xlarge">("large");
  const [showSettings, setShowSettings] = useState(false);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [transcripts, currentText]);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, []);

  const startListening = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setIsListening(true);

      // Start recording loop
      startRecordingCycle();
    } catch (error) {
      console.error("Microphone error:", error);
    }
  };

  const startRecordingCycle = () => {
    if (!streamRef.current) return;

    const mediaRecorder = new MediaRecorder(streamRef.current, {
      mimeType: MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4"
    });
    mediaRecorderRef.current = mediaRecorder;
    chunksRef.current = [];

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunksRef.current.push(e.data);
      }
    };

    mediaRecorder.onstop = async () => {
      if (chunksRef.current.length > 0) {
        const audioBlob = new Blob(chunksRef.current, { type: "audio/webm" });
        await processAudio(audioBlob);
      }
      
      // Continue recording if still listening
      if (isListening && streamRef.current) {
        startRecordingCycle();
      }
    };

    mediaRecorder.start();

    // Stop and process every 5 seconds
    intervalRef.current = setTimeout(() => {
      if (mediaRecorder.state === "recording") {
        mediaRecorder.stop();
      }
    }, 5000);
  };

  const stopListening = () => {
    setIsListening(false);
    
    if (intervalRef.current) {
      clearTimeout(intervalRef.current);
      intervalRef.current = null;
    }

    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    // Finalize current text
    if (currentText) {
      setTranscripts(prev => [...prev, {
        id: Date.now(),
        text: currentText,
        timestamp: new Date(),
        isFinal: true,
      }]);
      setCurrentText("");
    }
  };

  const processAudio = async (audioBlob: Blob) => {
    setIsProcessing(true);

    try {
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      
      reader.onloadend = async () => {
        const base64Audio = reader.result as string;

        const response = await fetch("/api/transcribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ audio: base64Audio }),
        });

        const data = await response.json();
        const text = data.text?.trim();
        
        if (text) {
          // Add to transcripts
          setTranscripts(prev => [...prev, {
            id: Date.now(),
            text,
            timestamp: new Date(),
            isFinal: true,
          }]);
        }

        setIsProcessing(false);
      };
    } catch (error) {
      console.error("Transcription error:", error);
      setIsProcessing(false);
    }
  };

  const clearTranscripts = () => {
    setTranscripts([]);
    setCurrentText("");
  };

  const getFontSizeClass = () => {
    switch (fontSize) {
      case "normal": return "text-xl";
      case "large": return "text-2xl";
      case "xlarge": return "text-4xl";
    }
  };

  return (
    <Layout showBack showNav={false}>
      <div className="flex-1 flex flex-col bg-background">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-border bg-background/80 backdrop-blur-sm flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-widest text-emerald-500">
              Deaf Aid
            </h2>
            <span className="text-xs text-muted-foreground">
              Live Speech to Text
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={clearTranscripts}
              className="p-2 rounded-full text-muted-foreground hover:text-foreground"
              data-testid="button-clear-transcripts"
            >
              <Trash2 className="w-5 h-5" />
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="p-2 rounded-full text-muted-foreground hover:text-foreground"
              data-testid="button-settings"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Transcript Display */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6"
        >
          {transcripts.length === 0 && !isListening && (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <div className="w-24 h-24 rounded-full bg-emerald-500/20 flex items-center justify-center mb-6">
                <Mic className="w-10 h-10 text-emerald-500" />
              </div>
              <h3 className="text-2xl font-bold mb-3">Ready to Listen</h3>
              <p className="text-muted-foreground max-w-[280px]">
                Tap the button below to start converting speech to text in real-time
              </p>
            </div>
          )}

          {(transcripts.length > 0 || currentText) && (
            <div className="space-y-4">
              {transcripts.map((transcript) => (
                <motion.div
                  key={transcript.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-card border border-border rounded-2xl p-5"
                >
                  <p className={`text-foreground leading-relaxed ${getFontSizeClass()}`}>
                    {transcript.text}
                  </p>
                  <span className="text-xs text-muted-foreground mt-2 block">
                    {transcript.timestamp.toLocaleTimeString()}
                  </span>
                </motion.div>
              ))}
              
              {/* Live text indicator */}
              {isListening && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-5"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                    <span className="text-xs font-medium text-emerald-500 uppercase tracking-widest">
                      Listening...
                    </span>
                    {isProcessing && (
                      <Loader2 className="w-4 h-4 text-emerald-500 animate-spin ml-auto" />
                    )}
                  </div>
                  {currentText && (
                    <p className={`text-foreground leading-relaxed ${getFontSizeClass()}`}>
                      {currentText}
                    </p>
                  )}
                </motion.div>
              )}
            </div>
          )}
        </div>

        {/* Control Bar */}
        <div className="p-6 border-t border-border bg-background">
          <div className="flex items-center justify-center gap-6">
            <button
              onClick={isListening ? stopListening : startListening}
              className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-all ${
                isListening 
                  ? "bg-red-500 text-white shadow-red-500/30 animate-pulse" 
                  : "bg-emerald-500 text-white shadow-emerald-500/30"
              }`}
              data-testid="button-toggle-listen"
            >
              {isListening ? (
                <MicOff className="w-8 h-8" />
              ) : (
                <Mic className="w-8 h-8" />
              )}
            </button>
          </div>
          
          <p className="text-center text-sm text-muted-foreground mt-4">
            {isListening ? "Tap to stop" : "Tap to start listening"}
          </p>
        </div>

        {/* Settings Modal */}
        <AnimatePresence>
          {showSettings && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 z-50 flex items-end"
              onClick={() => setShowSettings(false)}
            >
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                className="bg-background w-full rounded-t-3xl p-6"
                onClick={(e) => e.stopPropagation()}
              >
                <h3 className="font-bold text-xl mb-6">Display Settings</h3>
                
                <div className="mb-6">
                  <label className="text-sm font-medium text-muted-foreground mb-3 block">
                    Text Size
                  </label>
                  <div className="flex gap-3">
                    {[
                      { id: "normal", label: "Normal", preview: "Aa" },
                      { id: "large", label: "Large", preview: "Aa" },
                      { id: "xlarge", label: "X-Large", preview: "Aa" },
                    ].map((size) => (
                      <button
                        key={size.id}
                        onClick={() => setFontSize(size.id as any)}
                        className={`flex-1 p-4 rounded-xl border transition-all ${
                          fontSize === size.id
                            ? "bg-emerald-500 text-white border-emerald-500"
                            : "bg-card border-border"
                        }`}
                        data-testid={`button-size-${size.id}`}
                      >
                        <span className={`block ${
                          size.id === "normal" ? "text-lg" : 
                          size.id === "large" ? "text-2xl" : "text-3xl"
                        }`}>
                          {size.preview}
                        </span>
                        <span className="text-xs mt-1 block">{size.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => setShowSettings(false)}
                  className="w-full py-3 bg-emerald-500 text-white rounded-xl font-medium"
                >
                  Done
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
}
