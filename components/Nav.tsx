"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", rotulo: "Início" },
  { href: "/compras", rotulo: "Compras" },
  { href: "/compras/nova", rotulo: "Nova solicitação" },
  { href: "/tarefas", rotulo: "Tarefas" },
  { href: "/manutencao", rotulo: "Manutenção" },
  { href: "/equipamentos", rotulo: "Equipamentos" },
  { href: "/fornecedores", rotulo: "Fornecedores" },
  { href: "/categorias", rotulo: "Categorias" },
];

export default function Nav() {
  const path = usePathname();
  const ativo = (href: string) => (href === "/" ? path === "/" : href === "/compras" ? path === "/compras" || (path.startsWith("/compras/") && path !== "/compras/nova") : path === href || path.startsWith(href + "/"));
  return (
    <nav aria-label="Principal">
      {LINKS.map((l) => <Link key={l.href} href={l.href} aria-current={ativo(l.href) ? "page" : undefined}>{l.rotulo}</Link>)}
      <a href="/api/export">Exportar dados</a>
      <form action="/logout" method="post" className="sair"><button className="sec">Sair</button></form>
    </nav>
  );
}
