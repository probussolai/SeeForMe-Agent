import { useLocation } from "wouter";
import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Camera, RefreshCw } from "lucide-react";

export default function CameraView() {
  const [location, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const mode = (searchParams.get("mode") as "document" | "scene") || "document";
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    startCamera();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "environment" } 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      setError("Camera access denied. Please enable camera permissions.");
      console.error("Camera error:", err);
    }
  };

  const captureImage = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    
    ctx.drawImage(video, 0, 0);
    const imageDataUrl = canvas.toDataURL("image/jpeg", 0.8);

    setIsProcessing(true);

    try {
      const response = await fetch("/api/analyze-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageDataUrl, mode }),
      });

      const data = await response.json();
      
      const convResponse = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          title: mode === "document" ? "Document Scan" : "Scene Description" 
        }),
      });
      const conversation = await convResponse.json();

      await fetch(`/api/conversations/${conversation.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          role: "assistant", 
          content: data.content 
        }),
      });

      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }

      setLocation(`/result?conversationId=${conversation.id}&mode=${mode}`);
    } catch (error) {
      console.error("Analysis error:", error);
      setError("Failed to analyze image. Please try again.");
      setIsProcessing(false);
    }
  };

  if (error && !stream) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-destructive mb-4">{error}</p>
          <button 
            onClick={() => setLocation("/")}
            className="px-6 py-3 bg-primary text-primary-foreground rounded-full font-bold"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col font-sans overflow-hidden">
      <div className="w-full max-w-md h-[100dvh] mx-auto flex flex-col relative bg-black shadow-2xl overflow-hidden">
        
        <video 
          ref={videoRef}
          autoPlay 
          playsInline 
          className="absolute inset-0 w-full h-full object-cover z-0"
        />
        <canvas ref={canvasRef} className="hidden" />

        <div className="absolute top-0 left-0 right-0 p-6 z-20 flex justify-between items-start bg-gradient-to-b from-black/80 to-transparent h-32">
          <button 
            onClick={() => {
              if (stream) {
                stream.getTracks().forEach(track => track.stop());
              }
              setLocation("/");
            }}
            className="p-3 bg-black/40 backdrop-blur-md rounded-full text-white hover:bg-black/60 transition-colors tap-target-lg"
            data-testid="button-back"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          
          <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-full">
            <p className="text-sm font-medium">
              {mode === "document" ? "Read Mode" : "Describe Mode"}
            </p>
          </div>
        </div>

        {isProcessing && (
          <div className="absolute inset-0 bg-background/50 backdrop-blur-sm flex flex-col items-center justify-center z-50">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            >
              <RefreshCw className="w-12 h-12 text-primary" />
            </motion.div>
            <p className="mt-4 font-display font-bold text-lg">Analyzing...</p>
          </div>
        )}

        <div className="mt-auto p-8 flex flex-col items-center gap-6 z-10">
          <p className="bg-black/60 text-white px-4 py-2 rounded-full text-sm font-medium backdrop-blur-md">
            {mode === "document" ? "Align text within frame" : "Point at surroundings"}
          </p>

          <button
            onClick={captureImage}
            disabled={isProcessing || !stream}
            className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center relative group active:scale-95 transition-transform disabled:opacity-50"
            aria-label="Capture"
            data-testid="button-capture"
          >
            <div className="w-16 h-16 bg-white rounded-full group-hover:bg-primary transition-colors flex items-center justify-center">
              <Camera className="w-8 h-8 text-black" />
            </div>
          </button>
        </div>

      </div>
    </div>
  );
}
