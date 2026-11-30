import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

// Chamado pelo agendamento diário da Vercel para o projeto gratuito do Supabase não pausar por inatividade.
export async function GET(request: Request) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || request.headers.get("authorization") !== `Bearer ${segredo}`) {
    return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  }
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
  await supabase.from("categorias").select("id").limit(1); // a requisição chega ao banco; o resultado não importa
  return NextResponse.json({ ok: true });
}
