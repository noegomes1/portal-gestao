"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { deInputDataHora, msgErroBanco, numOpc, txtOpc } from "@/lib/format";

export type Estado = { erro?: string };

function campos(fd: FormData) {
  const horas = numOpc(fd.get("horas_internas")), mo = numOpc(fd.get("custo_mao_obra")), se = numOpc(fd.get("custo_servico_externo"));
  if ([horas, mo, se].some((n) => n !== null && (Number.isNaN(n) || n < 0))) return { erro: "Horas e custos precisam ser números maiores ou iguais a zero." };
  return {
    valores: {
      titulo: String(fd.get("titulo") ?? "").trim(), tipo: String(fd.get("tipo") ?? "corretiva"),
      parada_inicio: deInputDataHora(fd.get("parada_inicio")), parada_fim: deInputDataHora(fd.get("parada_fim")),
      descricao: txtOpc(fd.get("descricao")), causa: txtOpc(fd.get("causa")),
      execucao: String(fd.get("execucao") ?? "interna"), executado_por: txtOpc(fd.get("executado_por")),
      fornecedor_id: txtOpc(fd.get("fornecedor_id")), horas_internas: horas, custo_mao_obra: mo, custo_servico_externo: se,
    },
  };
}

export async function criarManutencao(_: Estado, fd: FormData): Promise<Estado> {
  const c = campos(fd);
  if (c.erro) return { erro: c.erro };
  if (!c.valores!.titulo) return { erro: "Informe um título para a manutenção." };
  const equipamento_id = String(fd.get("equipamento_id") ?? "");
  if (!equipamento_id) return { erro: "Escolha o equipamento." };
  const { data, error } = await (await createServerClient()).from("manutencoes")
    .insert({ ...c.valores, equipamento_id, status: c.valores!.parada_inicio ? "em_andamento" : "aberta" }).select("id").single();
  if (error) return { erro: msgErroBanco(error) };
  redirect(`/manutencao/${data.id}`);
}

function volta(id: string, erro?: string): never {
  revalidatePath(`/manutencao/${id}`);
  redirect(`/manutencao/${id}${erro ? `?erro=${encodeURIComponent(erro)}` : ""}`);
}

export async function atualizarManutencao(fd: FormData) {
  const id = String(fd.get("id"));
  const c = campos(fd);
  if (c.erro) volta(id, c.erro);
  if (!c.valores!.titulo) volta(id, "Informe um título para a manutenção.");
  const { error } = await (await createServerClient()).from("manutencoes")
    .update({ ...c.valores, equipamento_id: String(fd.get("equipamento_id")) }).eq("id", id);
  volta(id, error ? msgErroBanco(error) : undefined);
}

export async function registrarLog(fd: FormData) {
  const id = String(fd.get("id"));
  const texto = String(fd.get("texto") ?? "").trim();
  if (!texto) volta(id, "Escreva o que aconteceu para registrar no log.");
  const { error } = await (await createServerClient()).from("manutencao_log").insert({ manutencao_id: id, texto });
  volta(id, error ? msgErroBanco(error) : undefined);
}

export async function concluirManutencao(fd: FormData) {
  const id = String(fd.get("id"));
  const supabase = await createServerClient();
  const { data: m } = await supabase.from("manutencoes").select("parada_inicio, parada_fim").eq("id", id).single();
  const upd: Record<string, string> = { status: "concluida" };
  if (m?.parada_inicio && !m.parada_fim) upd.parada_fim = new Date().toISOString();
  const { error } = await supabase.from("manutencoes").update(upd).eq("id", id);
  volta(id, error ? msgErroBanco(error) : undefined);
}

export async function reabrirManutencao(fd: FormData) {
  const id = String(fd.get("id"));
  const { error } = await (await createServerClient()).from("manutencoes").update({ status: "em_andamento" }).eq("id", id);
  volta(id, error ? msgErroBanco(error) : undefined);
}

export async function vincularCompra(fd: FormData) {
  const id = String(fd.get("id"));
  const solicitacao = String(fd.get("solicitacao_id") ?? "");
  if (!solicitacao) volta(id, "Escolha uma compra para ligar.");
  const { error } = await (await createServerClient()).from("solicitacoes").update({ manutencao_id: id }).eq("id", solicitacao);
  volta(id, error ? msgErroBanco(error) : undefined);
}
