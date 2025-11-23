'use client';

import React, { useState } from 'react';
import { Canvas } from '@/components/canvas/Canvas';
import { Sidebar } from '@/components/sidebar/Sidebar';

export default function Home() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  return (
    <main className="relative h-[100dvh] w-screen overflow-hidden bg-background selection:bg-white/20">
      {/* Ambient Background Effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        {/* Purple Orb */}
        <div className="absolute top-[-10%] left-[-10%] w-[70%] sm:w-[60%] md:w-[50%] h-[70%] sm:h-[60%] md:h-[50%] rounded-full bg-purple-900/20 blur-[80px] sm:blur-[100px] md:blur-[120px] opacity-60 mix-blend-screen animate-pulse duration-[10s]" />
        {/* Indigo Orb */}
        <div className="absolute bottom-[-10%] right-[-10%] w-[80%] sm:w-[70%] md:w-[60%] h-[80%] sm:h-[70%] md:h-[60%] rounded-full bg-indigo-950/30 blur-[100px] sm:blur-[125px] md:blur-[150px] opacity-50 mix-blend-screen" />
        
        {/* Perspective Grid Floor */}
        <div className="absolute bottom-0 left-[-50%] right-[-50%] h-[40vh] sm:h-[45vh] md:h-[50vh] perspective-grid opacity-30 sm:opacity-35 md:opacity-40" />
        
        {/* Vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#050505_100%)] pointer-events-none" />
      </div>

      {/* Main Content Layer */}
      <div className="relative z-10 h-full w-full flex">
        {/* Canvas Layer - Occupies full space behind UI */}
        <div className="absolute inset-0 z-0">
          <Canvas sidebarCollapsed={sidebarCollapsed} />
        </div>

        {/* UI Layer - Sidebar component now acts as the floating interface overlay */}
        <div className="relative z-20 w-full h-full pointer-events-none">
          <Sidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />
        </div>
      </div>
    </main>
  );
}
