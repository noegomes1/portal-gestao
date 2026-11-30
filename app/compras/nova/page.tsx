import { listarCategorias } from "@/app/categorias/actions";
import { createServerClient } from "@/lib/supabase/server";
import { hoje } from "@/lib/format";
import NovaForm from "./NovaForm";

export default async function Nova() {
  const supabase = await createServerClient();
  const [categorias, { data }] = await Promise.all([listarCategorias(), supabase.from("manutencoes").select("id, titulo, equipamentos(nome)").neq("status", "concluida").order("criada_em", { ascending: false })]);
  const manutencoes = ((data ?? []) as unknown as { id: string; titulo: string; equipamentos: { nome: string } | null }[]).map((m) => ({ id: m.id, titulo: m.titulo, equipamento: m.equipamentos?.nome ?? "—" }));
  return (<><h1>Nova solicitação</h1><NovaForm categorias={categorias} manutencoes={manutencoes} hoje={hoje()} /></>);
}
