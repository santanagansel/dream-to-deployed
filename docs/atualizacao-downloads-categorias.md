# Atualização da VPS: downloads e categorias

Os arquivos APK ficam no armazenamento da VPS, não no GitHub. O usuário Master publica as versões em **Acessos/Assinaturas → Downloads**; os usuários baixam em **Ajuda & Manual → Downloads**.

## Aplicar na VPS

Execute na pasta do sistema novo; não altera o sistema antigo:

```bash
cd /var/www/hortanet
git pull
docker exec -i supabase-db psql -v ON_ERROR_STOP=1 -U postgres -d postgres < drizzle/migrations/0017_app_downloads.sql
docker exec -i supabase-db psql -v ON_ERROR_STOP=1 -U postgres -d postgres < drizzle/migrations/0018_product_categories.sql
node --env-file=.env scripts/setup-downloads-vps.mjs
docker exec -i supabase-db psql -v ON_ERROR_STOP=1 -U postgres -d postgres -c "NOTIFY pgrst, 'reload schema';"
NITRO_PRESET=node-server npm run build
pm2 restart hortanet --update-env
```

As alterações de banco são aplicadas **uma única vez**. Se uma delas já tiver sido aplicada, pule somente o comando correspondente. Não repita toda a sequência após uma falha: retome do comando que falhou.

O configurador usa a chave privada já presente no `.env` da VPS, sem exibi-la. Não envie essa chave no chat e não coloque o `.env` no GitHub. Um APK pode ter até 50 MB; se o envio retornar HTTP 413, confira também o limite de upload do Nginx e do serviço de armazenamento antes de tentar novamente. Para 50 MB, o Nginx precisa permitir o corpo completo da requisição (por exemplo, `client_max_body_size 55m;` no servidor HTTPS usado pelo app).

## Conferir

- Master: enviar um APK, informar nome/versão e salvar. A edição altera os dados da versão; para substituir o arquivo, envie uma nova versão e oculte a anterior.
- Usuário: abrir Downloads e baixar o aplicativo. A instalação é manual e somente no Android.
- Cadastros: **Grupos** classificam escolas; **Categorias** classificam produtos. As classificações antigas dos produtos foram copiadas para categorias para não perder dados. Revise os nomes conforme a organização desejada, sem excluir grupos usados pelas escolas.
- Nova Entrega: o grupo filtra somente escolas; a categoria filtra produtos, respeitando o contrato da escola.
- Backup: além do banco, inclua os volumes de armazenamento usados pelo serviço Storage para preservar os APKs.