import { Request, Response } from 'express';

export async function handleGenerate(req: Request, res: Response) {
  const { mode, prompt, style, sourceImageBase64, width = 1024, height = 1024 } = req.body;

  if (!prompt) {
    res.status(400).json({ error: 'Prompt is required' });
    return;
  }

  const fullPrompt = style ? `${style}${prompt}` : prompt;

  // Try Stability AI first, then Replicate
  const stabilityKey = process.env.STABILITY_API_KEY;
  const replicateKey = process.env.REPLICATE_API_KEY;

  if (stabilityKey) {
    try {
      const result = await generateWithStability(stabilityKey, fullPrompt, mode, sourceImageBase64, width, height);
      res.json({ image: result });
      return;
    } catch (err) {
      console.error('Stability AI error:', err);
    }
  }

  if (replicateKey) {
    try {
      const result = await generateWithReplicate(replicateKey, fullPrompt, width, height);
      res.json({ image: result });
      return;
    } catch (err) {
      console.error('Replicate error:', err);
    }
  }

  // Demo mode: return a placeholder gradient image
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#6366f1"/>
        <stop offset="100%" style="stop-color:#ec4899"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <text x="50%" y="45%" text-anchor="middle" fill="white" font-size="24" font-family="sans-serif">AI Generated</text>
    <text x="50%" y="55%" text-anchor="middle" fill="rgba(255,255,255,0.7)" font-size="14" font-family="sans-serif">${escapeXml(prompt.substring(0, 60))}</text>
  </svg>`;

  const base64 = Buffer.from(svg).toString('base64');
  res.json({ image: `data:image/svg+xml;base64,${base64}`, demo: true });
}

function escapeXml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

async function generateWithStability(
  apiKey: string,
  prompt: string,
  mode: string,
  sourceImageBase64: string | undefined,
  width: number,
  height: number
): Promise<string> {
  if (mode === 'image-to-image' && sourceImageBase64) {
    const imageData = sourceImageBase64.replace(/^data:image\/\w+;base64,/, '');
    const formData = new FormData();
    const imageBlob = new Blob([Buffer.from(imageData, 'base64')], { type: 'image/png' });
    formData.append('init_image', imageBlob, 'source.png');
    formData.append('prompt', prompt);
    formData.append('output_format', 'png');

    const response = await fetch(
      'https://api.stability.ai/v2beta/stable-image/generate/sd3',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
        body: formData,
      }
    );

    if (!response.ok) throw new Error(`Stability API error: ${response.status}`);
    const data = await response.json();
    return `data:image/png;base64,${data.image}`;
  }

  const formData = new FormData();
  formData.append('prompt', prompt);
  formData.append('output_format', 'png');
  formData.append('aspect_ratio', width === height ? '1:1' : '16:9');

  const response = await fetch(
    'https://api.stability.ai/v2beta/stable-image/generate/sd3',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
      body: formData,
    }
  );

  if (!response.ok) throw new Error(`Stability API error: ${response.status}`);
  const data = await response.json();
  return `data:image/png;base64,${data.image}`;
}

async function generateWithReplicate(
  apiKey: string,
  prompt: string,
  width: number,
  height: number
): Promise<string> {
  const response = await fetch('https://api.replicate.com/v1/predictions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      version: 'ac732df83cea7fff18b8472768c88ad041fa750ff7682a21affe81863cbe77e4',
      input: { prompt, width, height },
    }),
  });

  if (!response.ok) throw new Error(`Replicate API error: ${response.status}`);
  const prediction = await response.json();

  // Poll for completion
  let result = prediction;
  while (result.status !== 'succeeded' && result.status !== 'failed') {
    await new Promise((r) => setTimeout(r, 2000));
    const pollResponse = await fetch(`https://api.replicate.com/v1/predictions/${result.id}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    result = await pollResponse.json();
  }

  if (result.status === 'failed') throw new Error('Replicate generation failed');

  // Fetch the image and convert to base64
  const imageUrl = result.output[0];
  const imageResponse = await fetch(imageUrl);
  const buffer = Buffer.from(await imageResponse.arrayBuffer());
  return `data:image/png;base64,${buffer.toString('base64')}`;
}
