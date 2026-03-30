import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabaseServer';

export async function GET() {
  console.log("API: /api/products GET request received");
  try {
    const supabase = createServerClient();
    
    // Ранее здесь была проверка getUser(), теперь работаем напрямую через Service Role

    const { data: prods, error } = await supabase
      .from('products')
      .select(`
        id, article, name, ozon_category, print_time_hours, weight_volumetric, created_at,
        product_components (
          id, amount,
          materials ( id, name, type, cost_per_unit )
        )
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error("API: /api/products - Supabase Error:", error);
      throw error;
    }
    
    console.log(">>> [SERVER] API: /api/products GET Result:", error ? "ERROR" : `SUCCESS (count: ${prods?.length})`);
    
    return NextResponse.json(prods || [], {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, DELETE',
        'Access-Control-Allow-Headers': 'Content-Type, ngrok-skip-browser-warning',
      }
    });
  } catch (e: any) {
    console.error(">>> [SERVER] API: /api/products - Exception:", e.message);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const supabase = createServerClient();
    const body = await request.json();
    const { id, article, name, ozon_category, print_time_hours, components, retail_price, drr_percent } = body;

    if (id) {
      // Это UPDATE
      const updateData: any = {};
      if (article !== undefined) updateData.article = article;
      if (name !== undefined) updateData.name = name;
      if (ozon_category !== undefined) updateData.ozon_category = ozon_category;
      if (print_time_hours !== undefined) updateData.print_time_hours = print_time_hours;
      if (retail_price !== undefined) updateData.retail_price = retail_price;
      if (drr_percent !== undefined) updateData.drr_percent = drr_percent;

      const { error: pErr } = await supabase.from('products').update(updateData).eq('id', id);
      if (pErr) throw pErr;

      // Если переданы компоненты - обновляем их (удаляем старые, вставляем новые)
      if (components) {
        await supabase.from('product_components').delete().eq('product_id', id);
        if (components.length > 0) {
          const comps = components.map((c: any) => ({
            product_id: id,
            material_id: c.material_id,
            amount: c.amount
          }));
          const { error: cErr } = await supabase.from('product_components').insert(comps);
          if (cErr) throw cErr;
        }
      }
      return NextResponse.json({ success: true });
    } else {
      // Это INSERT
      const { data: pData, error: pErr } = await supabase
        .from('products')
        .insert([{ article, name, ozon_category, print_time_hours }])
        .select();
      if (pErr) throw pErr;

      const productId = pData[0].id;
      if (components?.length > 0) {
        const comps = components.map((c: any) => ({
          product_id: productId,
          material_id: c.material_id,
          amount: c.amount
        }));
        const { error: cErr } = await supabase.from('product_components').insert(comps);
        if (cErr) throw cErr;
      }
      return NextResponse.json({ id: productId });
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

    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
