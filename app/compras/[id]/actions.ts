"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { hoje, msgErro } from "@/lib/format";

function volta(id: string, erro?: string): never {
  revalidatePath(`/compras/${id}`);
  redirect(`/compras/${id}${erro ? `?erro=${encodeURIComponent(erro)}` : ""}`);
}

export async function registrarRecebimento(fd: FormData) {
  const id = String(fd.get("solicitacao_id"));
  const quantidade = Number(fd.get("quantidade"));
  if (!(quantidade > 0)) volta(id, "Informe uma quantidade maior que zero.");
  const { error } = await (await createServerClient()).from("recebimentos").insert({
    item_id: String(fd.get("item_id")), data: String(fd.get("data") || hoje()), quantidade,
  });
  volta(id, error ? msgErro(error) : undefined);
}

export async function registrarFollowup(fd: FormData) {
  const id = String(fd.get("solicitacao_id"));
  const { error } = await (await createServerClient()).from("followups").insert({
    solicitacao_id: id, data: String(fd.get("data") || hoje()),
    com_quem: String(fd.get("com_quem") ?? "") || null, resposta: String(fd.get("resposta") ?? "") || null,
  });
  volta(id, error ? msgErro(error) : undefined);
}

export async function encerrarSolicitacao(fd: FormData) {
  const id = String(fd.get("solicitacao_id"));
  const { error } = await (await createServerClient()).from("solicitacoes").update({ encerrada_em: hoje() }).eq("id", id);
  volta(id, error ? msgErro(error) : undefined);
}

export async function vincularManutencao(fd: FormData) {
  const id = String(fd.get("solicitacao_id"));
  const manutencao = String(fd.get("manutencao_id") ?? "") || null;
  const { error } = await (await createServerClient()).from("solicitacoes").update({ manutencao_id: manutencao }).eq("id", id);
  volta(id, error ? msgErro(error) : undefined);
}

export async function reabrirSolicitacao(fd: FormData) {
  const id = String(fd.get("solicitacao_id"));
  const { error } = await (await createServerClient()).from("solicitacoes").update({ encerrada_em: null }).eq("id", id);
  volta(id, error ? msgErro(error) : undefined);
}
