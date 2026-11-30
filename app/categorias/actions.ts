"use server";
import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";

export async function listarCategorias() {
  const supabase = await createServerClient();
  const { data } = await supabase.from("categorias").select("id, nome").order("nome");
  return data ?? [];
}
export async function criarCategoria(fd: FormData) {
  const nome = String(fd.get("nome") ?? "").trim();
  if (!nome) return;
  await (await createServerClient()).from("categorias").insert({ nome });
  revalidatePath("/categorias");
}
export async function renomearCategoria(fd: FormData) {
  const nome = String(fd.get("nome") ?? "").trim();
  if (!nome) return;
  await (await createServerClient()).from("categorias").update({ nome }).eq("id", String(fd.get("id")));
  revalidatePath("/categorias");
}
export async function excluirCategoria(fd: FormData) {
  await (await createServerClient()).from("categorias").delete().eq("id", String(fd.get("id")));
  revalidatePath("/categorias");
}
