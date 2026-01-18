import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { CameraOverlay } from "@/components/camera-overlay";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft } from "lucide-react";

export default function CameraView() {
  const [location, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const mode = (searchParams.get("mode") as "document" | "scene") || "document";
  
  const [isProcessing, setIsProcessing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Start "camera"
  useEffect(() => {
    // In a real app, this would be navigator.mediaDevices.getUserMedia
    // Here we just ensure the video element exists
  }, []);

  const handleCapture = () => {
    setIsProcessing(true);
    // Simulate AI processing time
    setTimeout(() => {
      setIsProcessing(false);
      setLocation(`/result?mode=${mode}`);
    }, 2500);
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col font-sans overflow-hidden">
      <div className="w-full max-w-md h-[100dvh] mx-auto flex flex-col relative bg-black shadow-2xl overflow-hidden">
        
        {/* Camera Feed Simulation */}
        <div className="absolute inset-0 z-0">
          <img 
            src={mode === "document" 
              ? "https://images.unsplash.com/photo-1544980995-26a3ba878d6b?auto=format&fit=crop&q=80&w=1000" // Open book/text
              : "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=1000" // Office/Room
            }
            alt="Camera Feed"
            className="w-full h-full object-cover opacity-80"
          />
        </div>

        {/* Back Button Overlay */}
        <div className="absolute top-0 left-0 right-0 p-6 z-20 flex justify-between items-start bg-gradient-to-b from-black/80 to-transparent h-32">
          <button 
            onClick={() => setLocation("/")}
            className="p-3 bg-black/40 backdrop-blur-md rounded-full text-white hover:bg-black/60 transition-colors tap-target-lg"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
        </div>

        {/* Overlay UI */}
        <CameraOverlay mode={mode} onCapture={handleCapture} isProcessing={isProcessing} />

      </div>
    </div>
  );
}
