export type SubAba = { href: string; rotulo: string; ativo: (p: string, q: URLSearchParams) => boolean };
export type Area = { href: string; rotulo: string; icone: "inicio" | "compras" | "manutencao" | "tarefas"; casa: (p: string) => boolean; subs: SubAba[] };

const sob = (p: string, base: string) => p === base || p.startsWith(base + "/");

export const AREAS: Area[] = [
  { href: "/", rotulo: "Início", icone: "inicio", casa: (p) => p === "/", subs: [] },
  {
    href: "/compras", rotulo: "Compras", icone: "compras", casa: (p) => sob(p, "/compras") || sob(p, "/categorias"),
    subs: [
      { href: "/compras", rotulo: "Solicitações", ativo: (p) => sob(p, "/compras") && p !== "/compras/nova" },
      { href: "/compras/nova", rotulo: "Nova solicitação", ativo: (p) => p === "/compras/nova" },
      { href: "/categorias", rotulo: "Categorias", ativo: (p) => sob(p, "/categorias") },
    ],
  },
  {
    href: "/manutencao", rotulo: "Manutenção", icone: "manutencao", casa: (p) => sob(p, "/manutencao") || sob(p, "/equipamentos") || sob(p, "/fornecedores"),
    subs: [
      { href: "/manutencao", rotulo: "Ocorrências", ativo: (p) => sob(p, "/manutencao") && p !== "/manutencao/nova" },
      { href: "/manutencao/nova", rotulo: "Nova ocorrência", ativo: (p) => p === "/manutencao/nova" },
      { href: "/equipamentos", rotulo: "Equipamentos", ativo: (p) => sob(p, "/equipamentos") },
      { href: "/fornecedores", rotulo: "Fornecedores", ativo: (p) => sob(p, "/fornecedores") },
    ],
  },
  {
    href: "/tarefas", rotulo: "Tarefas", icone: "tarefas", casa: (p) => sob(p, "/tarefas"),
    subs: [
      ["abertas", "Abertas"], ["a_fazer", "A fazer"], ["em_andamento", "Em andamento"], ["concluida", "Concluídas"], ["todas", "Todas"],
    ].map(([v, r]) => ({ href: `/tarefas?status=${v}`, rotulo: r, ativo: (p: string, q: URLSearchParams) => p === "/tarefas" && (q.get("status") ?? "abertas") === v })),
  },
];
