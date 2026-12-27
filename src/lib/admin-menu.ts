/** Submenus da Administração (só o master): a mesma lista monta o menu lateral e as abas da tela. */
export const ADMIN_TABS = [
  ["clientes", "Acessos & Clientes"],
  ["relatorios", "Assinaturas & Relatórios"],
  ["central", "Central do Produtor"],
  ["videos", "Vídeos"],
  ["downloads", "Downloads do App"],
  ["comunicados", "Comunicados"],
] as const;
export type AdminTab = (typeof ADMIN_TABS)[number][0];
export const isAdminTab = (v: unknown): v is AdminTab => ADMIN_TABS.some(([k]) => k === v);
