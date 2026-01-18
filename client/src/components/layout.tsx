import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Mic, Settings, Home, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";

interface LayoutProps {
  children: ReactNode;
  showBack?: boolean;
  showNav?: boolean;
}

export function Layout({ children, showBack = false, showNav = true }: LayoutProps) {
  const [location] = useLocation();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center font-sans overflow-hidden">
      {/* Mobile Frame Constraint */}
      <div className="w-full max-w-md h-[100dvh] flex flex-col relative bg-background shadow-2xl overflow-hidden">
        
        {/* Header */}
        <header className="h-16 px-6 flex items-center justify-between z-50 bg-background/80 backdrop-blur-sm border-b border-border/20 absolute top-0 w-full">
          {showBack ? (
            <Link href="/">
              <button 
                className="p-3 -ml-3 rounded-full hover:bg-muted active:scale-95 transition-all tap-target-lg"
                aria-label="Go back"
              >
                <ArrowLeft className="w-6 h-6 text-foreground" />
              </button>
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                <div className="w-4 h-4 bg-background rounded-full" />
              </div>
              <span className="font-display font-bold text-xl tracking-tight">SeeForMe</span>
            </div>
          )}
          
          <button 
            className="p-3 -mr-3 rounded-full hover:bg-muted active:scale-95 transition-all tap-target-lg"
            aria-label="Settings"
          >
            <Settings className="w-6 h-6 text-foreground" />
          </button>
        </header>

        {/* Main Content */}
        <main className="flex-1 flex flex-col relative pt-16">
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="flex-1 flex flex-col"
          >
            {children}
          </motion.div>
        </main>

        {/* Navigation Bar (Optional) */}
        {showNav && (
          <nav className="h-20 px-6 flex items-center justify-around bg-card border-t border-border z-50">
            <Link href="/">
              <a className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${location === '/' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
                <Home className="w-6 h-6" />
                <span className="text-xs font-medium">Home</span>
              </a>
            </Link>
            
            <div className="relative -top-6">
              <Link href="/camera">
                <a className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/25 hover:scale-105 active:scale-95 transition-all border-4 border-background">
                  <Mic className="w-8 h-8" />
                </a>
              </Link>
            </div>

            <button className="flex flex-col items-center gap-1 p-2 rounded-xl text-muted-foreground hover:text-foreground transition-all">
              <div className="w-6 h-6 rounded-md border-2 border-current flex items-center justify-center text-[10px] font-bold">
                Aa
              </div>
              <span className="text-xs font-medium">History</span>
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
