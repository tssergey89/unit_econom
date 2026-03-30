import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const supabase = createServerClient();
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    
    if (!query) return NextResponse.json([]);
    
    console.log(">>> [SERVER] API: /api/ozon-categories GET START for query:", query);

    const { data, error } = await supabase
      .from('ozon_fee_matrix')
      .select('category_name')
      .ilike('category_name', `%${query}%`)
      .order('category_name', { ascending: true })
      .limit(100);
      
    if (error) {
      console.error(">>> [SERVER] API: /api/ozon-categories - Supabase Error:", error.message);
      throw error;
    }
    
    const categories = data.map(d => d.category_name);

    return NextResponse.json(categories, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, ngrok-skip-browser-warning',
      }
    });
  } catch (e: any) {
    console.error(">>> [SERVER] API: /api/ozon-categories - Exception:", e.message);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, ngrok-skip-browser-warning',
    },
  });
}
