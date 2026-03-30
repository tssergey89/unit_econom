import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function GET() {
  console.log(">>> [SERVER] API: /api/stats GET START");
  try {
    const supabase = createServerClient();
    const [mRes, pRes, fRes] = await Promise.all([
      supabase.from('materials').select('*', { count: 'exact', head: true }),
      supabase.from('products').select('*', { count: 'exact', head: true }),
      supabase.from('ozon_fee_matrix').select('*', { count: 'exact', head: true })
    ]);

    if (mRes.error || pRes.error || fRes.error) {
      console.error(">>> [SERVER] API: /api/stats - Error fetching counts:", { m: mRes.error, p: pRes.error, f: fRes.error });
    }

    const counts = {
      materialsCount: mRes.count || 0,
      productsCount: pRes.count || 0,
      categoriesCount: fRes.count || 0
    };

    console.log(">>> [SERVER] API: /api/stats result counts:", counts);

    return NextResponse.json(counts, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, ngrok-skip-browser-warning',
      }
    });
  } catch (e: any) {
    console.error(">>> [SERVER] API: /api/stats - Exception:", e.message);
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
