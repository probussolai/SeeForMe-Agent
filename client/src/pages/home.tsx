import { Link, useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { MicrophoneButton } from "@/components/microphone-button";
import { VoiceIndicator } from "@/components/voice-indicator";
import { useState } from "react";
import { motion } from "framer-motion";
import { Type, Image as ImageIcon, ArrowRight } from "lucide-react";
import logo from "@assets/generated_images/abstract_minimalist_eye_icon_with_sound_waves_for_accessibility_app_logo.png";

export default function Home() {
  const [isListening, setIsListening] = useState(false);
  const [, setLocation] = useLocation();

  const handleMicClick = () => {
    setIsListening(!isListening);
    if (!isListening) {
      // Simulate voice command processing
      setTimeout(() => {
        setIsListening(false);
        setLocation("/mode-select");
      }, 2000);
    }
  };

  return (
    <Layout showNav={false}>
      <div className="flex-1 flex flex-col px-6 pt-8 pb-12">
        
        {/* Hero Section */}
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-6">
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="w-32 h-32 bg-primary/10 rounded-full flex items-center justify-center mb-4 relative"
          >
             <img src={logo} alt="SeeForMe Logo" className="w-20 h-20 object-contain drop-shadow-md" />
            
             <div className="absolute inset-0 border border-primary/20 rounded-full scale-125" />
             <div className="absolute inset-0 border border-primary/10 rounded-full scale-150" />
          </motion.div>

          <h1 className="text-4xl font-display font-extrabold tracking-tight">
            How can I help <br /> <span className="text-primary">you see?</span>
          </h1>
          
          <p className="text-muted-foreground text-lg max-w-[280px]">
            Tap below and say "Read this" or "Describe the room"
          </p>

          <div className="h-12 mt-4">
             <VoiceIndicator active={isListening} />
             {isListening && <p className="text-sm text-primary font-medium animate-pulse">Listening...</p>}
          </div>
        </div>

        {/* Action Area */}
        <div className="flex flex-col items-center gap-8 mb-8">
          <MicrophoneButton onClick={handleMicClick} isActive={isListening} />
          
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest text-xs">
            Or select a mode
          </p>
        </div>

        {/* Quick Mode Cards */}
        <div className="grid grid-cols-2 gap-4">
          <Link href="/camera?mode=document">
            <a className="bg-card hover:bg-card/80 border border-border p-5 rounded-2xl flex flex-col gap-3 transition-all active:scale-95 group">
              <div className="w-10 h-10 rounded-full bg-secondary/20 flex items-center justify-center text-secondary group-hover:bg-secondary group-hover:text-white transition-colors">
                <Type className="w-5 h-5" />
              </div>
              <div className="text-left">
                <span className="block font-bold text-lg">Read Text</span>
                <span className="text-xs text-muted-foreground">Documents, Signs</span>
              </div>
            </a>
          </Link>

          <Link href="/camera?mode=scene">
            <a className="bg-card hover:bg-card/80 border border-border p-5 rounded-2xl flex flex-col gap-3 transition-all active:scale-95 group">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary-foreground group-hover:bg-primary transition-colors">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div className="text-left">
                <span className="block font-bold text-lg">Describe</span>
                <span className="text-xs text-muted-foreground">Scene, Objects</span>
              </div>
            </a>
          </Link>
        </div>

      </div>
    </Layout>
  );
}
