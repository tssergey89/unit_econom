import { NextResponse } from 'next/server';
export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) { return handle(req, params); }
export async function POST(req: Request, { params }: { params: Promise<{ path: string[] }> }) { return handle(req, params); }
export async function PUT(req: Request, { params }: { params: Promise<{ path: string[] }> }) { return handle(req, params); }
export async function DELETE(req: Request, { params }: { params: Promise<{ path: string[] }> }) { return handle(req, params); }
export async function PATCH(req: Request, { params }: { params: Promise<{ path: string[] }> }) { return handle(req, params); }

async function handle(request: Request, paramsPromise: any) {
  try {
    const { path } = await paramsPromise;
    const subPath = Array.isArray(path) ? path.join('/') : path;
    
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const url = new URL(request.url);
    const targetUrl = `${supabaseUrl}/${subPath}${url.search}`;

    const headers = new Headers(request.headers);
    headers.set('host', new URL(supabaseUrl).host);
    headers.delete('origin');
    headers.delete('referer');

    const body = ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer();

    const response = await fetch(targetUrl, {
      method: request.method,
      headers: headers,
      body: body,
      redirect: 'follow'
    });

    const responseHeaders = new Headers(response.headers);
    responseHeaders.set('Access-Control-Allow-Origin', '*');

    return new Response(response.body, {
      status: response.status,
      headers: responseHeaders
    });
  } catch (e: any) {
     return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
