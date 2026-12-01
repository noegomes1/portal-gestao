import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { STATUS_MANUT, STATUS_TAG, STATUS_TAREFA, fmtData, fmtHoras, fmtMoeda } from "@/lib/format";
import { carregarDashboard } from "@/lib/dashboard";
import { BarrasHorizontais, BarrasVerticais } from "@/components/dash/Graficos";

type Achado = { tipo: string; id: string; titulo: string; status: string | null; resumo: string };
const PERIODOS = [3, 6, 12];
const num = (n: number | null, un = "", casas = 1) => (n == null ? "—" : `${n.toLocaleString("pt-BR", { maximumFractionDigits: casas })}${un}`);

function Kpi({ href, rotulo, valor, apoio, alerta }: { href: string; rotulo: string; valor: string; apoio: string; alerta?: boolean }) {
  return (
    <Link href={href} className="kpi">
      <span className="kpi-rotulo">{rotulo}</span>
      <span className="kpi-valor">{valor}</span>
      <span className="kpi-apoio">{alerta && <span className="tag">⚠ Atenção</span>} {apoio}</span>
    </Link>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string; m?: string }> }) {
  const { q = "", m } = await searchParams;
  const termo = q.trim();
  const meses = PERIODOS.includes(Number(m)) ? Number(m) : 6;
  const supabase = await createServerClient();
  const { data: achados } = termo ? await supabase.rpc("buscar_demandas", { q: termo }) : { data: [] as Achado[] };
  const d = termo ? null : await carregarDashboard(meses);

  return (
    <>
      <form method="get"><input className="busca" name="q" defaultValue={q} placeholder="Buscar compra, manutenção, equipamento, fornecedor ou tarefa" aria-label="Buscar" autoFocus /></form>
      {termo && (
        <section>
          <h2>Resultados para “{termo}”</h2>
          <p><Link href="/">Voltar ao painel</Link></p>
          {(achados ?? []).length === 0 && <p>Nada encontrado. Tente outra palavra, o número da requisição ou a TAG.</p>}
          <div className="grade">
            {((achados ?? []) as Achado[]).map((a) => {
              const href = a.tipo === "manutencao" ? `/manutencao/${a.id}` : a.tipo === "fornecedor" ? `/fornecedores/${a.id}` : a.tipo === "tarefa" ? `/tarefas/${a.id}` : `/compras/${a.id}`;
              const rotulo = a.tipo === "manutencao" ? "Manutenção" : a.tipo === "fornecedor" ? "Fornecedor" : a.tipo === "tarefa" ? "Tarefa" : "Compra";
              const tag = a.status ? (a.tipo === "manutencao" ? STATUS_MANUT[a.status] : a.tipo === "tarefa" ? STATUS_TAREFA[a.status] : STATUS_TAG[a.status]) : null;
              return (
                <div className="card" key={a.tipo + a.id}>
                  <span className="apoio">{rotulo}</span> <Link href={href}><strong>{a.titulo}</strong></Link> {tag && <span className="tag">{tag}</span>}
                  <div>{a.resumo}</div>
                  <Link href={href}>Ver contexto completo</Link>
                </div>
              );
            })}
          </div>
        </section>
      )}
      {d && (
        <>
          <div className="filtros" role="group" aria-label="Período dos indicadores">
            <span className="apoio">Período dos indicadores:</span>
            {PERIODOS.map((p) => <Link key={p} href={`/?m=${p}`} className="tag" aria-current={meses === p ? "true" : undefined}>Últimos {p} meses</Link>)}
          </div>

          <section className="kpis" aria-label="Indicadores principais">
            <Kpi href="/manutencao" rotulo="Equipamentos parados agora" valor={String(d.kpis.paradasAtivas)} apoio={d.kpis.paradasAtivas ? `${fmtHoras(d.kpis.horasAtivas)} acumuladas` : "nenhuma parada em aberto"} alerta={d.kpis.paradasAtivas > 0} />
            <Kpi href="/manutencao" rotulo="Tempo parado no período" valor={num(d.kpis.horasJanela, " h")} apoio={`${d.kpis.nOcorrencias} ocorrência(s)`} />
            <Kpi href="/manutencao" rotulo="Tempo médio de reparo" valor={num(d.kpis.mttr, " h")} apoio={d.kpis.nEncerradas ? `em ${d.kpis.nEncerradas} parada(s) encerrada(s)` : "sem paradas encerradas"} />
            <Kpi href="/manutencao" rotulo="Custo de manutenção" valor={fmtMoeda(d.kpis.custo)} apoio={`peças ${fmtMoeda(d.kpis.custoPecas)} · mão de obra ${fmtMoeda(d.kpis.custoMao)} · serviço ${fmtMoeda(d.kpis.custoServ)}`} />
            <Kpi href="/compras?status=aberta" rotulo="Compras pendentes" valor={String(d.kpis.comprasPendentes)} apoio={d.kpis.semFollowup ? `${d.kpis.semFollowup} sem follow-up há mais de 7 dias` : "follow-ups em dia"} alerta={d.kpis.semFollowup > 0} />
            <Kpi href="/compras" rotulo="Prazo médio de recebimento" valor={num(d.kpis.leadMedio, " dias")} apoio={d.kpis.nLead ? `${d.kpis.nLead} compra(s) recebida(s)` : "sem compras recebidas"} />
            <Kpi href="/tarefas" rotulo="Tarefas abertas" valor={String(d.kpis.tarefasAbertas)} apoio={d.kpis.tarefasAtrasadas ? `${d.kpis.tarefasAtrasadas} atrasada(s)` : "nenhuma atrasada"} alerta={d.kpis.tarefasAtrasadas > 0} />
          </section>

          <h2>Manutenção</h2>
          <section className="graficos">
            <div className="grafico"><h3>Tempo parado por mês (horas)</h3><BarrasVerticais dados={d.horasMes} un=" h" /></div>
            <div className="grafico"><h3>Custo por mês (R$)</h3><BarrasVerticais dados={d.custoMes} /></div>
            <div className="grafico"><h3>Equipamentos com mais tempo parado</h3><BarrasHorizontais dados={d.topEquip} un=" h" col="Equipamento" /></div>
            <div className="grafico"><h3>Ocorrências por tipo</h3><BarrasHorizontais dados={d.porTipo} col="Tipo" /></div>
          </section>

          <h2>Compras</h2>
          <section className="graficos">
            <div className="grafico"><h3>Solicitações por situação</h3><BarrasHorizontais dados={d.porStatus} col="Situação" /></div>
            <div className="grafico"><h3>Prazo médio de recebimento por categoria (dias)</h3><BarrasHorizontais dados={d.leadCat} un=" d" col="Categoria" /></div>
          </section>

          <h2>Para acompanhar</h2>
          <div className="paineis">
            <section className="painel">
              <h3>Paradas em andamento</h3>
              {d.paradas.length === 0 && <p className="apoio">Nenhum equipamento parado.</p>}
              {d.paradas.map((p) => <div className="card" key={p.id}><Link href={`/manutencao/${p.id}`}>{p.equip} · {p.titulo}</Link><br /><span className="apoio">parado há {fmtHoras(p.horas)}</span></div>)}
            </section>
            <section className="painel">
              <h3>Tarefas e prazos</h3>
              {d.tarefas.length === 0 && <p className="apoio">Nenhuma tarefa aberta.</p>}
              {d.tarefas.map((t) => (
                <div className="card" key={t.id}>
                  <Link href={`/tarefas/${t.id}`}>{t.titulo}</Link> {t.atrasada && <span className="tag">⚠ Atrasada</span>}<br />
                  <span className="apoio">prazo {fmtData(t.prazo)} · {STATUS_TAREFA[t.status]}{t.n > 0 ? ` · ${t.ok}/${t.n} subações` : ""}</span>
                </div>
              ))}
            </section>
            <section className="painel">
              <h3>Compras para cobrar</h3>
              {d.pendentes.length === 0 && <p className="apoio">Nenhuma solicitação pendente.</p>}
              {d.pendentes.map((p) => (
                <div className="card" key={p.id}>
                  <Link href={`/compras/${p.id}`}>{p.origem === "erp" ? "ERP" : "E-mail"} · {p.referencia}</Link> <span className="tag">{STATUS_TAG[p.status]}</span> {p.semFollowup > 7 && <span className="tag">⚠ Cobrar</span>}<br />
                  <span className="apoio">aberta há {p.abertaHa} dia(s) · {p.temFollowup ? `último follow-up há ${p.semFollowup} dia(s)` : "sem follow-up"}</span>
                </div>
              ))}
            </section>
          </div>
        </>
      )}
    </>
  );
}
