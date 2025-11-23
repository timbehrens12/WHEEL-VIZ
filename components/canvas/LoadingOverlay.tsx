'use client';

import React, { useEffect, useState } from 'react';
import { useStore } from '@/store/useStore';
import { motion, AnimatePresence } from 'framer-motion';
import { Disc, Settings, Target, Aperture } from 'lucide-react';

export const LoadingOverlay = () => {
  const { isGenerating, generationSteps } = useStore();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  // Update the current step index based on the latest step added
  useEffect(() => {
    if (generationSteps.length > 0) {
      setCurrentStepIndex(generationSteps.length - 1);
    } else {
      setCurrentStepIndex(0);
    }
  }, [generationSteps]);

  return (
    <AnimatePresence>
      {isGenerating && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-[100] bg-black/90 backdrop-blur-lg flex flex-col items-center justify-center text-white overflow-hidden"
        >
            {/* Background Tech Grid */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none opacity-50" />
            
            {/* Main HUD Container */}
            <div className="relative scale-75 sm:scale-90 md:scale-110 lg:scale-125 transform transition-transform duration-500">
                {/* Rotating Outer Rings */}
                <div className="absolute inset-[-40px] border border-purple-500/20 rounded-full w-[280px] h-[280px] animate-[spin_8s_linear_infinite]" />
                <div className="absolute inset-[-25px] border-2 border-dashed border-white/5 rounded-full w-[250px] h-[250px] animate-[spin_12s_linear_infinite_reverse]" />
                <div className="absolute inset-[-10px] border border-purple-400/10 rounded-full w-[220px] h-[220px] animate-pulse" />
                
                {/* Central Core */}
                <div className="w-48 h-48 relative bg-black rounded-full border border-white/10 flex items-center justify-center shadow-[0_0_60px_rgba(147,51,234,0.15)] overflow-hidden">
                    {/* Rotating Wheel Graphic */}
                    <Disc className="w-28 h-28 text-white/90 animate-[spin_3s_linear_infinite]" strokeWidth={0.5} />
                    <Aperture className="absolute w-20 h-20 text-purple-500/50 animate-[spin_4s_linear_infinite_reverse]" />
                    
                    {/* Scanning Beam */}
                    <div className="absolute inset-0 w-full h-[2px] bg-purple-500/80 shadow-[0_0_20px_#a855f7] animate-[scan_2s_ease-in-out_infinite]" />
                    
                    {/* Glitch Effect Overlay */}
                    <div className="absolute inset-0 bg-purple-500/5 mix-blend-overlay animate-pulse" />
                </div>

                {/* Floating Tech Icons */}
                <div className="absolute -top-10 -right-10 p-2 bg-black/50 border border-white/10 rounded-full backdrop-blur-sm animate-bounce [animation-duration:3s]">
                    <Settings className="w-4 h-4 text-purple-400" />
                </div>
                <div className="absolute -bottom-5 -left-10 p-2 bg-black/50 border border-white/10 rounded-full backdrop-blur-sm animate-bounce [animation-duration:4s]">
                    <Target className="w-4 h-4 text-[#ccff00]" />
                </div>
                <div className="absolute top-1/2 -right-16 transform -translate-y-1/2 flex flex-col gap-1 opacity-50">
                    <div className="w-1 h-8 bg-white/10 rounded-full" />
                    <div className="w-1 h-4 bg-purple-500 rounded-full animate-pulse" />
                    <div className="w-1 h-2 bg-white/10 rounded-full" />
                </div>
            </div>

            {/* Status Text Area */}
            <div className="mt-20 relative z-10 text-center w-full max-w-md px-4">
                <div className="flex items-center justify-center gap-2 mb-2">
                    <div className="w-1.5 h-1.5 bg-[#ccff00] rounded-full animate-ping" />
                    <span className="text-[#ccff00] text-[10px] font-mono tracking-[0.3em] uppercase">System Active</span>
                </div>
                
                <div className="h-12 flex items-center justify-center">
                    <AnimatePresence mode="wait">
                        <motion.h3 
                            key={generationSteps[currentStepIndex] || "init"}
                            initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
                            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                            exit={{ opacity: 0, y: -20, filter: 'blur(10px)' }}
                            className="text-sm sm:text-base md:text-lg lg:text-xl font-bold tracking-widest text-white uppercase font-mono text-shadow-lg"
                        >
                            {generationSteps[currentStepIndex] || "INITIALIZING..."}
                        </motion.h3>
                    </AnimatePresence>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-1 bg-white/10 rounded-full mt-6 overflow-hidden relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-purple-500 to-transparent w-1/2 animate-[shimmer_1.5s_infinite]" />
                </div>
                
                {/* Static Tech Readout */}
                <div className="mt-4 flex justify-between text-[9px] text-white/30 font-mono tracking-wider">
                    <span>GPU: ONLINE</span>
                    <span>CORE: ACTIVE</span>
                    <span>NET: STABLE</span>
                </div>
            </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
