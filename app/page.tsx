import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { STATUS_MANUT, STATUS_TAG, STATUS_TAREFA, fmtData, fmtHoras } from "@/lib/format";

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const supabase = await createServerClient();
  const termo = q.trim();
  const { data: achados } = termo ? await supabase.rpc("buscar_demandas", { q: termo }) : { data: [] as { tipo: string; id: string; titulo: string; status: string; resumo: string }[] };
  const [{ data: paradas }, { data: vm }] = await Promise.all([
    supabase.from("manutencoes").select("id, titulo, equipamentos(nome)").is("parada_fim", null).not("parada_inicio", "is", null),
    supabase.from("v_manutencoes").select("id, tempo_parado_horas"),
  ]);
  const horas = new Map((vm ?? []).map((x) => [x.id, x.tempo_parado_horas]));
  const [{ data: pend }, { data: vs }] = await Promise.all([
    supabase.from("solicitacoes").select("id, origem, referencia, data_solicitacao").is("encerrada_em", null).order("data_solicitacao"),
    supabase.from("v_solicitacoes").select("id, status, ultimo_followup"),
  ]);
  const st = new Map((vs ?? []).map((x) => [x.id, x]));
  const [{ data: tars }, { data: vt }] = await Promise.all([
    supabase.from("tarefas").select("id, titulo, prazo, status").neq("status", "concluida").order("prazo", { ascending: true, nullsFirst: false }).limit(8),
    supabase.from("v_tarefas").select("id, atrasada, subacao_atrasada, n_subacoes, n_concluidas"),
  ]);
  const pt = new Map((vt ?? []).map((x) => [x.id, x]));
  const abertas = (pend ?? []).filter((p) => ["aberta", "parcial"].includes(st.get(p.id)?.status ?? "aberta"));
  return (
    <>
      <form method="get"><input className="busca" name="q" defaultValue={q} placeholder="Buscar demanda (nº da requisição, item, descrição...)" aria-label="Buscar demanda" autoFocus /></form>
      {termo && (
        <section>
          <h2>Resultados</h2>
          {(achados ?? []).length === 0 && <p>Nada encontrado para “{termo}”.</p>}
          {((achados ?? []) as { tipo: string; id: string; titulo: string; status: string | null; resumo: string }[]).map((a) => {
            const href = a.tipo === "manutencao" ? `/manutencao/${a.id}` : a.tipo === "fornecedor" ? `/fornecedores/${a.id}` : a.tipo === "tarefa" ? `/tarefas/${a.id}` : `/compras/${a.id}`;
            const rotulo = a.tipo === "manutencao" ? "Manutenção" : a.tipo === "fornecedor" ? "Fornecedor" : a.tipo === "tarefa" ? "Tarefa" : "Compra";
            const tag = a.status ? (a.tipo === "manutencao" ? STATUS_MANUT[a.status] : a.tipo === "tarefa" ? STATUS_TAREFA[a.status] : STATUS_TAG[a.status]) : null;
            return (
              <div className="card" key={a.tipo + a.id}>
                <span className="apoio">{rotulo}</span> · <Link href={href}><strong>{a.titulo}</strong></Link> {tag && <span className="tag">{tag}</span>}
                <div>{a.resumo}</div>
                <Link href={href}>Ver contexto completo</Link>
              </div>
            );
          })}
        </section>
      )}
      <div className="paineis">
      <section className="painel">
      <h2>Paradas em andamento</h2>
      {(paradas ?? []).length === 0 && <p className="apoio">Nenhum equipamento parado registrado.</p>}
      {((paradas ?? []) as unknown as { id: string; titulo: string; equipamentos: { nome: string } | null }[]).map((p) => (
        <div className="card" key={p.id}><Link href={`/manutencao/${p.id}`}>{p.equipamentos?.nome} · {p.titulo}</Link> — parado há {fmtHoras(horas.get(p.id))}</div>
      ))}
      </section>
      <section className="painel">
      <h2>Tarefas e prazos</h2>
      {(tars ?? []).length === 0 && <p className="apoio">Nenhuma tarefa aberta.</p>}
      {(tars ?? []).map((t) => {
        const v = pt.get(t.id);
        return <div className="card" key={t.id}><Link href={`/tarefas/${t.id}`}>{t.titulo}</Link> — prazo {fmtData(t.prazo)} · {STATUS_TAREFA[t.status]}{v && v.n_subacoes > 0 ? ` · ${v.n_concluidas}/${v.n_subacoes} subações` : ""}{(v?.atrasada || v?.subacao_atrasada) && <> · <span className="tag">⚠ Atrasada</span></>}</div>;
      })}
      </section>
      <section className="painel">
      <h2>Pendências de compras</h2>
      {abertas.length === 0 && <p>Nenhuma solicitação pendente.</p>}
      {abertas.map((p) => {
        const v = st.get(p.id);
        return <div className="card" key={p.id}><Link href={`/compras/${p.id}`}>{p.origem === "erp" ? "ERP" : "E-mail"} · {p.referencia}</Link> — desde {fmtData(p.data_solicitacao)} · {STATUS_TAG[v?.status ?? "aberta"]} · último follow-up {fmtData(v?.ultimo_followup)}</div>;
      })}
      </section>
      </div>
    </>
  );
}
