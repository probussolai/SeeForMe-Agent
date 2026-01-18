import { motion } from "framer-motion";

interface VoiceIndicatorProps {
  active: boolean;
}

export function VoiceIndicator({ active }: VoiceIndicatorProps) {
  if (!active) return null;

  return (
    <div className="flex items-center justify-center gap-1 h-8">
      {[1, 2, 3, 4, 5].map((i) => (
        <motion.div
          key={i}
          className="w-1.5 bg-primary rounded-full"
          animate={{
            height: [8, 16 + Math.random() * 16, 8],
          }}
          transition={{
            duration: 0.5,
            repeat: Infinity,
            delay: i * 0.1,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}
