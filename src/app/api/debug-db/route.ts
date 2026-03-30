import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anon_key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    headers[key] = value;
  });

  const status: any = {
    timestamp: new Date().toISOString(),
    env: {
      supabase_url_configured: !!url,
      service_role_configured: !!key,
      anon_key_configured: !!anon_key,
      url_value: url ? `${url.substring(0, 15)}...` : null,
    },
    headers: {
      host: headers['host'],
      origin: headers['origin'],
      referer: headers['referer'],
      user_agent: headers['user-agent'],
      ngrok_warning_skip: headers['ngrok-skip-browser-warning'],
      x_forwarded_for: headers['x-forwarded-for'],
    },
    db_test: {
      status: "pending",
      data_count: 0,
      error: null
    }
  };

  try {
    const supabase = createServerClient();
    const { data, error } = await supabase.from('materials').select('id').limit(5);
    
    if (error) {
      status.db_test.status = "error";
      status.db_test.error = error.message;
    } else {
      status.db_test.status = "success";
      status.db_test.data_count = data?.length || 0;
      status.db_test.sample_id = data?.[0]?.id;
    }
  } catch (e: any) {
    status.db_test.status = "exception";
    status.db_test.error = e.message;
  }

  return NextResponse.json(status, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': '*',
    }
  });
}
