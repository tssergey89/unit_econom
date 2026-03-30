import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabaseServer';

export async function POST(request: Request) {
  try {
    const supabase = createServerClient();
    const categories = await request.json();
    if (!Array.isArray(categories)) throw new Error("Invalid format: expected array");

    // Разбиваем на чанки по 500 для надежности, если массив очень большой
    const chunkSize = 500;
    for (let i = 0; i < categories.length; i += chunkSize) {
      const chunk = categories.slice(i, i + chunkSize);
      const { error } = await supabase.from('ozon_fee_matrix').upsert(chunk, { onConflict: 'category_name' });
      if (error) throw error;
    }

    return NextResponse.json({ success: true, count: categories.length });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
