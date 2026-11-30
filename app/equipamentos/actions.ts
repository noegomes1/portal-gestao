"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { msgErroBanco, txtOpc } from "@/lib/format";

export type Equipamento = { id: string; nome: string; tag: string | null; setor: string | null };

export async function listarEquipamentos(): Promise<Equipamento[]> {
  const { data } = await (await createServerClient()).from("equipamentos").select("id, nome, tag, setor").order("nome");
  return (data ?? []) as Equipamento[];
}
function volta(erro?: string): never {
  revalidatePath("/equipamentos");
  redirect(erro ? `/equipamentos?erro=${encodeURIComponent(erro)}` : "/equipamentos");
}
export async function criarEquipamento(fd: FormData) {
  const nome = String(fd.get("nome") ?? "").trim();
  if (!nome) volta("Informe o nome do equipamento.");
  const { error } = await (await createServerClient()).from("equipamentos").insert({ nome, tag: txtOpc(fd.get("tag")), setor: txtOpc(fd.get("setor")) });
  volta(error ? msgErroBanco(error) : undefined);
}
export async function editarEquipamento(fd: FormData) {
  const nome = String(fd.get("nome") ?? "").trim();
  if (!nome) volta("Informe o nome do equipamento.");
  const { error } = await (await createServerClient()).from("equipamentos").update({ nome, tag: txtOpc(fd.get("tag")), setor: txtOpc(fd.get("setor")) }).eq("id", String(fd.get("id")));
  volta(error ? msgErroBanco(error) : undefined);
}
export async function excluirEquipamento(fd: FormData) {
  const { error } = await (await createServerClient()).from("equipamentos").delete().eq("id", String(fd.get("id")));
  volta(error ? msgErroBanco(error) : undefined);
}
