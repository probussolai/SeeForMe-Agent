import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { Type, Image as ImageIcon, ArrowRight } from "lucide-react";

export default function ModeSelect() {
  return (
    <Layout showBack>
      <div className="flex-1 flex flex-col px-6 pt-6">
        <h1 className="text-3xl font-display font-bold mb-8">Select Mode</h1>

        <div className="flex flex-col gap-4">
          <Link href="/camera?mode=document">
            <a className="flex items-center justify-between bg-card hover:bg-card/80 border border-border p-6 rounded-3xl transition-all active:scale-95 group">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-secondary/20 flex items-center justify-center text-secondary">
                  <Type className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="font-bold text-xl">Read Document</h3>
                  <p className="text-sm text-muted-foreground">Scan letters, books, signs</p>
                </div>
              </div>
              <ArrowRight className="text-muted-foreground group-hover:translate-x-1 transition-transform" />
            </a>
          </Link>

          <Link href="/camera?mode=scene">
            <a className="flex items-center justify-between bg-card hover:bg-card/80 border border-border p-6 rounded-3xl transition-all active:scale-95 group">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-primary/20 flex items-center justify-center text-primary-foreground">
                  <ImageIcon className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="font-bold text-xl">Describe Scene</h3>
                  <p className="text-sm text-muted-foreground">Identify objects, navigation</p>
                </div>
              </div>
              <ArrowRight className="text-muted-foreground group-hover:translate-x-1 transition-transform" />
            </a>
          </Link>
        </div>
      </div>
    </Layout>
  );
}
