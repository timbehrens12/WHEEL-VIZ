/**
 * API Route: /api/generate-angle
 *
 * Generates different camera angles of a post-production vehicle image
 * using the same approach as the main visualization API
 */

import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini API (same as renderer.ts)
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || '');

export interface GenerateAngleRequest {
  image_data: string; // Base64 image data
  angle: 'front-wheel' | 'rear-wheel' | 'side' | '3/4';
  vehicle_description?: string;
}

export interface GenerateAngleResponse {
  success: boolean;
  generated_image_url?: string;
  error?: string;
}

/**
 * POST /api/generate-angle
 * Generate a new camera angle from existing image
 */
export async function POST(request: NextRequest) {
  try {
    const body: GenerateAngleRequest = await request.json();
    const { image_data, angle, vehicle_description } = body;

    // Validate required fields
    if (!image_data || !angle) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required fields: image_data, angle'
        } as GenerateAngleResponse,
        { status: 400 }
      );
    }

    // Validate Gemini API key
    if (!process.env.GOOGLE_AI_API_KEY) {
      throw new Error('GOOGLE_AI_API_KEY not configured');
    }

    // Process base64 image data
    // Expected format: "data:image/jpeg;base64,..." or just base64 string
    let imageBase64 = image_data;
    let mimeType = 'image/jpeg';

    if (image_data.includes('base64,')) {
      const parts = image_data.split('base64,');
      imageBase64 = parts[1];
      const mimeMatch = parts[0].match(/:(.*?);/);
      if (mimeMatch) {
        mimeType = mimeMatch[1];
      }
    }

    // Generate prompt based on angle
    const prompt = generateAnglePrompt(angle, vehicle_description);

    // Use Gemini 2.5 Flash Image for image generation as requested by user
    // This model supports multimodal input and can potentially generate images
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash-image' });

    // Prepare content with the image and angle prompt
    const contentParts = [
      { text: prompt },
      {
        inlineData: {
          mimeType: mimeType,
          data: imageBase64
        }
      }
    ];

    console.log('Sending Gemini request for angle generation...');

    // Generate the new angle image
    const result = await model.generateContent(contentParts);
    const response = result.response;

    // Check if we got an image response
    const candidates = response.candidates;
    const imageParts = candidates && candidates[0] && candidates[0].content && candidates[0].content.parts
      ? candidates[0].content.parts.filter((part: any) => part.inlineData)
      : [];

    if (imageParts && imageParts.length > 0 && imageParts[0].inlineData) {
      // We got an image back
      const generatedImageBase64 = imageParts[0].inlineData.data;
      console.log('Image generated successfully');

      return NextResponse.json(
        {
          success: true,
          generated_image_url: `data:image/jpeg;base64,${generatedImageBase64}`
        } as GenerateAngleResponse,
        { status: 200 }
      );
    } else {
      // Fallback to text analysis (same as before)
      const analysis = response.text();
      console.log('No image generated, falling back to text analysis:', analysis);

      return NextResponse.json(
        {
          success: true,
          generated_image_url: `data:${mimeType};base64,${imageBase64}`,
          error: `Angle Analysis: ${analysis.substring(0, 150)}... (Image generation not available, showing original)`
        } as GenerateAngleResponse,
        { status: 200 }
      );
    }

  } catch (error) {
    console.error('❌ Angle Generation Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error'
      } as GenerateAngleResponse,
      { status: 500 }
    );
  }
}

/**
 * Generate appropriate prompt for each camera angle
 */
