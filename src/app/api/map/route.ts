import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// All map layers as one JSON document (villages, stops, walksheds, boundaries, labels).
export async function GET() {
  const { data, error } = await supabaseAdmin().rpc('map_payload');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } });
}
