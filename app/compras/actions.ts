"use server";
import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { msgErro } from "@/lib/format";

export type Estado = { erro?: string };

export async function criarSolicitacao(_: Estado, fd: FormData): Promise<Estado> {
  const desc = fd.getAll("item_descricao").map(String);
  const qtd = fd.getAll("item_quantidade").map(String);
  const un = fd.getAll("item_unidade").map(String);
  const val = fd.getAll("item_valor").map(String);
  const itens = desc
    .map((d, i) => ({ descricao: d.trim(), quantidade: qtd[i], unidade: un[i], valor_unitario: val[i] }))
    .filter((i) => i.descricao || i.quantidade);
  if (itens.length === 0) return { erro: "A solicitação precisa de ao menos um item." };
  if (itens.some((i) => !i.descricao || !(Number(i.quantidade) > 0))) return { erro: "Cada item precisa de descrição e quantidade maior que zero." };
  const referencia = String(fd.get("referencia") ?? "").trim();
  if (!referencia) return { erro: "Informe o número da requisição (ERP) ou o assunto (e-mail)." };
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("criar_solicitacao", {
    p: {
      origem: String(fd.get("origem")), referencia, descricao: String(fd.get("descricao") ?? ""),
      data_solicitacao: String(fd.get("data_solicitacao")), categoria_id: String(fd.get("categoria_id") ?? ""), manutencao_id: String(fd.get("manutencao_id") ?? ""),
      observacoes: String(fd.get("observacoes") ?? ""), itens,
    },
  });
  if (error) return { erro: msgErro(error) };
  redirect(`/compras/${data}`);
}
