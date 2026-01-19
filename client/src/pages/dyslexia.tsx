import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Volume2, Loader2, RefreshCw, Check, Sparkles } from "lucide-react";
import { useState, useRef, useEffect } from "react";

interface RewriteOption {
  id: string;
  label: string;
  description: string;
}

const rewriteOptions: RewriteOption[] = [
  { id: "professional", label: "More Professional", description: "Formal business tone" },
  { id: "casual", label: "More Casual", description: "Friendly, relaxed" },
  { id: "simpler", label: "Simpler", description: "Easy to understand" },
  { id: "formal", label: "More Formal", description: "Official language" },
  { id: "shorter", label: "Shorter", description: "Concise version" },
  { id: "friendly", label: "More Friendly", description: "Warm and personal" },
];

export default function Dyslexia() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<"camera" | "result" | "rewrite">("camera");
  const [originalText, setOriginalText] = useState("");
  const [rewrittenText, setRewrittenText] = useState("");
  const [isCapturing, setIsCapturing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRewriting, setIsRewriting] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [selectedTone, setSelectedTone] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error("Camera error:", error);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const captureAndAnalyze = async () => {
    if (!videoRef.current) return;

    setIsCapturing(true);

    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx?.drawImage(videoRef.current, 0, 0);
    const imageData = canvas.toDataURL("image/jpeg", 0.8);

    setIsProcessing(true);
    setIsCapturing(false);

    try {
      const response = await fetch("/api/analyze-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageData, mode: "document" }),
      });

      const data = await response.json();
      setOriginalText(data.content || "No text found");
      setStep("result");
      
      // Auto-speak the result
      setTimeout(() => speakText(data.content || "No text found"), 500);
    } catch (error) {
      console.error("Analysis error:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const speakText = async (text: string) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    setIsSpeaking(true);

    try {
      const response = await fetch("/api/text-to-speech", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice: "nova" }),
      });

      if (!response.ok) throw new Error("TTS failed");

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      audio.onended = () => {
        setIsSpeaking(false);
        URL.revokeObjectURL(audioUrl);
      };

      audio.onerror = () => {
        setIsSpeaking(false);
        fallbackSpeak(text);
      };

      await audio.play();
    } catch (error) {
      console.error("TTS error:", error);
      fallbackSpeak(text);
    }
  };

  const fallbackSpeak = (text: string) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onend = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const handleRewrite = async (tone: string) => {
    setSelectedTone(tone);
    setIsRewriting(true);
    setStep("rewrite");

    try {
      const response = await fetch("/api/rewrite-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: originalText, tone }),
      });

      const data = await response.json();
      setRewrittenText(data.rewritten || originalText);
      
      // Auto-speak the rewritten version
      setTimeout(() => speakText(data.rewritten || originalText), 500);
    } catch (error) {
      console.error("Rewrite error:", error);
      setRewrittenText(originalText);
    } finally {
      setIsRewriting(false);
    }
  };

  const resetToCamera = () => {
    setStep("camera");
    setOriginalText("");
    setRewrittenText("");
    setSelectedTone(null);
    startCamera();
  };

  return (
    <Layout showBack showNav={false}>
      <div className="flex-1 flex flex-col bg-background">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-border bg-background/80 backdrop-blur-sm">
          <h2 className="text-sm font-bold uppercase tracking-widest text-amber-500">
            Dyslexia Aid
          </h2>
          <span className="text-xs text-muted-foreground">Read, Listen & Rewrite</span>
        </div>

        <AnimatePresence mode="wait">
          {step === "camera" && (
            <motion.div
              key="camera"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col"
            >
              {/* Camera View */}
              <div className="flex-1 relative bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                
                {/* Scanning overlay */}
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute inset-8 border-2 border-amber-500/50 rounded-2xl" />
                  <div className="absolute inset-8 flex items-center justify-center">
                    <p className="bg-black/60 text-white px-4 py-2 rounded-lg text-sm">
                      Point at text to read
                    </p>
                  </div>
                </div>

                {isProcessing && (
                  <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
                    <div className="text-center">
                      <Loader2 className="w-12 h-12 text-amber-500 animate-spin mx-auto mb-4" />
                      <p className="text-white">Reading text...</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Capture Button */}
              <div className="p-6 flex justify-center">
                <button
                  onClick={captureAndAnalyze}
                  disabled={isCapturing || isProcessing}
                  className="w-20 h-20 rounded-full bg-amber-500 text-black flex items-center justify-center shadow-lg shadow-amber-500/30 active:scale-95 transition-transform disabled:opacity-50"
                  data-testid="button-capture"
                >
                  <Camera className="w-8 h-8" />
                </button>
              </div>
            </motion.div>
          )}

          {step === "result" && (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex-1 flex flex-col p-6 overflow-y-auto"
            >
              {/* Original Text */}
              <div className="bg-card border border-border rounded-2xl p-5 mb-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-lg">Original Text</h3>
                  <button
                    onClick={() => speakText(originalText)}
                    disabled={isSpeaking}
                    className="p-2 rounded-full bg-amber-500/20 text-amber-500"
                    data-testid="button-speak-original"
                  >
                    {isSpeaking ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Volume2 className="w-5 h-5" />
                    )}
                  </button>
                </div>
                <p className="text-foreground text-lg leading-relaxed whitespace-pre-wrap">
                  {originalText}
                </p>
              </div>

              {/* Rewrite Options */}
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                Rewrite Options
              </h3>
              
              <div className="grid grid-cols-2 gap-3 mb-6">
                {rewriteOptions.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => handleRewrite(option.id)}
                    className="bg-card hover:bg-muted border border-border p-4 rounded-xl text-left transition-all active:scale-95"
                    data-testid={`button-rewrite-${option.id}`}
                  >
                    <span className="block font-medium">{option.label}</span>
                    <span className="text-xs text-muted-foreground">{option.description}</span>
                  </button>
                ))}
              </div>

              {/* Scan Again */}
              <button
                onClick={resetToCamera}
                className="flex items-center justify-center gap-2 py-3 text-muted-foreground hover:text-foreground"
                data-testid="button-scan-again"
              >
                <RefreshCw className="w-4 h-4" />
                Scan Again
              </button>
            </motion.div>
          )}

          {step === "rewrite" && (
            <motion.div
              key="rewrite"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex-1 flex flex-col p-6 overflow-y-auto"
            >
              {isRewriting ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center">
                    <Loader2 className="w-12 h-12 text-amber-500 animate-spin mx-auto mb-4" />
                    <p className="text-muted-foreground">Rewriting text...</p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Rewritten Text */}
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-5 mb-6">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Check className="w-5 h-5 text-amber-500" />
                        <h3 className="font-bold text-lg text-amber-500">
                          {rewriteOptions.find(o => o.id === selectedTone)?.label}
                        </h3>
                      </div>
                      <button
                        onClick={() => speakText(rewrittenText)}
                        disabled={isSpeaking}
                        className="p-2 rounded-full bg-amber-500/20 text-amber-500"
                        data-testid="button-speak-rewritten"
                      >
                        {isSpeaking ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <Volume2 className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                    <p className="text-foreground text-lg leading-relaxed whitespace-pre-wrap">
                      {rewrittenText}
                    </p>
                  </div>

                  {/* Other Options */}
                  <h3 className="font-bold mb-3">Try another style</h3>
                  <div className="grid grid-cols-3 gap-2 mb-6">
                    {rewriteOptions.filter(o => o.id !== selectedTone).map((option) => (
                      <button
                        key={option.id}
                        onClick={() => handleRewrite(option.id)}
                        className="bg-card border border-border p-3 rounded-xl text-center transition-all active:scale-95"
                        data-testid={`button-rewrite-alt-${option.id}`}
                      >
                        <span className="block text-sm font-medium">{option.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 mt-auto">
                    <button
                      onClick={() => setStep("result")}
                      className="flex-1 py-3 border border-border rounded-xl text-muted-foreground"
                    >
                      View Original
                    </button>
                    <button
                      onClick={resetToCamera}
                      className="flex-1 py-3 bg-amber-500 text-black rounded-xl font-medium"
                      data-testid="button-new-scan"
                    >
                      New Scan
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
}
