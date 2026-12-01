const P = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
export const Icone = {
  inicio: () => <svg {...P}><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></svg>,
  compras: () => <svg {...P}><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M3 4h2.5l2.2 11h10.6l2-8H6.2" /></svg>,
  manutencao: () => <svg {...P}><path d="M14.7 6.3a4 4 0 0 0 5 5L10 21a2.1 2.1 0 0 1-3-3l9.7-9.7z" transform="rotate(0)" /><path d="M14.7 6.3l2.6-2.6a4 4 0 0 0-5 5" /></svg>,
  tarefas: () => <svg {...P}><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M8 12l3 3 5-6" /></svg>,
  exportar: () => <svg {...P}><path d="M12 4v11" /><path d="M7 11l5 5 5-5" /><path d="M5 20h14" /></svg>,
  sair: () => <svg {...P}><path d="M9 4H5v16h4" /><path d="M16 8l4 4-4 4" /><path d="M20 12H9" /></svg>,
  menu: () => <svg {...P}><path d="M4 7h16M4 12h16M4 17h16" /></svg>,
};
