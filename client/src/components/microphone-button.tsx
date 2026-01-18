import { motion } from "framer-motion";
import { Mic } from "lucide-react";

interface MicrophoneButtonProps {
  onClick: () => void;
  isActive?: boolean;
  size?: "md" | "lg";
}

export function MicrophoneButton({ onClick, isActive = false, size = "lg" }: MicrophoneButtonProps) {
  const sizeClasses = size === "lg" ? "w-24 h-24" : "w-16 h-16";
  const iconSize = size === "lg" ? "w-10 h-10" : "w-6 h-6";

  return (
    <div className="relative flex items-center justify-center">
      {/* Pulse Rings */}
      {isActive && (
        <>
          <motion.div
            initial={{ scale: 1, opacity: 0.5 }}
            animate={{ scale: 2, opacity: 0 }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
            className={`absolute ${sizeClasses} rounded-full bg-primary/30 z-0`}
          />
          <motion.div
            initial={{ scale: 1, opacity: 0.5 }}
            animate={{ scale: 1.5, opacity: 0 }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut", delay: 0.5 }}
            className={`absolute ${sizeClasses} rounded-full bg-primary/20 z-0`}
          />
        </>
      )}

      {/* Button */}
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={onClick}
        className={`${sizeClasses} rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xl z-10 hover:brightness-110 transition-all`}
        aria-label={isActive ? "Stop listening" : "Start listening"}
      >
        <Mic className={iconSize} />
      </motion.button>
    </div>
  );
}
