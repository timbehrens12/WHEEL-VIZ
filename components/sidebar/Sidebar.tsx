'use client';

import React, { useState } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { GenerateButton } from '@/components/ui/GenerateButton';
import { ReferenceGrid } from './ReferenceGrid';
import { WheelSelector } from './WheelSelector';
import { TireSelector } from './TireSelector';
import { SuspensionSelector } from './SuspensionSelector';
import { SpacerSelector } from './SpacerSelector';
import { AccessorySelector } from './AccessorySelector';
import { StanceControls } from './StanceControls';
import { useStore } from '@/store/useStore';
import { AlertTriangle } from 'lucide-react';
import { FixDialog } from '@/components/canvas/FixDialog';
import { generateVisualization } from '@/lib/generationService';
import {
  Disc,
  CircleDashed,
  Layers,
  Camera,
  Sparkles,
  X,
  ChevronRight,
  ShoppingBag,
  Car,
  Wrench,
  Component,
  Settings,
  Check
} from 'lucide-react';

// --- Types & Helper Components ---

interface AcrylicCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
}

const AcrylicCard = ({ children, className, ...props }: AcrylicCardProps) => (
  <div
    className={cn(
      "backdrop-blur-2xl bg-card/80 border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] rounded-2xl overflow-hidden",
      className
    )}
    {...props}
  >
    {children}
  </div>
);

import { CustomIcon } from '@/components/ui/CustomIcon';

