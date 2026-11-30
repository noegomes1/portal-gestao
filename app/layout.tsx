import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata = { title: "Portal de Gestão" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <nav>
          <Link href="/">Início</Link>
          <Link href="/compras">Compras</Link>
          <Link href="/compras/nova">Nova solicitação</Link>
          <Link href="/categorias">Categorias</Link>
          <a href="/api/export">Exportar dados</a>
          <form action="/logout" method="post" style={{ marginLeft: "auto" }}><button>Sair</button></form>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
