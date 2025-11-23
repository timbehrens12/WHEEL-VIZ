# Wheel Scaling System - How It Works

## ✅ Both Directions Fully Supported

The system automatically detects whether you're **upsizing** or **downsizing** wheels and applies the correct scaling logic.

---

## 📐 **Scaling Logic**

### **Formula**
```
Scale Factor = New Diameter / Current Diameter
New Pixel Size = Current Pixel Size × Scale Factor
```

---

## 🔼 **UPSCALING Example (18" → 20")**

### **Input:**
- Current Setup: 18" wheels
- Selected Wheels: 20" wheels
- Diameter Change: +2" (11.1% larger)

### **Generated Instructions:**
```
⚠️ WHEEL SIZE UPGRADE DETECTED - MUST PHYSICALLY GROW ⚠️
Current Setup: 18" wheels (visible in photo)
New Setup: 20" wheels (2.0" LARGER)
SCALE FACTOR: 1.111× (multiply current size by this)

🚨 MANDATORY PIXEL SCALING INSTRUCTIONS 🚨
1. MEASURE current wheel diameter in pixels (top to bottom)
2. MULTIPLY by 1.111 to get NEW wheel diameter
3. DRAW the new wheel at this LARGER pixel size
4. Example: If current wheel is 400px → new wheel MUST be 444px

CRITICAL VISUALIZATION RULES:
1. RIM SIZE: The visible wheel/rim portion must be PHYSICALLY LARGER (11% increase).
   - The rim should take up MORE of the total wheel well area
   - The rim extends closer to the edges of the wheel well
   - The wheel looks BIGGER, not just different design

2. TIRE SIDEWALL: The rubber tire sidewall must appear approximately 6% THINNER/LOWER.
   - Example: If current tire sidewall is 3 inches tall, new sidewall should be ~2.8 inches
   - This is because larger rims require lower-profile tires
   - The tire looks more "stretched" and less "meaty"

❌ COMMON MISTAKE TO AVOID:
DO NOT just change the wheel design while keeping the same size!
The wheel MUST be drawn LARGER - this is a 2.0" diameter increase!
```

---

## 🔽 **DOWNSCALING Example (20" → 18")**

### **Input:**
- Current Setup: 20" wheels
- Selected Wheels: 18" wheels
- Diameter Change: -2" (10% smaller)

### **Generated Instructions:**
```
⚠️ WHEEL SIZE DOWNGRADE DETECTED - MUST PHYSICALLY SHRINK ⚠️
Current Setup: 20" wheels (visible in photo)
New Setup: 18" wheels (2.0" SMALLER)
SCALE FACTOR: 0.900× (multiply current size by this)

🚨 MANDATORY PIXEL SCALING INSTRUCTIONS 🚨
1. MEASURE current wheel diameter in pixels (top to bottom)
2. MULTIPLY by 0.900 to get NEW wheel diameter
3. DRAW the new wheel at this SMALLER pixel size
4. Example: If current wheel is 400px → new wheel MUST be 360px

CRITICAL VISUALIZATION RULES:
1. RIM SIZE: The visible wheel/rim portion must be PHYSICALLY SMALLER (10% reduction).
   - The rim should take up LESS of the total wheel well area
   - More space between rim edge and wheel well edge
   - The wheel looks SMALLER, not just different design

2. TIRE SIDEWALL: The rubber tire sidewall must appear approximately 6% THICKER/TALLER.
   - Example: If current tire sidewall is 2 inches tall, new sidewall should be ~2.1 inches
   - This is because smaller rims require taller-profile tires
   - The tire looks more "meaty" and less "stretched"

❌ COMMON MISTAKE TO AVOID:
DO NOT just change the wheel design while keeping the same size!
The wheel MUST be drawn SMALLER - this is a 2.0" diameter reduction!
```

---

## 📊 **Scale Factor Examples**

| Current | New | Scale Factor | Direction | Pixel Example (400px base) |
|---------|-----|--------------|-----------|----------------------------|
| 17" | 18" | 1.059× | ⬆️ Upscale | 400px → 424px |
| 18" | 19" | 1.056× | ⬆️ Upscale | 400px → 422px |
| 18" | 20" | 1.111× | ⬆️ Upscale | 400px → 444px |
| 18" | 22" | 1.222× | ⬆️ Upscale | 400px → 489px |
| 22" | 20" | 0.909× | ⬇️ Downscale | 400px → 364px |
| 20" | 18" | 0.900× | ⬇️ Downscale | 400px → 360px |
| 19" | 18" | 0.947× | ⬇️ Downscale | 400px → 379px |
| 18" | 17" | 0.944× | ⬇️ Downscale | 400px → 378px |

---

## 🎯 **How to Test**

### **Test Upscaling:**
1. Upload a car photo
2. Set Current Setup: 18" diameter
3. Select a 20" wheel from gallery
4. Click Generate
5. **Expected:** New wheels should be visibly **LARGER** (11% bigger)

### **Test Downscaling:**
1. Upload a car photo
2. Set Current Setup: 20" diameter
3. Select an 18" wheel from gallery
4. Click Generate
5. **Expected:** New wheels should be visibly **SMALLER** (10% smaller)

---

## 🔧 **Technical Details**

### **Code Location:**
- **Delta Calculator:** `lib/deltaCalculator.ts` (lines 141-224)
- **API Prompt:** `app/api/test-visualize/route.ts` (lines 129-210)

### **Threshold:**
- Scaling instructions only trigger if diameter change > 2%
- This prevents unnecessary instructions for same-size replacements

### **Scale Factor Calculation:**
```typescript
const scaleFactor = product.diameter / current.rimDiameter;

// Examples:
// 20" → 18" = 18/20 = 0.900 (90% of original = SMALLER)
// 18" → 20" = 20/18 = 1.111 (111% of original = LARGER)
```

---

## ✅ **Verification Checklist**

When testing, verify:
- [ ] Scale factor is calculated correctly
- [ ] Instructions explicitly state "LARGER" or "SMALLER"
- [ ] Pixel math example is shown (e.g., "400px → 360px")
- [ ] Tire sidewall adjusts inversely (bigger rim = thinner tire)
- [ ] Warning about common mistakes is included
- [ ] Visual reference diagram is provided

---

## 🚀 **Result**

The system now provides **extremely explicit, math-based instructions** that tell the AI:
1. Exactly what scale factor to use
2. Step-by-step pixel calculation
3. Concrete examples with numbers
4. What NOT to do (common mistakes)
5. Validation steps to verify correctness

This should dramatically improve the AI's ability to actually scale wheels up or down correctly! 🎯

