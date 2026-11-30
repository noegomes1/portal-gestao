"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { msgErroBanco, numOpc, txtOpc } from "@/lib/format";

function campos(fd: FormData) {
  const prazo = numOpc(fd.get("prazo_dias"));
  if (prazo !== null && (Number.isNaN(prazo) || prazo < 0 || !Number.isInteger(prazo))) return { erro: "O prazo precisa ser um número inteiro de dias, maior ou igual a zero." };
  const nome = String(fd.get("nome") ?? "").trim();
  if (!nome) return { erro: "Informe o nome do fornecedor." };
  return { valores: { nome, contato: txtOpc(fd.get("contato")), tipo_servico: txtOpc(fd.get("tipo_servico")), prazo_dias: prazo, condicoes_pagamento: txtOpc(fd.get("condicoes_pagamento")), observacoes: txtOpc(fd.get("observacoes")) } };
}
function volta(caminho: string, erro?: string): never {
  revalidatePath(caminho);
  redirect(erro ? `${caminho}?erro=${encodeURIComponent(erro)}` : caminho);
}

export async function criarFornecedor(fd: FormData) {
  const c = campos(fd);
  if (c.erro) volta("/fornecedores", c.erro);
  const { data, error } = await (await createServerClient()).from("fornecedores").insert(c.valores!).select("id").single();
  if (error) volta("/fornecedores", msgErroBanco(error));
  redirect(`/fornecedores/${data!.id}`);
}
export async function atualizarFornecedor(fd: FormData) {
  const id = String(fd.get("id")), caminho = `/fornecedores/${id}`;
  const c = campos(fd);
  if (c.erro) volta(caminho, c.erro);
  const { error } = await (await createServerClient()).from("fornecedores").update(c.valores!).eq("id", id);
  volta(caminho, error ? msgErroBanco(error) : undefined);
}
export async function excluirFornecedor(fd: FormData) {
  const { error } = await (await createServerClient()).from("fornecedores").delete().eq("id", String(fd.get("id")));
  volta("/fornecedores", error ? msgErroBanco(error) : undefined);
}
export async function adicionarServico(fd: FormData) {
  const id = String(fd.get("fornecedor_id")), caminho = `/fornecedores/${id}`;
  const descricao = String(fd.get("descricao") ?? "").trim();
  const preco = numOpc(fd.get("preco"));
  if (!descricao) volta(caminho, "Descreva o serviço.");
  if (preco !== null && (Number.isNaN(preco) || preco < 0)) volta(caminho, "O preço precisa ser um número maior ou igual a zero.");
  const { error } = await (await createServerClient()).from("fornecedor_servicos").insert({ fornecedor_id: id, descricao, preco });
  volta(caminho, error ? msgErroBanco(error) : undefined);
}
export async function removerServico(fd: FormData) {
  const id = String(fd.get("fornecedor_id"));
  await (await createServerClient()).from("fornecedor_servicos").delete().eq("id", String(fd.get("id")));
  volta(`/fornecedores/${id}`);
}
export async function vincularEquipamento(fd: FormData) {
  const id = String(fd.get("fornecedor_id")), caminho = `/fornecedores/${id}`;
  const equipamento_id = String(fd.get("equipamento_id") ?? "");
  if (!equipamento_id) volta(caminho, "Escolha um equipamento.");
  const { error } = await (await createServerClient()).from("fornecedor_equipamentos").insert({ fornecedor_id: id, equipamento_id });
  volta(caminho, error ? msgErroBanco(error) : undefined);
}
export async function desvincularEquipamento(fd: FormData) {
  const id = String(fd.get("fornecedor_id"));
  await (await createServerClient()).from("fornecedor_equipamentos").delete().eq("fornecedor_id", id).eq("equipamento_id", String(fd.get("equipamento_id")));
  volta(`/fornecedores/${id}`);
}
