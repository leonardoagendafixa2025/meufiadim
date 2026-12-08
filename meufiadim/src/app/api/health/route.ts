import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/encomendas";

export const dynamic = "force-dynamic";

/**
 * GET /api/health
 * Endpoint leve e silencioso para manter o banco Supabase ativo (keep-alive).
 */
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("stores").select("id").limit(1);

    if (error) {
      return NextResponse.json(
        { ok: false, db: false, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      db: true,
      ts: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, db: false, error: err?.message || "Erro interno" },
      { status: 500 }
    );
  }
}
