import { createServerClient } from "@/lib/supabase/server";
import { hoje } from "@/lib/format";

const dias = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
const mesDe = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }).slice(0, 7);
const soma = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const media = (xs: number[]) => (xs.length ? soma(xs) / xs.length : null);
const NOMES_MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const rotuloMes = (k: string) => `${NOMES_MES[Number(k.slice(5)) - 1]}/${k.slice(2, 4)}`;

export type Ponto = { rotulo: string; valor: number; dica: string; href?: string };
export type Dash = Awaited<ReturnType<typeof carregarDashboard>>;

export async function carregarDashboard(meses: number) {
  const sb = await createServerClient();
  const h = hoje();
  const [ano, mes] = h.split("-").map(Number);
  const chaves: string[] = [];
  for (let i = meses - 1; i >= 0; i--) { const d = new Date(Date.UTC(ano, mes - 1 - i, 1)); chaves.push(d.toISOString().slice(0, 7)); }
  const inicio = `${chaves[0]}-01`;

  const [{ data: mans }, { data: vm }, { data: eqs }, { data: sols }, { data: vs }, { data: cats }, { data: tars }, { data: vt }] = await Promise.all([
    sb.from("manutencoes").select("id, titulo, tipo, equipamento_id, parada_inicio, parada_fim, custo_mao_obra, custo_servico_externo, criada_em"),
    sb.from("v_manutencoes").select("id, tempo_parado_horas, em_andamento, custo_pecas, custo_total"),
    sb.from("equipamentos").select("id, nome"),
    sb.from("solicitacoes").select("id, origem, referencia, data_solicitacao, categoria_id"),
    sb.from("v_solicitacoes").select("id, status, ultimo_followup, lead_time_total_dias, ultimo_recebimento"),
    sb.from("categorias").select("id, nome"),
    sb.from("tarefas").select("id, titulo, prazo, status"),
    sb.from("v_tarefas").select("id, atrasada, subacao_atrasada, n_subacoes, n_concluidas"),
  ]);
  const eqNome = new Map((eqs ?? []).map((e) => [e.id, e.nome as string]));
  const catNome = new Map((cats ?? []).map((c) => [c.id, c.nome as string]));
  const vmap = new Map((vm ?? []).map((x) => [x.id, x]));

  // ---- manutenção ----
  const ocorr = (mans ?? []).map((m) => {
    const v = vmap.get(m.id);
    const quando = (m.parada_inicio ?? m.criada_em) as string;
    return { ...m, quando, mes: mesDe(quando), horas: v?.tempo_parado_horas != null ? Number(v.tempo_parado_horas) : null, custo: Number(v?.custo_total ?? 0), pecas: Number(v?.custo_pecas ?? 0), mao: Number(m.custo_mao_obra ?? 0), serv: Number(m.custo_servico_externo ?? 0), equip: eqNome.get(m.equipamento_id) ?? "—", ativa: !!v?.em_andamento };
  });
  const naJanela = ocorr.filter((o) => o.mes >= chaves[0] && o.mes <= chaves[chaves.length - 1]);
  const ativas = ocorr.filter((o) => o.ativa);
  const encerradas = naJanela.filter((o) => o.parada_inicio && o.parada_fim && o.horas != null);
  const porMes = (f: (o: (typeof ocorr)[number]) => number): Ponto[] => chaves.map((k) => {
    const xs = naJanela.filter((o) => o.mes === k);
    return { rotulo: rotuloMes(k), valor: Math.round(soma(xs.map(f)) * 100) / 100, dica: `${rotuloMes(k)}: ${xs.length} ocorrência(s)` };
  });
  const horasMes = porMes((o) => o.horas ?? 0);
  const custoMes = porMes((o) => o.custo);
  const mapEquip = new Map<string, { h: number; n: number }>();
  naJanela.forEach((o) => { if (o.horas) { const c = mapEquip.get(o.equip) ?? { h: 0, n: 0 }; c.h += o.horas; c.n++; mapEquip.set(o.equip, c); } });
  const topEquip: Ponto[] = [...mapEquip.entries()].sort((a, b) => b[1].h - a[1].h).slice(0, 6).map(([n, c]) => ({ rotulo: n, valor: Math.round(c.h * 10) / 10, dica: `${n}: ${c.n} parada(s)` }));
  const TIPOS: Record<string, string> = { corretiva: "Corretiva", preventiva: "Preventiva", preditiva: "Preditiva", melhoria: "Melhoria" };
  const porTipo: Ponto[] = Object.entries(TIPOS).map(([t, r]) => ({ rotulo: r, valor: naJanela.filter((o) => o.tipo === t).length, dica: r })).filter((p) => p.valor > 0);

  // ---- compras ----
  const st = new Map((vs ?? []).map((x) => [x.id, x]));
  const compras = (sols ?? []).map((s) => ({ ...s, v: st.get(s.id) }));
  const pendentes = compras.filter((c) => ["aberta", "parcial"].includes(c.v?.status ?? "aberta")).map((c) => ({
    id: c.id as string, referencia: c.referencia as string, origem: c.origem as string, status: (c.v?.status ?? "aberta") as string,
    abertaHa: dias(h, c.data_solicitacao), semFollowup: dias(h, (c.v?.ultimo_followup ?? c.data_solicitacao) as string), temFollowup: !!c.v?.ultimo_followup,
  })).sort((a, b) => b.semFollowup - a.semFollowup);
  const ROT_ST: Record<string, string> = { aberta: "● Aberta", parcial: "◐ Parcial", recebida: "✓ Recebida", encerrada: "■ Encerrada" };
  const porStatus: Ponto[] = Object.entries(ROT_ST).map(([s, r]) => ({ rotulo: r, valor: compras.filter((c) => (c.v?.status ?? "aberta") === s).length, dica: r, href: `/compras?status=${s}` }));
  const recJanela = compras.filter((c) => c.v?.lead_time_total_dias != null && c.v?.ultimo_recebimento && (c.v.ultimo_recebimento as string).slice(0, 7) >= chaves[0]);
  const leadMedio = media(recJanela.map((c) => Number(c.v!.lead_time_total_dias)));
  const mapCat = new Map<string, number[]>();
  recJanela.forEach((c) => { const n = c.categoria_id ? catNome.get(c.categoria_id) ?? "Sem categoria" : "Sem categoria"; mapCat.set(n, [...(mapCat.get(n) ?? []), Number(c.v!.lead_time_total_dias)]); });
  const leadCat: Ponto[] = [...mapCat.entries()].map(([n, xs]) => ({ rotulo: n, valor: Math.round(media(xs)! * 10) / 10, dica: `${n}: ${xs.length} compra(s) recebida(s)` })).sort((a, b) => b.valor - a.valor).slice(0, 6);

  // ---- tarefas ----
  const pt = new Map((vt ?? []).map((x) => [x.id, x]));
  const abertas = (tars ?? []).filter((t) => t.status !== "concluida").map((t) => {
    const p = pt.get(t.id);
    return { id: t.id as string, titulo: t.titulo as string, prazo: t.prazo as string | null, status: t.status as string, atrasada: !!(p?.atrasada || p?.subacao_atrasada), n: (p?.n_subacoes ?? 0) as number, ok: (p?.n_concluidas ?? 0) as number };
  }).sort((a, b) => Number(b.atrasada) - Number(a.atrasada) || (a.prazo ?? "9999").localeCompare(b.prazo ?? "9999"));

  return {
    chaves,
    kpis: {
      paradasAtivas: ativas.length, horasAtivas: soma(ativas.map((o) => o.horas ?? 0)),
      horasJanela: soma(naJanela.map((o) => o.horas ?? 0)), nOcorrencias: naJanela.length,
      mttr: media(encerradas.map((o) => o.horas!)), nEncerradas: encerradas.length,
      custo: soma(naJanela.map((o) => o.custo)), custoPecas: soma(naJanela.map((o) => o.pecas)), custoMao: soma(naJanela.map((o) => o.mao)), custoServ: soma(naJanela.map((o) => o.serv)),
      comprasPendentes: pendentes.length, semFollowup: pendentes.filter((p) => p.semFollowup > 7).length,
      leadMedio, nLead: recJanela.length,
      tarefasAbertas: abertas.length, tarefasAtrasadas: abertas.filter((t) => t.atrasada).length,
    },
    horasMes, custoMes, topEquip, porTipo, porStatus, leadCat,
    paradas: ativas.map((o) => ({ id: o.id as string, titulo: o.titulo as string, equip: o.equip, horas: o.horas ?? 0 })).sort((a, b) => b.horas - a.horas),
    pendentes: pendentes.slice(0, 6), tarefas: abertas.slice(0, 6),
  };
}
