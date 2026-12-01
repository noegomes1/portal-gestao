export const fmtData = (s?: string | null) => (s ? s.split("-").reverse().join("/") : "—");
export const hoje = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
export const STATUS: Record<string, string> = { aberta: "Aberta", parcial: "Parcial", recebida: "Recebida", encerrada: "Encerrada" };
export const STATUS_TAG: Record<string, string> = { aberta: "● Aberta", parcial: "◐ Parcial", recebida: "✓ Recebida", encerrada: "■ Encerrada" };
export function msgErro(e: { message?: string } | null | undefined) {
  const m = e?.message ?? "Erro inesperado";
  if (m.includes("solicitacoes_erp_unica")) return "Já existe uma solicitação ERP com esse número.";
  return m;
}

export const STATUS_MANUT: Record<string, string> = { aberta: "● Aberta", em_andamento: "◐ Em andamento", concluida: "✓ Concluída" };
export const TIPO_MANUT: Record<string, string> = { corretiva: "Corretiva", preventiva: "Preventiva", preditiva: "Preditiva", melhoria: "Melhoria" };
export const EXECUCAO: Record<string, string> = { interna: "Interna", externa: "Externa", mista: "Mista" };
export const fmtMoeda = (n: number | string | null | undefined) => (n == null ? "—" : Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));
export const fmtHoras = (h: number | string | null | undefined) => (h == null ? "—" : `${Number(h).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} h`);
export const fmtDataHora = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }) : "—");
/** ISO -> valor de <input type="datetime-local"> no fuso de São Paulo */
export const paraInputDataHora = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("sv-SE", { timeZone: "America/Sao_Paulo" }).slice(0, 16).replace(" ", "T") : "");
/** valor de <input type="datetime-local"> (horário de Brasília) -> timestamptz; vazio -> null */
export const deInputDataHora = (v: FormDataEntryValue | null) => { const s = String(v ?? "").trim(); return s ? `${s}:00-03:00` : null; };
/** número opcional: vazio -> null; inválido -> NaN */
export const numOpc = (v: FormDataEntryValue | null) => { const s = String(v ?? "").trim().replace(",", "."); return s === "" ? null : Number(s); };
export const txtOpc = (v: FormDataEntryValue | null) => { const s = String(v ?? "").trim(); return s === "" ? null : s; };
export function msgErroBanco(e: { message?: string } | null | undefined) {
  const m = e?.message ?? "Erro inesperado";
  if (m.includes("equipamentos_tag_unica")) return "Já existe um equipamento com essa TAG.";
  if (m.includes("equipamentos_nome_key")) return "Já existe um equipamento com esse nome.";
  if (m.includes("fornecedores_nome_key")) return "Já existe um fornecedor com esse nome.";
  if (m.includes("manutencoes_equipamento_id_fkey")) return "Este equipamento tem manutenções registradas e não pode ser excluído.";
  if (m.includes("violates check constraint")) return "Algum valor informado é inválido (números não podem ser negativos).";
  if (m.includes("fornecedor_equipamentos_pkey")) return "Este equipamento já está vinculado ao fornecedor.";
  return msgErro(e);
}

export const STATUS_TAREFA: Record<string, string> = { a_fazer: "○ A fazer", em_andamento: "◐ Em andamento", concluida: "✓ Concluída" };
export const PRIORIDADE: Record<string, string> = { baixa: "Baixa", media: "Média", alta: "Alta" };
