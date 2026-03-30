import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const supabase = createServerClient();
    const { categories } = await request.json();
    if (!categories || categories.length === 0) return NextResponse.json({});
    
    console.log(">>> [SERVER] API: /api/ozon-fees POST START for categories:", categories.length);

    const { data, error } = await supabase
      .from('ozon_fee_matrix')
      .select('category_name, fbo_fees, fbs_fees')
      .in('category_name', categories);
      
    if (error) {
      console.error(">>> [SERVER] API: /api/ozon-fees - Supabase Error:", error.message);
      throw error;
    }
    
    const matrixMap: Record<string, any> = {};
    data.forEach(row => {
      matrixMap[row.category_name] = {
        fbo_fees: row.fbo_fees,
        fbs_fees: row.fbs_fees
      };
    });
    
    console.log(">>> [SERVER] API: /api/ozon-fees Success, found:", data.length);

    return NextResponse.json(matrixMap, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, ngrok-skip-browser-warning',
      }
    });
  } catch (e: any) {
    console.error(">>> [SERVER] API: /api/ozon-fees - Exception:", e.message);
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
