import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// Coverage totals, walkshed areas and the six largest gaps, for 5 and 10 minutes.
export async function GET() {
  const { data, error } = await supabaseAdmin().rpc('summary_payload');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } });
}
