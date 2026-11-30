import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { STATUS_TAG, fmtData } from "@/lib/format";

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const supabase = await createServerClient();
  const termo = q.trim();
  const { data: achados } = termo ? await supabase.rpc("buscar_demandas", { q: termo }) : { data: [] as { tipo: string; id: string; titulo: string; status: string; resumo: string }[] };
  const [{ data: pend }, { data: vs }] = await Promise.all([
    supabase.from("solicitacoes").select("id, origem, referencia, data_solicitacao").is("encerrada_em", null).order("data_solicitacao"),
    supabase.from("v_solicitacoes").select("id, status, ultimo_followup"),
  ]);
  const st = new Map((vs ?? []).map((x) => [x.id, x]));
  const abertas = (pend ?? []).filter((p) => ["aberta", "parcial"].includes(st.get(p.id)?.status ?? "aberta"));
  return (
    <>
      <form method="get"><input className="busca" name="q" defaultValue={q} placeholder="Buscar demanda (nº da requisição, item, descrição...)" aria-label="Buscar demanda" autoFocus /></form>
      {termo && (
        <section>
          <h2>Resultados</h2>
          {(achados ?? []).length === 0 && <p>Nada encontrado para “{termo}”.</p>}
          {((achados ?? []) as { id: string; titulo: string; status: string; resumo: string }[]).map((a) => (
            <div className="card" key={a.id}>
              <Link href={`/compras/${a.id}`}><strong>{a.titulo}</strong></Link> <span className="tag">{STATUS_TAG[a.status]}</span>
              <div>{a.resumo}</div>
              <Link href={`/compras/${a.id}`}>Ver contexto completo</Link>
            </div>
          ))}
        </section>
      )}
      <h2>Pendências de compras</h2>
      {abertas.length === 0 && <p>Nenhuma solicitação pendente.</p>}
      {abertas.map((p) => {
        const v = st.get(p.id);
        return <div className="card" key={p.id}><Link href={`/compras/${p.id}`}>{p.origem === "erp" ? "ERP" : "E-mail"} · {p.referencia}</Link> — desde {fmtData(p.data_solicitacao)} · {STATUS_TAG[v?.status ?? "aberta"]} · último follow-up {fmtData(v?.ultimo_followup)}</div>;
      })}
    </>
  );
}
