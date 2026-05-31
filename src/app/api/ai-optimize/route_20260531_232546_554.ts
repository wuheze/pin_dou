import { NextRequest, NextResponse } from 'next/server';

const API_URL = 'https://api.apimart.ai/v1/images/generations';
const API_KEY = 'sk-0yliXdC53CCMtipZQ6MXw5ZcYAzBQL0ZfaTQin5oBffbS5RG';

export async function POST(request: NextRequest) {
  try {
    const { imageBase64, prompt } = await request.json();

    if (!prompt) {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }

    const payload = {
      model: 'gpt-image-2',
      prompt: prompt,
      n: 1,
      size: '1:1',
      resolution: '2k',
    };

    const resp = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const text = await resp.text();

    if (!resp.ok) {
      console.error('API error:', resp.status, text);
      return NextResponse.json({ error: 'API request failed', message: text }, { status: resp.status });
    }

    const data = JSON.parse(text);

    const imageUrl = data.data?.[0]?.url || data.url || data.image_url;

    if (imageUrl) {
      return NextResponse.json({ success: true, imageUrl });
    }

    return NextResponse.json({ error: 'No image URL in response', raw: data }, { status: 500 });
  } catch (error) {
    console.error('AI optimize error:', error);
    return NextResponse.json(
      { error: 'AI optimization failed', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}