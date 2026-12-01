"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { msgErroBanco, txtOpc } from "@/lib/format";

const STATUS = ["a_fazer", "em_andamento", "concluida"];
const PRIO = ["baixa", "media", "alta"];

function irPara(caminho: string, erro?: string): never {
  revalidatePath("/tarefas");
  revalidatePath(caminho);
  revalidatePath("/");
  redirect(erro ? `${caminho}?erro=${encodeURIComponent(erro)}` : caminho);
}
function campos(fd: FormData) {
  const prio = txtOpc(fd.get("prioridade"));
  return { titulo: String(fd.get("titulo") ?? "").trim(), descricao: txtOpc(fd.get("descricao")), prazo: txtOpc(fd.get("prazo")), prioridade: prio && PRIO.includes(prio) ? prio : null };
}
export async function criarTarefa(fd: FormData) {
  const c = campos(fd);
  if (!c.titulo) irPara("/tarefas", "Informe o título da tarefa.");
  const { data, error } = await (await createServerClient()).from("tarefas").insert(c).select("id").single();
  if (error || !data) irPara("/tarefas", msgErroBanco(error));
  irPara(`/tarefas/${data.id}`);
}
export async function atualizarTarefa(fd: FormData) {
  const id = String(fd.get("id"));
  const c = campos(fd);
  if (!c.titulo) irPara(`/tarefas/${id}`, "Informe o título da tarefa.");
  const status = String(fd.get("status"));
  if (!STATUS.includes(status)) irPara(`/tarefas/${id}`, "Status inválido.");
  const { error } = await (await createServerClient()).from("tarefas").update({ ...c, status }).eq("id", id);
  irPara(`/tarefas/${id}`, error ? msgErroBanco(error) : undefined);
}
export async function excluirTarefa(fd: FormData) {
  const { error } = await (await createServerClient()).from("tarefas").delete().eq("id", String(fd.get("id")));
  irPara("/tarefas", error ? msgErroBanco(error) : undefined);
}
export async function adicionarSubacao(fd: FormData) {
  const tarefa = String(fd.get("tarefa_id"));
  const titulo = String(fd.get("titulo") ?? "").trim();
  if (!titulo) irPara(`/tarefas/${tarefa}`, "Informe o título da subação.");
  const { error } = await (await createServerClient()).from("subacoes").insert({ tarefa_id: tarefa, titulo, prazo: txtOpc(fd.get("prazo")) });
  irPara(`/tarefas/${tarefa}`, error ? msgErroBanco(error) : undefined);
}
export async function atualizarSubacao(fd: FormData) {
  const tarefa = String(fd.get("tarefa_id"));
  const titulo = String(fd.get("titulo") ?? "").trim();
  const status = String(fd.get("status"));
  if (!titulo) irPara(`/tarefas/${tarefa}`, "Informe o título da subação.");
  if (!STATUS.includes(status)) irPara(`/tarefas/${tarefa}`, "Status inválido.");
  const { error } = await (await createServerClient()).from("subacoes").update({ titulo, status, prazo: txtOpc(fd.get("prazo")) }).eq("id", String(fd.get("id")));
  irPara(`/tarefas/${tarefa}`, error ? msgErroBanco(error) : undefined);
}
export async function removerSubacao(fd: FormData) {
  const tarefa = String(fd.get("tarefa_id"));
  const { error } = await (await createServerClient()).from("subacoes").delete().eq("id", String(fd.get("id")));
  irPara(`/tarefas/${tarefa}`, error ? msgErroBanco(error) : undefined);
}
