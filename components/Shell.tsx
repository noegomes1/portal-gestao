"use client";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { AREAS } from "@/lib/areas";
import { Icone } from "./icons";

function SubAbas() {
  const path = usePathname();
  const q = useSearchParams();
  const area = AREAS.find((a) => a.casa(path));
  if (!area || area.subs.length === 0) return null;
  return (
    <nav className="subabas" aria-label={`Seções de ${area.rotulo}`}>
      {area.subs.map((s) => <Link key={s.href} href={s.href} aria-current={s.ativo(path, q) ? "page" : undefined}>{s.rotulo}</Link>)}
    </nav>
  );
}

export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const area = AREAS.find((a) => a.casa(path));
  const [recolhido, setRecolhido] = useState(false);
  const [aberto, setAberto] = useState(false);

  useEffect(() => { try { setRecolhido(localStorage.getItem("menu-recolhido") === "1"); } catch {} }, []);
  useEffect(() => { setAberto(false); }, [path]);
  useEffect(() => {
    if (!aberto) return;
    const fecha = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", fecha);
    return () => window.removeEventListener("keydown", fecha);
  }, [aberto]);

  function alternar() {
    if (window.matchMedia("(max-width: 899px)").matches) { setAberto((v) => !v); return; }
    setRecolhido((v) => { try { localStorage.setItem("menu-recolhido", v ? "0" : "1"); } catch {} return !v; });
  }

  return (
    <div className="shell" data-recolhido={recolhido} data-aberto={aberto}>
      <aside className="lateral" id="menu-lateral" aria-label="Menu principal">
        <Link href="/" className="marca-lateral" aria-label="EON · início">
          <Image src="/eon-logo.png" alt="EON Digital Solutions" width={712} height={325} priority className="logo-cheia" />
          <span className="logo-mini" aria-hidden>E</span>
        </Link>
        <nav className="areas">
          {AREAS.map((a) => {
            const I = Icone[a.icone];
            return (
              <Link key={a.href} href={a.href} title={a.rotulo} aria-current={area?.href === a.href ? "page" : undefined}>
                <I /><span>{a.rotulo}</span>
              </Link>
            );
          })}
        </nav>
        <div className="rodape-lateral">
          <a href="/api/export" title="Exportar dados"><Icone.exportar /><span>Exportar dados</span></a>
          <form action="/logout" method="post"><button className="link-menu" title="Sair"><Icone.sair /><span>Sair</span></button></form>
        </div>
      </aside>
      <div className="fundo-gaveta" onClick={() => setAberto(false)} aria-hidden />
      <div className="coluna">
        <header className="topbar">
          <button className="sec alterna" onClick={alternar} aria-controls="menu-lateral" aria-expanded={aberto || !recolhido} aria-label="Mostrar ou ocultar o menu"><Icone.menu /></button>
          <span className="titulo-area">{area?.rotulo ?? "Portal"}</span>
          <Suspense fallback={null}><SubAbas /></Suspense>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
