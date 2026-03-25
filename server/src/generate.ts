import type { GenerateRequest, GenerateResponse } from '@ai-canvas/shared';

const STABILITY_API_URL = 'https://api.stability.ai/v2beta/stable-image/generate/core';

export async function generateImage(req: GenerateRequest): Promise<GenerateResponse> {
  const apiKey = process.env.STABILITY_API_KEY;
  if (!apiKey) {
    return { success: false, error: 'STABILITY_API_KEY not configured' };
  }

  const styledPrompt = req.style
    ? `${req.style} ${req.prompt}`
    : req.prompt;

  try {
    const formData = new FormData();
    formData.append('prompt', styledPrompt);
    formData.append('output_format', 'png');

    if (req.width) formData.append('aspect_ratio', getAspectRatio(req.width, req.height));

    if (req.mode === 'image-to-image' && req.sourceImageBase64) {
      const imageBuffer = Buffer.from(req.sourceImageBase64, 'base64');
      const blob = new Blob([imageBuffer], { type: 'image/png' });
      formData.append('image', blob, 'source.png');
      formData.append('mode', 'image-to-image');
      formData.append('strength', '0.65');
    }

    const response = await fetch(STABILITY_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'application/json',
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      return { success: false, error: `Stability AI error (${response.status}): ${errorText}` };
    }

    const data = await response.json() as { image: string; finish_reason: string };
    return { success: true, imageBase64: data.image };
  } catch (error) {
    return { success: false, error: `Generation failed: ${error instanceof Error ? error.message : String(error)}` };
  }
}

function getAspectRatio(width: number, height: number): string {
  const ratio = width / height;
  if (ratio > 1.3) return '16:9';
  if (ratio < 0.77) return '9:16';
  if (ratio > 1.1) return '4:3';
  if (ratio < 0.9) return '3:4';
  return '1:1';
}
