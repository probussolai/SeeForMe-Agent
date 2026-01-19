import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Mic, Volume2, Loader2, RefreshCw, ArrowRightLeft, Check } from "lucide-react";
import { useState, useRef, useEffect } from "react";

interface Language {
  code: string;
  name: string;
  flag: string;
}

const languages: Language[] = [
  { code: "es", name: "Spanish", flag: "🇪🇸" },
  { code: "fr", name: "French", flag: "🇫🇷" },
  { code: "de", name: "German", flag: "🇩🇪" },
  { code: "it", name: "Italian", flag: "🇮🇹" },
  { code: "pt", name: "Portuguese", flag: "🇵🇹" },
  { code: "zh", name: "Chinese", flag: "🇨🇳" },
  { code: "ja", name: "Japanese", flag: "🇯🇵" },
  { code: "ko", name: "Korean", flag: "🇰🇷" },
  { code: "ar", name: "Arabic", flag: "🇸🇦" },
  { code: "hi", name: "Hindi", flag: "🇮🇳" },
];

export default function Translate() {
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<"camera" | "listen">("camera");
  const [step, setStep] = useState<"input" | "result">("input");
  const [originalText, setOriginalText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [targetLanguage, setTargetLanguage] = useState<Language>(languages[0]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (mode === "camera") {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [mode]);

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

  const captureAndTranslate = async () => {
    if (!videoRef.current) return;

    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx?.drawImage(videoRef.current, 0, 0);
    const imageData = canvas.toDataURL("image/jpeg", 0.8);

    setIsProcessing(true);

    try {
      // First, extract text from image
      const ocrResponse = await fetch("/api/analyze-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageData, mode: "document" }),
      });
      const ocrData = await ocrResponse.json();
      const extractedText = ocrData.content || "";
      setOriginalText(extractedText);

      // Then translate
      const translateResponse = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          text: extractedText, 
          targetLanguage: targetLanguage.name 
        }),
      });
      const translateData = await translateResponse.json();
      setTranslatedText(translateData.translated || extractedText);
      setStep("result");
      
      // Auto-speak the translation
      setTimeout(() => speakText(translateData.translated || extractedText), 500);
    } catch (error) {
      console.error("Translation error:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const startListening = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const mediaRecorder = new MediaRecorder(stream, {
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
        const audioBlob = new Blob(chunksRef.current, { type: "audio/webm" });
        stream.getTracks().forEach(track => track.stop());
        await processAudio(audioBlob);
      };

      mediaRecorder.start();
      setIsListening(true);

      // Auto-stop after 10 seconds
      setTimeout(() => {
        if (mediaRecorderRef.current?.state === "recording") {
          stopListening();
        }
      }, 10000);
    } catch (error) {
      console.error("Microphone error:", error);
    }
  };

  const stopListening = () => {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    setIsListening(false);
  };

  const processAudio = async (audioBlob: Blob) => {
    setIsProcessing(true);

    try {
      // Convert to base64
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      
      reader.onloadend = async () => {
        const base64Audio = reader.result as string;

        // Transcribe audio
        const transcribeResponse = await fetch("/api/transcribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ audio: base64Audio }),
        });
        const transcribeData = await transcribeResponse.json();
        const transcribedText = transcribeData.text || "";
        setOriginalText(transcribedText);

        // Translate
        const translateResponse = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            text: transcribedText, 
            targetLanguage: targetLanguage.name 
          }),
        });
        const translateData = await translateResponse.json();
        setTranslatedText(translateData.translated || transcribedText);
        setStep("result");
        
        // Auto-speak
        setTimeout(() => speakText(translateData.translated || transcribedText), 500);
        setIsProcessing(false);
      };
    } catch (error) {
      console.error("Processing error:", error);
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

      await audio.play();
    } catch (error) {
      console.error("TTS error:", error);
      setIsSpeaking(false);
    }
  };

  const reset = () => {
    setStep("input");
    setOriginalText("");
    setTranslatedText("");
    if (mode === "camera") {
      startCamera();
    }
  };

  return (
    <Layout showBack showNav={false}>
      <div className="flex-1 flex flex-col bg-background">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-border bg-background/80 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-widest text-blue-500">
                Live Translation
              </h2>
              <span className="text-xs text-muted-foreground">
                {mode === "camera" ? "Scan text" : "Speak to translate"}
              </span>
            </div>
            
            {/* Language Selector */}
            <button
              onClick={() => setShowLanguagePicker(true)}
              className="flex items-center gap-2 bg-card border border-border px-3 py-2 rounded-xl"
              data-testid="button-select-language"
            >
              <span className="text-xl">{targetLanguage.flag}</span>
              <span className="text-sm font-medium">{targetLanguage.name}</span>
            </button>
          </div>
        </div>

        {/* Mode Toggle */}
        <div className="px-6 py-3 flex gap-2">
          <button
            onClick={() => { setMode("camera"); reset(); }}
            className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-2 transition-all ${
              mode === "camera" 
                ? "bg-blue-500 text-white" 
                : "bg-card border border-border text-muted-foreground"
            }`}
            data-testid="button-mode-camera"
          >
            <Camera className="w-4 h-4" />
            Camera
          </button>
          <button
            onClick={() => { setMode("listen"); reset(); }}
            className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-2 transition-all ${
              mode === "listen" 
                ? "bg-blue-500 text-white" 
                : "bg-card border border-border text-muted-foreground"
            }`}
            data-testid="button-mode-listen"
          >
            <Mic className="w-4 h-4" />
            Listen
          </button>
        </div>

        <AnimatePresence mode="wait">
          {step === "input" ? (
            <motion.div
              key="input"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col"
            >
              {mode === "camera" ? (
                <>
                  {/* Camera View */}
                  <div className="flex-1 relative bg-black">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    
                    <div className="absolute inset-0 pointer-events-none">
                      <div className="absolute inset-8 border-2 border-blue-500/50 rounded-2xl" />
                      <div className="absolute top-12 left-0 right-0 flex justify-center">
                        <div className="bg-black/60 text-white px-4 py-2 rounded-lg flex items-center gap-2">
                          <ArrowRightLeft className="w-4 h-4 text-blue-400" />
                          <span className="text-sm">Translate to {targetLanguage.name}</span>
                        </div>
                      </div>
                    </div>

                    {isProcessing && (
                      <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
                        <div className="text-center">
                          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
                          <p className="text-white">Translating...</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Capture Button */}
                  <div className="p-6 flex justify-center">
                    <button
                      onClick={captureAndTranslate}
                      disabled={isProcessing}
                      className="w-20 h-20 rounded-full bg-blue-500 text-white flex items-center justify-center shadow-lg shadow-blue-500/30 active:scale-95 transition-transform disabled:opacity-50"
                      data-testid="button-capture-translate"
                    >
                      <Camera className="w-8 h-8" />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Listen View */}
                  <div className="flex-1 flex flex-col items-center justify-center p-6">
                    <motion.div
                      animate={isListening ? { scale: [1, 1.1, 1] } : {}}
                      transition={{ repeat: Infinity, duration: 1.5 }}
                      className={`w-32 h-32 rounded-full flex items-center justify-center mb-8 ${
                        isListening ? "bg-blue-500" : "bg-card border border-border"
                      }`}
                    >
                      <Mic className={`w-12 h-12 ${isListening ? "text-white" : "text-muted-foreground"}`} />
                    </motion.div>

                    <h3 className="text-xl font-bold mb-2">
                      {isListening ? "Listening..." : "Tap to speak"}
                    </h3>
                    <p className="text-muted-foreground text-center mb-8">
                      {isListening 
                        ? "Speak now, I'll translate to " + targetLanguage.name
                        : "I'll listen and translate to " + targetLanguage.name
                      }
                    </p>

                    {isProcessing && (
                      <div className="flex items-center gap-2 text-blue-500">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Translating...</span>
                      </div>
                    )}
                  </div>

                  {/* Listen Button */}
                  <div className="p-6 flex justify-center">
                    <button
                      onClick={isListening ? stopListening : startListening}
                      disabled={isProcessing}
                      className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-transform disabled:opacity-50 ${
                        isListening 
                          ? "bg-red-500 text-white shadow-red-500/30" 
                          : "bg-blue-500 text-white shadow-blue-500/30"
                      }`}
                      data-testid="button-listen-translate"
                    >
                      <Mic className="w-8 h-8" />
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col p-6 overflow-y-auto"
            >
              {/* Original Text */}
              <div className="bg-card border border-border rounded-2xl p-5 mb-4">
                <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                  Original
                </h3>
                <p className="text-foreground text-lg leading-relaxed">
                  {originalText}
                </p>
              </div>

              {/* Translated Text */}
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-5 mb-6 flex-1">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{targetLanguage.flag}</span>
                    <h3 className="font-bold text-lg text-blue-500">
                      {targetLanguage.name}
                    </h3>
                  </div>
                  <button
                    onClick={() => speakText(translatedText)}
                    disabled={isSpeaking}
                    className="p-2 rounded-full bg-blue-500/20 text-blue-500"
                    data-testid="button-speak-translation"
                  >
                    {isSpeaking ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Volume2 className="w-5 h-5" />
                    )}
                  </button>
                </div>
                <p className="text-foreground text-xl leading-relaxed">
                  {translatedText}
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => setShowLanguagePicker(true)}
                  className="flex-1 py-3 border border-border rounded-xl text-muted-foreground flex items-center justify-center gap-2"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                  Change Language
                </button>
                <button
                  onClick={reset}
                  className="flex-1 py-3 bg-blue-500 text-white rounded-xl font-medium flex items-center justify-center gap-2"
                  data-testid="button-translate-again"
                >
                  <RefreshCw className="w-4 h-4" />
                  Translate Again
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Language Picker Modal */}
        <AnimatePresence>
          {showLanguagePicker && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 z-50 flex items-end"
              onClick={() => setShowLanguagePicker(false)}
            >
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                className="bg-background w-full rounded-t-3xl p-6 max-h-[70vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <h3 className="font-bold text-xl mb-4">Translate to</h3>
                <div className="grid grid-cols-2 gap-3">
                  {languages.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        setTargetLanguage(lang);
                        setShowLanguagePicker(false);
                      }}
                      className={`p-4 rounded-xl flex items-center gap-3 transition-all ${
                        targetLanguage.code === lang.code
                          ? "bg-blue-500 text-white"
                          : "bg-card border border-border"
                      }`}
                      data-testid={`button-lang-${lang.code}`}
                    >
                      <span className="text-2xl">{lang.flag}</span>
                      <span className="font-medium">{lang.name}</span>
                      {targetLanguage.code === lang.code && (
                        <Check className="w-5 h-5 ml-auto" />
                      )}
                    </button>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
}
