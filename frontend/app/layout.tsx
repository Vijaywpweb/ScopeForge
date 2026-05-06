import "./globals.css";
import type { Metadata } from "next";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";

export const metadata: Metadata = {
  title: "ScopeForge — Multi-agent SOW generator",
  description: "17 agents. Task-validated. Cache-aware. Generate auditable Statements of Work.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="flex min-h-screen">
          <Sidebar />
          <div className="flex-1 flex flex-col min-w-0">
            <Topbar />
            <main className="flex-1 p-8 max-w-[1400px] w-full mx-auto">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
