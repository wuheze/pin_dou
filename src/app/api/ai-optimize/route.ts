import { NextRequest, NextResponse } from 'next/server';

const BASE_URL = 'https://api.apimart.ai/v1';
const API_KEY = 'sk-0yliXdC53CCMtipZQ6MXw5ZcYAzBQL0ZfaTQin5oBffbS5RG';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // ========== 轮询模式：已提交任务的进度查询 ==========
    if (body.taskId && !body.imageBase64) {
      const resp = await fetch(`${BASE_URL}/tasks/${body.taskId}`, {
        headers: { 'Authorization': `Bearer ${API_KEY}` },
      });
      const text = await resp.text();

      if (!resp.ok) {
        return NextResponse.json(
          { status: 'failed', error: `Poll failed: ${resp.status}` },
          { status: resp.status }
        );
      }

      const data = JSON.parse(text);

      if (data.data?.status === 'completed') {
        const url = data.data.result?.images?.[0]?.url;
        const imageUrl = Array.isArray(url) ? url[0] : typeof url === 'string' ? url : null;
        if (!imageUrl) {
          return NextResponse.json({ status: 'failed', error: 'No image URL in result' }, { status: 500 });
        }
        return NextResponse.json({ status: 'completed', imageUrl });
      }

      if (data.data?.status === 'failed') {
        return NextResponse.json({
          status: 'failed',
          error: data.data.error || 'Task failed',
        });
      }

      return NextResponse.json({
        status: 'processing',
        progress: data.data?.progress || 0,
      });
    }

    // ========== 提交模式：提交新任务 ==========
    const { imageBase64, prompt } = body;

    if (!prompt) {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }

    const payload: Record<string, unknown> = {
      model: 'gpt-image-2',
      prompt,
      n: 1,
      size: '1:1',
      resolution: '2k',
    };

    if (imageBase64) {
      payload.image_urls = [imageBase64];
    }

    const resp = await fetch(`${BASE_URL}/images/generations`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const text = await resp.text();

    if (!resp.ok) {
      console.error('API submit error:', resp.status, text);
      return NextResponse.json(
        { error: 'API request failed', message: text },
        { status: resp.status }
      );
    }

    const data = JSON.parse(text);
    const taskId = data.data?.[0]?.task_id;

    if (!taskId) {
      return NextResponse.json(
        { error: 'No task_id in response', raw: data },
        { status: 500 }
      );
    }

    console.log('Task submitted:', taskId);
    return NextResponse.json({ taskId });
  } catch (error) {
    console.error('AI optimize error:', error);
    return NextResponse.json(
      {
        error: 'AI optimization failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}