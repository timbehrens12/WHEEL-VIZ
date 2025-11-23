
'use client';

import React, { useRef, useState, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import { ReactCompareSlider, ReactCompareSliderImage } from 'react-compare-slider';
import { Button } from '@/components/ui/button';
import { Upload, ZoomIn, ZoomOut, RotateCcw, Camera } from 'lucide-react';
import { LoadingOverlay } from './LoadingOverlay';
import { CurrentSetupForm } from './CurrentSetupForm';
import { cn } from '@/lib/utils';

interface CanvasProps {
  sidebarCollapsed?: boolean;
}

export const Canvas = ({ sidebarCollapsed = true }: CanvasProps) => {
  const resetTransformRef = useRef<(() => void) | null>(null);
  
  const { 
    currentImage, 
    originalImage, 
    angledOriginalImage,
    currentCameraAngle,
    setOriginalImage, 
    setIsGenerating, 
    addGenerationStep, 
    clearGenerationSteps, 
    showCompare, 
    setShowCompare, 
    setCurrentSetup,
    isSetupComplete,
    setIsSetupComplete,
    activeCategory
  } = useStore();
  
  // Determine if sidebar is expanded based on activeCategory
  const isSidebarExpanded = activeCategory !== null;
  
  // Reset transform whenever sidebar state changes to re-center the image
  useEffect(() => {
    // Use a small delay to ensure the container has finished its transition
    const timer = setTimeout(() => {
      if (resetTransformRef.current) {
        resetTransformRef.current();
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [isSidebarExpanded]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedView, setSelectedView] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileLoad = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setOriginalImage(url);
      setIsSetupComplete(false);
    }
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileLoad(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFileLoad(files[0]);
    }
  };

  const handlePaste = (e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (items) {
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            handleFileLoad(file);
          }
          break;
        }
      }
    }
  };

  React.useEffect(() => {
    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('paste', handlePaste);
    };
  }, []);

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleViewGeneration = async (viewType: string) => {
    setSelectedView(viewType);
    setIsGenerating(true);
    clearGenerationSteps();

    addGenerationStep(`Analyzing current build configuration...`);
    await new Promise(resolve => setTimeout(resolve, 500));
    
    addGenerationStep(`Generating ${viewType} camera angle...`);
    await new Promise(resolve => setTimeout(resolve, 800));
    
    addGenerationStep(`Applying lighting and shadows for ${viewType} view...`);
    await new Promise(resolve => setTimeout(resolve, 700));
    
    addGenerationStep(`Rendering high-resolution ${viewType} image...`);
    await new Promise(resolve => setTimeout(resolve, 900));
    
    addGenerationStep(`${viewType} view complete! 🎉`);
    setIsGenerating(false);
    
    // In production, this would call your Nano Banana Pro API with the view angle parameter
  };

  if (!currentImage) {
    return (
      <div 
        className={cn(
          "h-full w-full relative flex items-center justify-center overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
          // Match the main canvas positioning logic exactly
          isSidebarExpanded 
            ? "md:translate-x-[180px] lg:translate-x-[40px]" 
            : "md:translate-x-[40px] lg:translate-x-[-120px]"
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className={`text-center space-y-4 sm:space-y-6 p-6 sm:p-8 md:p-12 border-2 border-dashed rounded-2xl transition-all backdrop-blur-sm max-w-md mx-4 sm:mx-auto ${
          isDragging 
            ? 'border-primary bg-primary/10 scale-105' 
            : 'border-white/10 bg-white/5 hover:border-white/20'
        }`}>
          <div className="w-16 sm:w-20 h-16 sm:h-20 bg-white/10 rounded-full flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(255,255,255,0.1)]">
            <Upload className="w-8 sm:w-10 h-8 sm:h-10 text-white/60" />
          </div>
          <div className="space-y-2 sm:space-y-3">
            <h3 className="text-xl sm:text-2xl font-light text-white tracking-wide">Upload Your Car</h3>
            <p className="text-xs sm:text-sm text-white/40 max-w-xs font-mono px-4 sm:px-0">
              {isDragging 
                ? 'Drop your image here...' 
                : 'Click to upload, drag & drop, or paste (Ctrl+V) a photo'}
            </p>
          </div>
          <Button 
            onClick={triggerUpload} 
            className="w-full bg-white text-black hover:bg-white/90 font-bold tracking-wider text-sm sm:text-base"
          >
            SELECT PHOTO
          </Button>
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept="image/*"
            onChange={handleUpload}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      "h-full w-full bg-transparent relative flex flex-col transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
      // Centering Logic:
      // Mobile/Small: Default Center (0)
      // Tablet (MD): 
      //   - Sidebar Open: Shift Right 180px (Drawer is ~360px)
      //   - Sidebar Closed: Shift Right 40px (Nav is ~80px)
      // Desktop (LG):
      //   - Sidebar Open: Shift Right 40px (Left 400px vs Right 320px = +80px left heavy -> shift right 40px)
      //   - Sidebar Closed: Shift Left 120px (Left 80px vs Right 320px = +240px right heavy -> shift left 120px)
      isSidebarExpanded 
        ? "md:translate-x-[180px] lg:translate-x-[40px]" 
        : "md:translate-x-[40px] lg:translate-x-[-120px]"
    )}>
      {/* Toolbar */}
      <LoadingOverlay />
      
      {/* REQUIRED Setup Form Modal (blocks everything until completed) */}
      {currentImage && !isSetupComplete && (
        <div className="absolute inset-0 z-[60] flex items-start justify-center bg-black/80 backdrop-blur-sm p-4 pt-8 sm:pt-12 overflow-y-auto">
          <div className="w-full max-w-md px-2 sm:px-0">
            <div className="mb-4 text-center">
              <h2 className="text-xl sm:text-2xl font-bold text-primary mb-2">Setup Required</h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Tell us about your current wheels so we can generate accurate size comparisons
              </p>
            </div>
            <CurrentSetupForm 
              onSetupChange={(setup) => {
                setCurrentSetup(setup);
              }}
              onComplete={() => {
                setIsSetupComplete(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Canvas Container - ABSOLUTELY POSITIONED like the pills */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        <div 
          key={`canvas-${isSidebarExpanded}`}
          className={cn(
            "w-fit h-fit pointer-events-auto transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
            // Move right by adding positive translate-x + Move UP 5%
            isSidebarExpanded 
              ? "translate-x-[10%] translate-y-[-5%] md:translate-x-[calc(10%+180px)] lg:translate-x-[calc(10%+200px)]" 
              : "translate-x-[10%] translate-y-[-5%] md:translate-x-[calc(10%-120px)]"
          )}
          style={{ maxHeight: '80vh', maxWidth: '90vw' }}
        >
          <TransformWrapper
            initialScale={1}
            minScale={1}
            maxScale={4}
            centerOnInit={true}
            centerZoomedOut={true}
            limitToBounds={true}
            panning={{ disabled: true }}
            wheel={{ step: 0.1 }}
            alignmentAnimation={{ disabled: false, sizeX: 0, sizeY: 0 }}
          >
            {({ zoomIn, zoomOut, resetTransform, state }) => {
              // Store resetTransform in ref so we can call it from useEffect
              resetTransformRef.current = resetTransform;

              return (
                <>
                <TransformComponent
                  wrapperClass="flex items-center justify-center"
                  contentClass="flex items-center justify-center"
                >
                <div 
                  className="relative shadow-2xl cursor-default" // Default cursor
                  style={{ 
                    width: 'fit-content', 
                    height: 'fit-content',
                    cursor: (state && state.scale > 1) ? 'grab' : 'default' // Only show grab cursor if zoomed (safeguard state)
                  }}
                >
                  {showCompare && (angledOriginalImage || originalImage) ? (
                    <ReactCompareSlider
                      itemOne={
                        <ReactCompareSliderImage
                          src={angledOriginalImage || originalImage}
                          alt={angledOriginalImage ? `${currentCameraAngle} Original` : "Original"}
                          style={{ objectFit: 'contain', maxHeight: '80vh', maxWidth: '90vw' }}
                        />
                      }
                      itemTwo={
                        <ReactCompareSliderImage
                          src={currentImage}
                          alt="Modified"
                          style={{ objectFit: 'contain', maxHeight: '80vh', maxWidth: '90vw' }}
                        />
                      }
                      style={{ maxHeight: '80vh', maxWidth: '90vw', display: 'block' }}
                      className="rounded-lg"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={currentImage}
                      alt="Car"
                      className="max-h-[80vh] max-w-[90vw] object-contain rounded-lg shadow-2xl block"
                    />
                  )}
                </div>
                </TransformComponent>
                </>
              );
            }}
          </TransformWrapper>
        </div>
      </div>
    </div>
  );
};
