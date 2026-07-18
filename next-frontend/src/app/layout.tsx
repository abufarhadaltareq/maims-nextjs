"use client";

import { useState } from "react";
import Topbar from "../components/Topbar"; // Ensure this file exists in the same folder
import Animated3DSidebar from "../components/Sidebar"; // Match this with your file name
import { BRAND_STATIC } from "../config/brand.config";
import "./globals.css";


export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <html lang="en">
      <body className="bg-white text-slate-900 antialiased min-h-screen flex flex-col">
        <Topbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

        <div className="flex flex-1 w-full">
          {/* We pass the open state, but the sidebar logic itself is inside Animated3DSidebar */}
          <div className={`${sidebarOpen ? 'w-64' : 'w-0'} transition-all duration-300 overflow-hidden`}>
            <Animated3DSidebar />
          </div>
          
          <main className="flex-1 p-8 transition-all duration-300">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}