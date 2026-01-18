import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Scan, Type, Image as ImageIcon, Maximize, RefreshCw } from "lucide-react";

interface CameraOverlayProps {
  mode: "document" | "scene";
  onCapture: () => void;
  isProcessing?: boolean;
}

export function CameraOverlay({ mode, onCapture, isProcessing = false }: CameraOverlayProps) {
  // Simulate finding objects/text
  const [highlights, setHighlights] = useState<{x: number, y: number, w: number, h: number}[]>([]);

  useEffect(() => {
    if (isProcessing) return;
    
    const interval = setInterval(() => {
      // Randomly generate bounding boxes to simulate detection
      const count = mode === "document" ? 3 : 2;
      const newHighlights = Array.from({ length: count }).map(() => ({
        x: 20 + Math.random() * 60,
        y: 20 + Math.random() * 60,
        w: 20 + Math.random() * 20,
        h: 5 + Math.random() * 10
      }));
      setHighlights(newHighlights);
    }, 2000);

    return () => clearInterval(interval);
  }, [mode, isProcessing]);

  return (
    <div className="absolute inset-0 z-10 flex flex-col pointer-events-none">
      {/* Darkened edges for focus */}
      <div className="absolute inset-0 border-[40px] border-black/30 transition-all duration-500" />
      
      {/* Detection Highlights */}
      {highlights.map((h, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          className="absolute border-2 border-primary/70 bg-primary/10 rounded-sm"
          style={{
            left: `${h.x}%`,
            top: `${h.y}%`,
            width: `${h.w}%`,
            height: `${h.h}%`
          }}
        />
      ))}

      {/* Processing State */}
      {isProcessing && (
        <div className="absolute inset-0 bg-background/50 backdrop-blur-sm flex flex-col items-center justify-center z-50">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          >
            <RefreshCw className="w-12 h-12 text-primary" />
          </motion.div>
          <p className="mt-4 font-display font-bold text-lg">Processing...</p>
        </div>
      )}

      {/* UI Controls (Pointer events enabled for buttons) */}
      <div className="mt-auto p-8 flex flex-col items-center gap-6 pointer-events-auto">
        <p className="bg-black/60 text-white px-4 py-2 rounded-full text-sm font-medium backdrop-blur-md">
          {mode === "document" ? "Align text within frame" : "Point at surroundings"}
        </p>

        <button
          onClick={onCapture}
          className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center relative group active:scale-95 transition-transform"
          aria-label="Capture"
        >
          <div className="w-16 h-16 bg-white rounded-full group-hover:bg-primary transition-colors" />
        </button>
      </div>
    </div>
  );
}
