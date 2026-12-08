// Run only on the self-hosted VPS with Node 22 and its private environment file.
const base = process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"];
const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
if (!base || !key) {
  console.error("Faltam as configurações privadas de armazenamento da VPS.");
  process.exit(1);
}
const endpoint = new URL("/storage/v1/bucket", base);
const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
const config = {
  id: "downloads", name: "downloads", public: false,
  file_size_limit: 52428800,
  allowed_mime_types: ["application/vnd.android.package-archive"],
};
try {
  const existing = await fetch(`${endpoint}/downloads`, { headers });
  if (!existing.ok && existing.status !== 404 && existing.status !== 400) throw new Error(`Consulta: HTTP ${existing.status}`);
  const found = existing.ok;
  const response = await fetch(found ? `${endpoint}/downloads` : endpoint, {
    method: found ? "PUT" : "POST", headers, body: JSON.stringify(config),
  });
  if (!response.ok) throw new Error(`Configuração: HTTP ${response.status}`);
  console.log("Armazenamento privado dos APKs configurado (até 50 MB).");
} catch (err) {
  console.error(err instanceof Error ? err.message : "Não foi possível configurar o armazenamento.");
  process.exit(1);
}