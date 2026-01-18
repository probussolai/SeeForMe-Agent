import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { motion } from "framer-motion";
import { Play, Pause, Share, Bookmark, RotateCcw } from "lucide-react";
import { useState } from "react";

export default function Result() {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const mode = searchParams.get("mode") || "document";
  const [isPlaying, setIsPlaying] = useState(true); // Auto-play by default

  const content = mode === "document" 
    ? "The letter says: 'Dear Resident, We are writing to inform you about the upcoming maintenance work scheduled for your building next Tuesday. Please ensure all vehicles are removed from the front driveway by 8 AM.'"
    : "I see a bright modern office space. There is a wooden desk directly in front of you with a laptop and a coffee cup. To your right, there is a large window with sunlight streaming in. There is a potted plant in the far left corner.";

  return (
    <Layout showBack showNav={true}>
      <div className="flex-1 flex flex-col px-6 pt-6 pb-24 overflow-y-auto">
        
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
            {mode === "document" ? "Text Found" : "Scene Description"}
          </h2>
          <span className="bg-green-500/10 text-green-500 text-xs font-bold px-2 py-1 rounded-full border border-green-500/20">
            98% Confidence
          </span>
        </div>

        {/* Main Content Card */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm mb-6 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
          
          <p className="font-display font-medium text-2xl leading-relaxed text-balance">
            "{content}"
          </p>
        </div>

        {/* Audio Controls */}
        <div className="bg-secondary/10 border border-secondary/20 rounded-2xl p-4 flex items-center gap-4 mb-8">
          <button 
            onClick={() => setIsPlaying(!isPlaying)}
            className="w-14 h-14 rounded-full bg-secondary text-white flex items-center justify-center shadow-lg active:scale-95 transition-transform"
          >
            {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
          </button>
          
          <div className="flex-1">
             <div className="flex items-center justify-between text-xs font-medium text-muted-foreground mb-2">
               <span>0:04</span>
               <span>0:12</span>
             </div>
             <div className="h-2 bg-background rounded-full overflow-hidden">
               <motion.div 
                 className="h-full bg-secondary"
                 initial={{ width: "0%" }}
                 animate={{ width: isPlaying ? "35%" : "35%" }}
                 transition={{ duration: 1 }}
               />
             </div>
          </div>
        </div>

        {/* Actions Grid */}
        <div className="grid grid-cols-2 gap-4">
          <button className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-muted hover:bg-muted/80 transition-colors">
            <RotateCcw className="w-6 h-6 text-foreground" />
            <span className="text-sm font-medium">Read Again</span>
          </button>
          <button className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-muted hover:bg-muted/80 transition-colors">
            <Bookmark className="w-6 h-6 text-foreground" />
            <span className="text-sm font-medium">Save Note</span>
          </button>
        </div>
        
        <div className="mt-8 flex justify-center">
             <button 
                onClick={() => setLocation("/camera")}
                className="text-primary font-bold text-lg hover:underline underline-offset-4"
             >
                Scan something else
             </button>
        </div>

      </div>
    </Layout>
  );
}
