import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function GET() {
  console.log(">>> [SERVER] API: /api/v2-materials GET request started");
  try {
    const supabase = createServerClient();
    console.log(">>> [SERVER] Supabase client created for v2");
    
    const { data: mats, error } = await supabase
      .from('materials')
      .select('*')
      .order('created_at', { ascending: false });
    
    console.log(">>> [SERVER] V2 Data Fetch Result:", error ? "ERROR" : `SUCCESS (count: ${mats?.length})`);
    
    if (error) {
      console.error(">>> [SERVER] API V2 GET Materials Error:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(mats || [], {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, DELETE',
        'Access-Control-Allow-Headers': 'Content-Type, ngrok-skip-browser-warning',
      }
    });
  } catch (e: any) {
    console.error("API V2 GET Materials Exception:", e.message);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const supabase = createServerClient();
    const body = await request.json();
    const { id, type, name, cost_per_unit } = body;

    if (id) {
      const { data, error } = await supabase
        .from('materials')
        .update({ type, name, cost_per_unit })
        .eq('id', id)
        .select();
      if (error) throw error;
      return NextResponse.json(data[0]);
    } else {
      const { data, error } = await supabase
        .from('materials')
        .insert([{ type, name, cost_per_unit }])
        .select();
      if (error) throw error;
      return NextResponse.json(data[0]);
    }
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const supabase = createServerClient();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) throw new Error("ID is required");

    const { error } = await supabase.from('materials').delete().eq('id', id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
