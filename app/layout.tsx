import type { ReactNode } from "react";
import Image from "next/image";
import { createServerClient } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import "./globals.css";

export const metadata = { title: "EON · Portal de Gestão" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  return (
    <html lang="pt-BR">
      <body>
        {user && (
          <header className="topo">
            <div className="interno">
              <Image src="/eon-logo.png" alt="EON Digital Solutions" width={712} height={325} priority />
              <Nav />
            </div>
          </header>
        )}
        <main>{children}</main>
      </body>
    </html>
  );
}