function generateAnglePrompt(
  angle: 'front-wheel' | 'rear-wheel' | 'side' | '3/4',
  vehicleDescription?: string
): string {
  const baseContext = vehicleDescription 
    ? `This is a ${vehicleDescription} with custom wheels and modifications.`
    : 'This is a modified vehicle with custom wheels.';

  const angleInstructions = {
    'front-wheel': `
═══════════════════════════════════════════════════════════
FRONT WHEEL CLOSE-UP VIEW - STRICT CAMERA SPECIFICATIONS
═══════════════════════════════════════════════════════════

CAMERA POSITION (MUST FOLLOW EXACTLY):
- Distance: 4-5 feet from the front wheel center
- Height: 2.5 feet from ground (low angle, eye-level with wheel center)
- Horizontal Angle: 35-40 degrees from vehicle centerline (slight angle, NOT straight-on)
- Vertical Angle: Level (0 degrees tilt)

FRAMING REQUIREMENTS:
- Primary Subject: FRONT wheel (driver or passenger side - pick one and stick to it)
- Wheel should occupy 40-50% of frame
- Include: Full wheel, tire, brake caliper, partial fender, suspension components
- Background: Minimal vehicle body visible, focus on wheel well area
- DO NOT show: Rear wheel, full vehicle side, opposite side wheels

COMPOSITION RULES:
- Wheel positioned slightly off-center (rule of thirds)
- Fender edge visible at top of frame
- Ground/pavement visible at bottom
- Slight depth of field (wheel sharp, background slightly soft)

CONSISTENCY CHECKLIST:
✓ Same wheel (front left OR front right - not both, not alternating)
✓ Same distance (4-5 feet)
✓ Same angle (35-40 degrees)
✓ Same height (2.5 feet)
✓ Wheel occupies 40-50% of frame
`,
    
    'rear-wheel': `
═══════════════════════════════════════════════════════════
REAR WHEEL CLOSE-UP VIEW - STRICT CAMERA SPECIFICATIONS
═══════════════════════════════════════════════════════════

CAMERA POSITION (MUST FOLLOW EXACTLY):
- Distance: 4-5 feet from the rear wheel center
- Height: 2.5 feet from ground (low angle, eye-level with wheel center)
- Horizontal Angle: 35-40 degrees from vehicle centerline (slight angle, NOT straight-on)
- Vertical Angle: Level (0 degrees tilt)

FRAMING REQUIREMENTS:
- Primary Subject: REAR wheel (driver or passenger side - pick one and stick to it)
- Wheel should occupy 40-50% of frame
- Include: Full wheel, tire, brake caliper, partial fender, exhaust tips (if visible), rear diffuser edge
- Background: Minimal vehicle body visible, focus on wheel well area
- DO NOT show: Front wheel, full vehicle side, opposite side wheels

COMPOSITION RULES:
- Wheel positioned slightly off-center (rule of thirds)
- Fender edge visible at top of frame
- Ground/pavement visible at bottom
- Exhaust tips visible if present
- Slight depth of field (wheel sharp, background slightly soft)

CONSISTENCY CHECKLIST:
✓ Same wheel (rear left OR rear right - not both, not alternating)
✓ Same distance (4-5 feet)
✓ Same angle (35-40 degrees)
✓ Same height (2.5 feet)
✓ Wheel occupies 40-50% of frame
`,
    
    'side': `
═══════════════════════════════════════════════════════════
SIDE PROFILE VIEW - STRICT CAMERA SPECIFICATIONS
═══════════════════════════════════════════════════════════

CAMERA POSITION (MUST FOLLOW EXACTLY):
- Distance: 20-25 feet from vehicle centerline
- Height: 3.5 feet from ground (slightly below roof line)
- Horizontal Angle: EXACTLY 90 degrees (perfect side profile)
- Vertical Angle: Level (0 degrees tilt)

FRAMING REQUIREMENTS:
- Show: Complete vehicle from front bumper to rear bumper
- Both wheels on visible side MUST be clearly shown
- Vehicle should occupy 60-70% of frame width
- Equal space on left and right of vehicle
- Horizon line at vehicle's mid-height

COMPOSITION RULES:
- Vehicle perfectly horizontal (not angled)
- Both wheels visible with proper spacing
- Full vehicle profile from nose to tail
- Background simple and uncluttered
- Ground line straight and level

CONSISTENCY CHECKLIST:
✓ Perfect 90-degree side angle (no 3/4 view)
✓ Both wheels visible
✓ Full vehicle length shown
✓ Vehicle centered in frame
✓ Horizon level
`,
    
    '3/4': `
═══════════════════════════════════════════════════════════
3/4 FRONT ANGLE VIEW - STRICT CAMERA SPECIFICATIONS
═══════════════════════════════════════════════════════════

CAMERA POSITION (MUST FOLLOW EXACTLY):
- Distance: 15-18 feet from front bumper center
- Height: 3.5 feet from ground (slightly below roof line)
- Horizontal Angle: EXACTLY 45 degrees from vehicle centerline (front-left or front-right)
- Vertical Angle: Level (0 degrees tilt)

FRAMING REQUIREMENTS:
- Show: Front fascia + one complete side
- Visible: Front wheel + side wheel (both on same side)
- Vehicle should occupy 65-75% of frame
- Front bumper and headlights clearly visible
- One full side profile visible

COMPOSITION RULES:
- Vehicle positioned with front corner closest to camera
- Both wheels on visible side shown with proper spacing
- Front grille/headlights prominent
- Side character lines visible
- Background at 45-degree angle to vehicle

CONSISTENCY CHECKLIST:
✓ Exactly 45-degree angle (not 30, not 60)
✓ Both wheels on visible side shown
✓ Front and side equally prominent
✓ Distance 15-18 feet
✓ Height 3.5 feet
`
  };

  return `${baseContext}

${angleInstructions[angle]}

CRITICAL REQUIREMENTS:
- Preserve EXACT wheel design, size, offset, and fitment
- Maintain EXACT ride height and stance (lowered/stock/lifted)
- Keep EXACT tire profile and wheel-to-fender gap
- Preserve all visible modifications
- Match lighting conditions and time of day
- Match background environment style
- Maintain photorealistic quality
- Keep same vehicle color and finish
- Preserve any visible camber, stretch, or aggressive fitment

Generate a photorealistic image from the ${angle} perspective of this same vehicle in the same location.`;
}
