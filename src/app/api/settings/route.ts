import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function GET() {
  console.log(">>> [SERVER] API: /api/settings GET START");
  try {
    const supabase = createServerClient();
    const { data: settings, error } = await supabase.from('calculator_settings').select('*').order('created_at', { ascending: false }).limit(1).maybeSingle();
    
    if (error) {
      console.error(">>> [SERVER] API: /api/settings - Supabase Error:", error.message);
      throw error;
    }

    console.log(">>> [SERVER] API: /api/settings GET Result:", !!settings);

    return NextResponse.json(settings || {}, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, ngrok-skip-browser-warning',
      }
    });
  } catch (e: any) {
    console.error(">>> [SERVER] API: /api/settings - Exception:", e.message);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const supabase = createServerClient();
    const body = await request.json();
    
    // Удаляем технические поля если они есть
    const { id, created_at, ...updateData } = body;
    
    const { data, error } = await supabase.from('calculator_settings').upsert([body]).select();
    if (error) throw error;
    
    return NextResponse.json(data[0], {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, ngrok-skip-browser-warning',
      }
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, ngrok-skip-browser-warning',
    },
  });
}
