import { Link, useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { MicrophoneButton } from "@/components/microphone-button";
import { VoiceIndicator } from "@/components/voice-indicator";
import { useState } from "react";
import { motion } from "framer-motion";
import { Type, Image as ImageIcon, Languages, BookOpen, Ear } from "lucide-react";
import logo from "@assets/generated_images/abstract_minimalist_eye_icon_with_sound_waves_for_accessibility_app_logo.png";

const modes = [
  {
    id: "document",
    href: "/camera?mode=document",
    icon: Type,
    title: "Read Text",
    subtitle: "Documents, Signs",
    color: "secondary",
  },
  {
    id: "scene",
    href: "/camera?mode=scene",
    icon: ImageIcon,
    title: "Describe",
    subtitle: "Scene, Objects",
    color: "primary",
  },
  {
    id: "dyslexia",
    href: "/dyslexia",
    icon: BookOpen,
    title: "Dyslexia Aid",
    subtitle: "Read & Rewrite",
    color: "accent",
  },
  {
    id: "translate",
    href: "/translate",
    icon: Languages,
    title: "Translate",
    subtitle: "Live Translation",
    color: "info",
  },
  {
    id: "deaf",
    href: "/deaf-aid",
    icon: Ear,
    title: "Deaf Aid",
    subtitle: "Speech to Text",
    color: "success",
  },
];

export default function Home() {
  const [isListening, setIsListening] = useState(false);
  const [, setLocation] = useLocation();

  const handleMicClick = () => {
    setIsListening(!isListening);
    if (!isListening) {
      setTimeout(() => {
        setIsListening(false);
        setLocation("/mode-select");
      }, 2000);
    }
  };

  const getColorClasses = (color: string) => {
    switch (color) {
      case "primary":
        return "bg-primary/20 text-primary group-hover:bg-primary group-hover:text-primary-foreground";
      case "secondary":
        return "bg-secondary/20 text-secondary group-hover:bg-secondary group-hover:text-white";
      case "accent":
        return "bg-amber-500/20 text-amber-500 group-hover:bg-amber-500 group-hover:text-white";
      case "info":
        return "bg-blue-500/20 text-blue-500 group-hover:bg-blue-500 group-hover:text-white";
      case "success":
        return "bg-emerald-500/20 text-emerald-500 group-hover:bg-emerald-500 group-hover:text-white";
      default:
        return "bg-primary/20 text-primary group-hover:bg-primary group-hover:text-primary-foreground";
    }
  };

  return (
    <Layout showNav={false}>
      <div className="flex-1 flex flex-col px-6 pt-6 pb-8 overflow-y-auto">
        
        {/* Hero Section - Compact */}
        <div className="flex flex-col items-center text-center gap-4 mb-6">
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center relative"
          >
            <img src={logo} alt="SeeForMe Logo" className="w-16 h-16 object-contain drop-shadow-md" />
            <div className="absolute inset-0 border border-primary/20 rounded-full scale-125" />
          </motion.div>

          <h1 className="text-3xl font-display font-extrabold tracking-tight">
            How can I <span className="text-primary">help?</span>
          </h1>
          
          <p className="text-muted-foreground text-base max-w-[280px]">
            Choose a mode or tap the mic
          </p>

          {isListening && (
            <div className="h-10">
              <VoiceIndicator active={isListening} />
              <p className="text-sm text-primary font-medium animate-pulse">Listening...</p>
            </div>
          )}
        </div>

        {/* Microphone Button */}
        <div className="flex flex-col items-center gap-4 mb-6">
          <MicrophoneButton onClick={handleMicClick} isActive={isListening} size="md" />
        </div>

        {/* Mode Cards Grid */}
        <div className="grid grid-cols-2 gap-3">
          {modes.map((mode, index) => (
            <motion.div
              key={mode.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Link 
                href={mode.href} 
                className="bg-card hover:bg-card/80 border border-border p-4 rounded-2xl flex flex-col gap-2 transition-all active:scale-95 group h-full"
                data-testid={`button-mode-${mode.id}`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${getColorClasses(mode.color)}`}>
                  <mode.icon className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <span className="block font-bold text-base">{mode.title}</span>
                  <span className="text-xs text-muted-foreground">{mode.subtitle}</span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

      </div>
    </Layout>
  );
}
