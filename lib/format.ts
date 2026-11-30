export const fmtData = (s?: string | null) => (s ? s.split("-").reverse().join("/") : "—");
export const hoje = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
export const STATUS: Record<string, string> = { aberta: "Aberta", parcial: "Parcial", recebida: "Recebida", encerrada: "Encerrada" };
export const STATUS_TAG: Record<string, string> = { aberta: "● Aberta", parcial: "◐ Parcial", recebida: "✓ Recebida", encerrada: "■ Encerrada" };
export function msgErro(e: { message?: string } | null | undefined) {
  const m = e?.message ?? "Erro inesperado";
  if (m.includes("solicitacoes_erp_unica")) return "Já existe uma solicitação ERP com esse número.";
  return m;
}
