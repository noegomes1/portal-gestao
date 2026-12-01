import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

const TABELAS = ["categorias", "solicitacoes", "itens", "recebimentos", "followups", "equipamentos", "manutencoes", "manutencao_log", "fornecedores", "fornecedor_servicos", "fornecedor_equipamentos", "tarefas", "subacoes"] as const;

export async function GET() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ erro: "não autenticado" }, { status: 401 });
  const dump: Record<string, unknown[]> = {};
  for (const t of TABELAS) dump[t] = (await supabase.from(t).select("*")).data ?? [];
  return new NextResponse(JSON.stringify({ exportado_em: new Date().toISOString(), ...dump }, null, 2), {
    headers: { "content-type": "application/json", "content-disposition": `attachment; filename="portal-export.json"` },
  });
}