// --- Icons ---
const CATEGORIES = [
  { id: 'wheels', label: 'Wheels', iconUrl: 'https://i.imgur.com/oYBgNYE.png', component: WheelSelector },
  { id: 'tires', label: 'Tires', iconUrl: 'https://i.imgur.com/gwWB0X9.png', component: TireSelector },
  { id: 'suspension', label: 'Suspension', iconUrl: 'https://i.imgur.com/BKKDw0K.png', component: SuspensionSelector },
  { id: 'spacers', label: 'Spacers / Adapters', iconUrl: 'https://i.imgur.com/NN5K7nL.png', component: SpacerSelector },
  { id: 'accessories', label: 'Accessories', iconUrl: 'https://i.imgur.com/u7a3ul6.png', component: AccessorySelector },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export const Sidebar = ({ collapsed, onToggle }: SidebarProps) => {
  // "Drawer" state - which category is open?
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [configuringCategory, setConfiguringCategory] = useState<string | null>(null);
  const [showFixDialog, setShowFixDialog] = useState(false);
  const [showMobileManifest, setShowMobileManifest] = useState(false);
  
  // Sync collapsed state with parent if needed, or just derive
  // When activeCategory is null, effectively "collapsed" for the drawer part
  
  React.useEffect(() => {
      if (activeCategory) {
          // If we have an active category, we are "expanded"
          if (collapsed) onToggle(); 
      } else {
          // If no active category, we are "collapsed"
          if (!collapsed) onToggle();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCategory, collapsed]);

  const [selectedProducts, setSelectedProducts] = useState<{
    wheel?: { name: string; price: number; imageUrl?: string };
    tire?: { name: string; price: number; imageUrl?: string };
    suspension?: { name: string; price: number; imageUrl?: string };
    spacer?: { name: string; price: number; imageUrl?: string };
    accessory?: { name: string; price: number; imageUrl?: string };
  }>({});

  const { setIsGenerating, addGenerationStep, clearGenerationSteps, showCompare, setShowCompare, cartCount, isSetupComplete, activeCategory: storeActiveCategory, setActiveCategory: setStoreActiveCategory, setSelectedTire: setSelectedTire, currentImage, selectedProduct, currentSetup, setCurrentImage, isGenerating, setCurrentCameraAngle, setAngledOriginalImage } = useStore();
  
  // Sync local activeCategory with store
  React.useEffect(() => {
    if (storeActiveCategory !== undefined) {
      setActiveCategory(storeActiveCategory);
    }
  }, [storeActiveCategory]);

  // Update store when local category changes
  const handleCategoryChange = (catId: string | null) => {
    setActiveCategory(catId);
    setStoreActiveCategory(catId);
  };

  const totalPrice = Object.values(selectedProducts).reduce((sum, product) => sum + (product?.price || 0), 0);

  const handleProductSelect = (category: keyof typeof selectedProducts) => (product: { name: string; price: number; imageUrl?: string }) => {
    // Map plural category names to singular keys if needed
    const keyMap: Record<string, keyof typeof selectedProducts> = {
      wheels: 'wheel',
      tires: 'tire',
      suspension: 'suspension',
      spacers: 'spacer',
      accessories: 'accessory'
    };
    
    const targetKey = keyMap[category as string] || category;
    setSelectedProducts(prev => ({ ...prev, [targetKey]: product }));
    
    // Sync with global store for generation
    if (targetKey === 'wheel') {
      // Cast to any to satisfy the Product type since we're in a simplified view here
      useStore.getState().setSelectedProduct({
        id: 'temp-id',
        type: 'wheel',
        brand: product.name.split(' ')[0],
        model: product.name.split(' ').slice(1).join(' '),
        finish: 'Unknown',
        diameter: (product as any).diameter || 18, // Ensure diameter is passed
        width: (product as any).width || 9.5,
        offset: (product as any).offset || 35,
        imageUrl: product.imageUrl || '',
        ...product // Spread any other props
      } as any);
    }

    // Sync Tire with global store - ALSO set as selectedProduct for tire-only generation
    if (targetKey === 'tire') {
      const tireProduct = {
        id: 'temp-tire-id',
        type: 'tire',
        brand: (product as any).brand || product.name.split(' ')[0],
        model: (product as any).model || product.name.split(' ').slice(1).join(' '),
        size: (product as any).size,
        imageUrl: product.imageUrl || '',
        ...product
      } as any;
      
      useStore.getState().setSelectedTire(tireProduct);
      // ALSO set as selectedProduct so tire-only generation works
      useStore.getState().setSelectedProduct(tireProduct);
    }
  };

  const handleRemoveProduct = (category: keyof typeof selectedProducts) => {
    setSelectedProducts(prev => {
      const newState = { ...prev };
      delete newState[category];
      return newState;
    });
  };

  const handleGenerate = async () => {
    if (!Object.keys(selectedProducts).length) return;

    setIsGenerating(true);
    clearGenerationSteps();

    Object.entries(selectedProducts).forEach(([category, product]) => {
      if (product) {
        addGenerationStep(`Applying ${product.name}...`);
      }
    });

    await new Promise(resolve => setTimeout(resolve, 2000));

    setIsGenerating(false);
    addGenerationStep("Build complete! 🎉");
  };

  const handleFixGeneration = async (instructions: string) => {
    setShowFixDialog(false);
    if (!currentImage || !selectedProduct) return;

    setIsGenerating(true);
    addGenerationStep("Applying fixes...");

    try {
      const data = await generateVisualization({
        currentImage,
        selectedProduct,
        currentSetup,
        fixInstructions: instructions
      });

      if (data.generated_image_url) {
        const img = new Image();
        img.onload = () => setCurrentImage(data.generated_image_url);
        img.src = data.generated_image_url;
      }
    } catch (error) {
      console.error(error);
      alert('Failed to regenerate with fixes');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAngleGeneration = async (angle: 'front-wheel' | 'rear-wheel' | 'side' | '3/4') => {
    if (!currentImage) return;

    setIsGenerating(true);
    clearGenerationSteps();
    addGenerationStep(`Analyzing current build...`);

    // Set the current camera angle
    setCurrentCameraAngle(angle);

    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      addGenerationStep(`Generating ${angle} camera angle...`);

      // Convert blob URL to base64 if needed
      let imageToSend = currentImage;
      if (currentImage.startsWith('blob:')) {
        const imageBlob = await fetch(currentImage).then(r => r.blob());
        imageToSend = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(imageBlob);
        });
      }

      const response = await fetch('/api/generate-angle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image_data: imageToSend, // Sending base64 data
          angle: angle,
          vehicle_description: currentSetup ? `${currentSetup.year} ${currentSetup.make} ${currentSetup.model}` : undefined
        }),
      });

      const data = await response.json();
      console.log('Angle Generation Response:', data); // Debug log

      if (data.success && data.generated_image_url) {
        await new Promise(resolve => setTimeout(resolve, 500));
        addGenerationStep(`Rendering ${angle} view...`);
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const img = new Image();
        img.onload = () => {
          setCurrentImage(data.generated_image_url);
          // Store this angled image as the "original" for future comparisons
          setAngledOriginalImage(data.generated_image_url);
          addGenerationStep(`${angle.charAt(0).toUpperCase() + angle.slice(1)} view complete! 🎉`);
        };
        img.onerror = () => {
          console.error('Failed to load generated image:', data.generated_image_url);
          addGenerationStep(`Failed to load generated image`);
        };
        img.src = data.generated_image_url;
      } else {
        console.error('Angle generation failed:', data.error);
        addGenerationStep(data.error || 'Failed to generate angle');
        // Keep the error visible for a few seconds
        await new Promise(resolve => setTimeout(resolve, 3000));
      }
    } catch (error) {
      console.error('Angle generation error:', error);
      addGenerationStep('Error generating camera angle');
      await new Promise(resolve => setTimeout(resolve, 3000));
    } finally {
      setIsGenerating(false);
    }
  };

  const ActiveComponent = CATEGORIES.find(c => c.id === activeCategory)?.component;

  return (
    <div className="relative w-full h-full pointer-events-none overflow-hidden">
      
      {/* Mobile Navigation Bar (Top) */}
      <div className="sm:hidden absolute top-[52px] left-0 right-0 pointer-events-auto z-40 px-2">
        <div className="bg-[#0a0a0a]/95 backdrop-blur-xl border border-white/10 rounded-2xl p-2 shadow-[0_8px_32px_rgba(0,0,0,0.6)]">
          <div className="flex gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(activeCategory === cat.id ? null : cat.id)}
                className={cn(
                  "flex-shrink-0 px-3 py-2 rounded-xl transition-all duration-300 flex flex-col items-center gap-1 min-w-[70px]",
                  activeCategory === cat.id 
                    ? "bg-white/20 text-white shadow-[0_0_15px_rgba(255,255,255,0.2)]" 
                    : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
                )}
              >
                <img src={cat.iconUrl} alt={cat.label} className="w-5 h-5 object-contain invert brightness-0 saturate-100 filter-white" style={{ filter: 'brightness(0) invert(1)' }} />
                <span className="text-[8px] font-medium uppercase tracking-wider whitespace-nowrap">
                  {cat.label.split(' / ')[0]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile Cart Button (Top Right) */}
      <button 
        className="sm:hidden absolute top-2 right-2 z-50 w-10 h-10 rounded-full bg-[#0a0a0a]/90 backdrop-blur-md border border-white/10 flex items-center justify-center text-white shadow-lg hover:bg-[#0a0a0a] transition-colors"
        onClick={() => setShowMobileManifest(true)}
      >
        <ShoppingBag className="w-5 h-5" />
        {cartCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-secondary rounded-full text-[9px] flex items-center justify-center font-bold shadow-[0_0_10px_rgba(139,92,246,0.5)]">
            {cartCount}
          </span>
        )}
      </button>
      
      {/* Fix Dialog */}
      {showFixDialog && (
        <div className="pointer-events-auto">
          <FixDialog 
            onClose={() => setShowFixDialog(false)} 
            onFix={handleFixGeneration} 
          />
        </div>
      )}
      
        {/* --- Left Island: Navigation Dock --- */}
        <div className="hidden sm:flex absolute left-2 sm:left-4 md:left-6 top-20 sm:top-24 md:top-28 bottom-4 sm:bottom-6 w-16 sm:w-20 md:w-24 flex-col pointer-events-auto z-50">
        <AcrylicCard className="h-full flex flex-col items-center py-6 gap-2">

          {/* Nav Items */}
          <div className="flex-1 flex flex-col gap-2 w-full px-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  if (!isSetupComplete) {
                    return; // Block interaction
                  }
                  handleCategoryChange(activeCategory === cat.id ? null : cat.id);
                }}
                className={cn(
                  "group relative w-full flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-300",
                  !isSetupComplete && "opacity-40 cursor-not-allowed",
                  activeCategory === cat.id 
                    ? "bg-white/10 shadow-[0_0_15px_rgba(255,255,255,0.1)]" 
                    : "hover:bg-white/5"
                )}
              >
                <CustomIcon src={cat.iconUrl} className="w-6 h-6 mb-1.5" alt={cat.label} />
                
                {/* Label */}
                <div className="flex flex-col items-center justify-center">
                  {cat.label.includes('/') ? (
                    <>
                      <span 
                        className={cn(
                          "text-[9px] font-medium uppercase tracking-wider leading-tight transition-colors duration-300",
                          activeCategory === cat.id ? "text-white" : "text-white/40 group-hover:text-white"
                        )}
                      >
                        {cat.label.split(' / ')[0]}/
                      </span>
                      <span 
                        className={cn(
                          "text-[9px] font-medium uppercase tracking-wider leading-tight transition-colors duration-300",
                          activeCategory === cat.id ? "text-white" : "text-white/40 group-hover:text-white"
                        )}
                      >
                        {cat.label.split(' / ')[1]}
                      </span>
                    </>
                  ) : (
                    <span 
                      className={cn(
                        "text-[9px] font-medium uppercase tracking-wider leading-tight transition-colors duration-300",
                        activeCategory === cat.id ? "text-white" : "text-white/40 group-hover:text-white"
                      )}
                    >
                      {cat.label}
                    </span>
                  )}
                </div>

                {/* Active Indicator */}
                {activeCategory === cat.id && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-8 bg-white rounded-r-full shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
                )}
              </button>
            ))}
          </div>

          {/* Bottom Action */}
          <button className="relative w-8 sm:w-9 md:w-10 h-8 sm:h-9 md:h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors shadow-[0_0_15px_rgba(255,255,255,0.1)]">
            <ShoppingBag className="w-4 sm:w-4.5 md:w-5 h-4 sm:h-4.5 md:h-5" />
            {cartCount > 0 && (
              <span className="absolute top-0 right-0 flex h-3.5 sm:h-4 w-3.5 sm:w-4 items-center justify-center rounded-full bg-secondary text-[9px] sm:text-[10px] font-bold text-white shadow-[0_0_10px_rgba(139,92,246,0.5)]">
                {cartCount}
              </span>
            )}
          </button>
        </AcrylicCard>
      </div>

        {/* --- Fitment Logo --- */}
        <div className={cn(
          "absolute left-2 sm:left-4 md:left-6 top-2 sm:top-4 md:top-6 h-10 sm:h-12 md:h-14 lg:h-16 flex items-center justify-center pointer-events-auto z-50 transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
          activeCategory ? "w-[calc(100vw-4rem)] sm:w-[400px] md:w-[480px] lg:w-[520px]" : "w-14 sm:w-16 md:w-20 lg:w-24"
        )}>
        <div className="w-full h-full bg-white rounded-2xl flex items-center justify-center shadow-[0_8px_32px_rgba(255,255,255,0.3)] backdrop-blur-xl border border-white/20 overflow-hidden">
          {activeCategory ? (
            /* Extended: Side by side with divider and subtle "more" indicator */
            <div className="relative flex items-center w-full h-full">
              <div className="flex-1 flex items-center justify-center h-full">
                <img
                  src="https://i.imgur.com/f6KKrto.png"
                  alt="FITMENT"
                    className="h-5 sm:h-6 md:h-8 lg:h-10 w-auto object-contain"
                />
              </div>
                <div className="w-px h-5 sm:h-6 md:h-7 lg:h-8 bg-gray-300/50"></div>
              <div className="flex-1 flex items-center justify-center h-full">
                <img
                  src="https://i.imgur.com/tXaSDqw.png"
                  alt="PARTNER"
                    className="h-5 sm:h-6 md:h-8 lg:h-10 w-auto object-contain"
                />
              </div>

              {/* Subtle indicator in bottom right */}
              <div className="absolute bottom-1 right-1 flex items-center bg-black/40 backdrop-blur-sm rounded-full px-1.5 py-0.5 border border-white/20">
                  <span className="text-white/80 text-[8px] sm:text-[9px] md:text-[10px] lg:text-[11px] font-bold">6+</span>
              </div>
            </div>
           ) : (
             /* Minimized: Stacked vertically */
             <div className="flex flex-col items-center justify-center w-full h-full gap-1">
          <img
            src="https://i.imgur.com/f6KKrto.png"
            alt="FITMENT"
                 className="h-6 w-auto object-contain"
               />
                <div className="w-10 sm:w-12 md:w-14 lg:w-16 h-px bg-gray-300/50"></div>
               <img
                 src="https://i.imgur.com/tXaSDqw.png"
                 alt="PARTNER"
                 className="h-6 w-auto object-contain"
          />
             </div>
           )}
        </div>
      </div>

        {/* --- Left Island: Sliding Drawer --- */}
        <div 
          className={cn(
            "absolute left-0 sm:left-28 md:left-36 top-[120px] sm:top-24 md:top-28 bottom-0 sm:bottom-6 w-full sm:w-[320px] md:w-[360px] lg:w-[400px] pointer-events-auto transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] z-40",
            activeCategory ? "translate-x-0 opacity-100" : "-translate-x-full opacity-0"
          )}
        >
          <AcrylicCard className="h-full flex flex-col overflow-hidden">
            <div className="p-3 sm:p-4 md:p-6 border-b border-white/5 flex-shrink-0 flex items-center justify-between">
              <div className="flex-1">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-light text-white tracking-wide">
                  {CATEGORIES.find(c => c.id === activeCategory)?.label} Gallery
                </h2>
                <p className="text-xs text-white/40 mt-1 font-mono uppercase tracking-widest">Select Product</p>
              </div>
              <button
                onClick={() => setActiveCategory(null)}
                className="p-1.5 sm:p-2 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all"
              >
                <ChevronRight className="w-4 sm:w-5 h-4 sm:h-5 rotate-180" />
              </button>
              {/* Mobile Close Button */}
              <button
                onClick={() => setActiveCategory(null)}
                className="sm:hidden p-1.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all ml-2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
              </div>
            </div>
          
          <ScrollArea className="flex-1 h-full overflow-y-auto">
            <div className="p-3 sm:p-4 pb-24 sm:pb-32">
              {/* Render Active Selector with prop injection */}
              {ActiveComponent && (
                // @ts-ignore - dynamic component props
                <ActiveComponent onProductSelect={handleProductSelect(activeCategory as any)} />
              )}
            </div>
          </ScrollArea>
        </AcrylicCard>
      </div>

        {/* --- Bottom Island: Camera Dock --- */}
        <div 
          className={cn(
            "absolute bottom-3 sm:bottom-4 md:bottom-6 lg:bottom-8 left-1/2 pointer-events-auto z-40 flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2 md:gap-3 lg:gap-4 transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
            activeCategory ? "translate-x-[-50%] sm:translate-x-[-50%] md:translate-x-[calc(-50%+180px)] lg:translate-x-[calc(-50%+200px)]" : "translate-x-[-50%] md:translate-x-[calc(-50%-120px)]"
          )}
        >
        <AcrylicCard className="px-1.5 sm:px-2 py-1 sm:py-1.5 md:py-2 flex items-center gap-0.5 sm:gap-1 rounded-full bg-[#0a0a0a]/95 backdrop-blur-xl border-white/10 w-full sm:w-auto max-w-[95vw] sm:max-w-full overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
          <div className="flex items-center gap-0.5 sm:gap-1 pr-1.5 sm:pr-2 border-r border-white/10 mr-0.5 sm:mr-1">
            <label className="p-1 sm:p-1.5 md:p-2 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-all cursor-pointer">
              <Camera className="w-3.5 sm:w-4 md:w-5 h-3.5 sm:h-4 md:h-5" />
              <input 
                type="file" 
                className="hidden" 
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    const url = URL.createObjectURL(e.target.files[0]);
                    useStore.getState().setOriginalImage(url);
                  }
                }}
              />
            </label>
          </div>
          
          {[
            { label: 'Front Wheel', value: 'front-wheel' },
            { label: 'Rear Wheel', value: 'rear-wheel' },
            { label: 'Side', value: 'side' },
            { label: '3/4', value: '3/4' }
          ].map((angle) => (
            <button
              key={angle.value}
              onClick={() => handleAngleGeneration(angle.value as 'front-wheel' | 'rear-wheel' | 'side' | '3/4')}
              disabled={!currentImage || isGenerating}
              className="px-2 sm:px-3 md:px-4 py-1 sm:py-1.5 md:py-2 rounded-full text-[10px] sm:text-xs md:text-sm text-white/60 hover:text-white hover:bg-white/10 transition-all duration-300 font-medium disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {angle.label}
            </button>
          ))}
        </AcrylicCard>

        {/* --- Comparison Button --- */}
        <AcrylicCard className="px-1.5 sm:px-2 py-1 sm:py-1.5 md:py-2 flex items-center gap-0.5 sm:gap-1 rounded-full bg-[#0a0a0a]/95 backdrop-blur-xl border-white/10 w-full sm:w-auto">
          <div className="flex items-center gap-0.5 sm:gap-1">
          <button
            onClick={() => setShowCompare(!showCompare)}
            className={cn(
                "px-2 sm:px-3 md:px-4 py-1 sm:py-1.5 md:py-2 rounded-full text-[10px] sm:text-xs md:text-sm text-white/60 hover:text-white hover:bg-white/10 transition-all duration-300 font-medium whitespace-nowrap",
                showCompare && "text-white bg-white/20 shadow-[0_0_15px_rgba(255,255,255,0.1)]"
            )}
          >
              Compare
          </button>
          
          {/* Fix It Button */}
          <button
            onClick={() => setShowFixDialog(true)}
              className="px-2 sm:px-3 md:px-4 py-1 sm:py-1.5 md:py-2 rounded-full text-[10px] sm:text-xs md:text-sm text-white/60 hover:text-white hover:bg-white/10 transition-all duration-300 font-medium group relative whitespace-nowrap"
            title="Fix / Refine"
          >
              Fix
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-yellow-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
          </div>
        </AcrylicCard>
      </div>

        {/* AI Disclaimer */}
        <div
          className={cn(
            "hidden sm:block absolute bottom-0.5 sm:bottom-1 left-1/2 pointer-events-none z-30 opacity-40 hover:opacity-80 transition-opacity px-2 sm:px-0 max-w-[90vw] sm:max-w-none",
            activeCategory ? "translate-x-[-50%] md:translate-x-[calc(-50%+180px)] lg:translate-x-[calc(-50%+200px)]" : "translate-x-[-50%] md:translate-x-[calc(-50%-120px)]"
          )}
        >
          <p className="text-[7px] sm:text-[8px] md:text-[9px] font-mono text-white text-center tracking-widest uppercase shadow-black/50 drop-shadow-md">
          AI generated preview • Results may vary from actual product
        </p>
      </div>

      {/* Mobile Manifest Overlay */}
      {showMobileManifest && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-end sm:hidden animate-in slide-in-from-bottom-10 duration-300">
          <div className="w-full h-[85vh] bg-[#0a0a0a] rounded-t-3xl overflow-hidden flex flex-col border-t border-white/10 shadow-[0_-8px_32px_rgba(0,0,0,0.6)]">
             {/* Header */}
             <div className="p-4 border-b border-white/5 flex justify-between items-center">
               <div>
                 <h2 className="text-lg font-light text-white">Your Build</h2>
                 <p className="text-xs text-white/40 font-mono uppercase">Summary</p>
               </div>
               <button 
                 onClick={() => setShowMobileManifest(false)}
                 className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
               >
                 <X className="w-5 h-5" />
               </button>
             </div>
             
             <ScrollArea className="flex-1 p-4">
                <div className="flex flex-col gap-3 pb-20">
                  {['wheel', 'tire', 'suspension', 'spacer', 'accessory'].map((catKey) => {
                     const product = selectedProducts[catKey as keyof typeof selectedProducts];
                     if (product) {
                       return (
                         <div key={catKey} className="bg-white/5 rounded-xl p-3 flex gap-3 border border-white/5">
                            {product.imageUrl ? (
                              <img src={product.imageUrl} alt={product.name} className="w-16 h-16 rounded-lg object-cover bg-black/50 flex-shrink-0" />
                            ) : (
                              <div className="w-16 h-16 rounded-lg bg-black/50 flex items-center justify-center flex-shrink-0">
                                <Component className="w-8 h-8 text-white/20" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-white/40 uppercase font-bold">{catKey}</p>
                              <p className="text-sm text-white font-medium truncate">{product.name}</p>
                              <p className="text-sm text-secondary font-mono">${product.price.toLocaleString()}</p>
                              <button 
                                onClick={() => handleRemoveProduct(catKey as any)}
                                className="mt-2 text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                              >
                                <X className="w-3 h-3" /> Remove
                              </button>
                            </div>
                         </div>
                       );
                     }
                     return null;
                  })}
                  
                  {Object.keys(selectedProducts).length === 0 && (
                    <div className="text-center py-10 text-white/40">
                      <p>No items selected yet.</p>
                      <p className="text-xs mt-2 opacity-50">Select parts from the menu above to start building.</p>
                    </div>
                  )}
                </div>
             </ScrollArea>
             
             {/* Footer */}
             <div className="p-5 border-t border-white/5 bg-black/20">
                <div className="flex justify-between items-end mb-4">
                  <span className="text-sm text-white/40 font-medium">ESTIMATED TOTAL</span>
                  <span className="text-2xl font-mono text-white tracking-tight">${totalPrice.toLocaleString()}</span>
                </div>
                <GenerateButton 
                  disabled={!Object.keys(selectedProducts).length}
                  onClick={() => {
                    setShowMobileManifest(false);
                    handleGenerate();
                  }}
                />
             </div>
          </div>
        </div>
      )}

      {/* --- Right Island: Manifest --- */}
      <div className="hidden lg:flex absolute right-4 lg:right-6 top-20 lg:top-28 bottom-20 lg:bottom-28 w-72 lg:w-80 pointer-events-auto z-50 flex-col">
        <AcrylicCard className="flex flex-col h-full max-h-full overflow-hidden">
          <div className="p-4 lg:p-6 border-b border-white/5 flex-none">
            <h2 className="text-base lg:text-lg font-light text-white">Build</h2>
            <p className="text-[10px] lg:text-xs text-white/40 mt-1 font-mono uppercase">Current Configuration</p>
          </div>

          <ScrollArea className="flex-1 min-h-0 overflow-y-auto">
            <div className="p-3 lg:p-4 flex flex-col gap-2 lg:gap-3">
              {/* Define all categories for the manifest */}
              {['wheel', 'tire', 'suspension', 'spacer', 'accessory'].map((catKey) => {
                const product = selectedProducts[catKey as keyof typeof selectedProducts];
                const isConfiguring = configuringCategory === catKey;
                
                if (product) {
                  return (
                    <div key={catKey} className={cn(
                      "group relative rounded-xl bg-white/5 border transition-all duration-300",
                      isConfiguring ? "border-secondary/50 bg-secondary/10 shadow-[0_0_20px_rgba(139,92,246,0.15)]" : "border-white/5 hover:border-white/10"
                    )}>
                      <div className="p-3 flex gap-3">
                        {product.imageUrl ? (
                          <img src={product.imageUrl} alt={product.name} className="w-16 h-16 rounded-lg object-cover bg-black/50 flex-shrink-0" />
                        ) : (
                          <div className="w-16 h-16 rounded-lg bg-black/50 flex items-center justify-center flex-shrink-0">
                            <Component className="w-8 h-8 text-white/20" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0 pr-6">
                          <p className="text-xs text-white/40 uppercase font-bold tracking-wider mb-0.5">{catKey}</p>
                          <p className="text-sm text-white font-medium truncate">{product.name}</p>
                          <p className="text-sm text-secondary font-mono mt-1">${product.price.toLocaleString()}</p>
                          
                          {/* Show specs based on category */}
                          {(catKey === 'wheel' && (product as any).diameter) && (
                            <div className="mt-2 flex gap-2 text-[10px] text-white/40">
                              <span>{(product as any).diameter}×{(product as any).width}</span>
                              <span>+{(product as any).offset}</span>
                              <span>{(product as any).boltPattern}</span>
                            </div>
                          )}
                          {(catKey === 'tire' && (product as any).size) && (
                            <div className="mt-2 text-[10px] text-white/40">
                              <span>{(product as any).size}</span>
                            </div>
                          )}
                          
                          <div className="flex gap-2 mt-3">
                            <button className="flex-1 px-3 py-1.5 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-white/60 hover:text-white transition-all font-medium">
                              Details
                            </button>
                            <button 
                              onClick={() => setConfiguringCategory(isConfiguring ? null : catKey)}
                              className={cn(
                                "flex-1 px-3 py-1.5 rounded-md border text-xs transition-all font-medium flex items-center justify-center gap-1",
                                isConfiguring 
                                  ? "bg-secondary/20 border-secondary/40 text-secondary-foreground" 
                                  : "bg-white/5 hover:bg-white/10 border-white/10 text-white/60 hover:text-white"
                              )}
                            >
                              <Settings className="w-3 h-3" />
                              Configure
                            </button>
                          </div>
                        </div>
                      </div>
                      
                      {/* Configuration Panel */}
                      {isConfiguring && (
                        <div className="px-3 pb-3 pt-0 animate-in slide-in-from-top-2 duration-200">
                          <div className="mt-3 p-3 rounded-lg bg-black/20 border border-white/5 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] text-white/40 font-bold uppercase tracking-wider">Application</span>
                              <span className="text-[10px] text-secondary flex items-center gap-1 font-medium">
                                <Check className="w-3 h-3" /> Applied
                              </span>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-2">
                              {/* Front Axle Toggle */}
                              <button className="flex flex-col items-center gap-2 p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all group/axle">
                                <div className="flex gap-1">
                                  <div className="w-1.5 h-3 rounded-sm bg-secondary shadow-[0_0_8px_rgba(139,92,246,0.5)]" />
                                  <div className="w-1.5 h-3 rounded-sm bg-secondary shadow-[0_0_8px_rgba(139,92,246,0.5)]" />
                                </div>
                                <span className="text-[10px] text-white/60 group-hover/axle:text-white">Front Axle</span>
                              </button>
                              
                              {/* Rear Axle Toggle */}
                              <button className="flex flex-col items-center gap-2 p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all group/axle">
                                <div className="flex gap-1">
                                  <div className="w-1.5 h-3 rounded-sm bg-secondary shadow-[0_0_8px_rgba(139,92,246,0.5)]" />
                                  <div className="w-1.5 h-3 rounded-sm bg-secondary shadow-[0_0_8px_rgba(139,92,246,0.5)]" />
                                </div>
                                <span className="text-[10px] text-white/60 group-hover/axle:text-white">Rear Axle</span>
                              </button>
                            </div>

                            <div className="pt-2 border-t border-white/5">
                              <div className="flex justify-between items-center mb-1.5">
                                <span className="text-[10px] text-white/40">Offset</span>
                                <span className="text-[10px] text-white font-mono">+35mm</span>
                              </div>
                              <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                                <div className="h-full w-3/4 bg-secondary" />
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      <button
                        onClick={() => handleRemoveProduct(catKey as any)}
                        className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#0f0f11] border border-white/10 text-white/40 hover:text-white hover:border-red-500/50 hover:bg-red-500/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all shadow-lg z-10"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                } else {
                  // Placeholder for unselected items
                  return (
                    <div key={catKey} className="p-3 rounded-xl border border-white/5 border-dashed opacity-50 hover:opacity-100 transition-all cursor-pointer hover:bg-white/5" onClick={() => setActiveCategory(catKey === 'wheel' ? 'wheels' : catKey === 'tire' ? 'tires' : catKey === 'suspension' ? 'suspension' : catKey === 'spacer' ? 'spacers' : 'accessories')}>
                      <div className="flex items-center gap-3">
                         <div className="w-12 h-12 rounded-lg bg-white/5 flex items-center justify-center">
                            <div className="w-2 h-2 rounded-full bg-white/20" />
                         </div>
                         <div>
                           <p className="text-xs text-white/40 uppercase font-bold tracking-wider mb-0.5">{catKey}</p>
                           <p className="text-sm text-white/20 italic">Not selected</p>
                         </div>
                      </div>
                    </div>
                  );
                }
              })}
            </div>
          </ScrollArea>

          {/* Footer with Total & Generate */}
          <div className="p-5 border-t border-white/5 bg-black/20 flex-none">
            <div className="flex justify-between items-end mb-4">
              <span className="text-sm text-white/40 font-medium">ESTIMATED TOTAL</span>
              <span className="text-2xl font-mono text-white tracking-tight">{totalPrice > 0 ? `$${totalPrice.toLocaleString()}` : '$-'}</span>
            </div>

            <GenerateButton 
              disabled={!Object.keys(selectedProducts).length}
            />
          </div>
        </AcrylicCard>
      </div>

    </div>
  );
};
