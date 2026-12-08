# VisitMoz
Guia turístico de Moçambique.

## Painel administrativo
A primeira versão do painel está em [`admin.html`](admin.html) e utiliza Supabase Auth para autenticação, com acesso autorizado exclusivamente para `guidomousinho654@gmail.com`.

### Preparar a base de dados
1. No Supabase, abra **SQL Editor** e execute o conteúdo de [`supabase-setup.sql`](supabase-setup.sql). A migração cria as tabelas `visitmoz_content` e `visitmoz_settings`, activa RLS e limita todas as operações ao administrador autorizado.
2. Em **Authentication → Providers**, confirme que Email está activo. A conta autorizada tem de existir no Supabase Auth e ter uma palavra-passe configurada. O painel não guarda palavras-passe.
3. Publique os ficheiros do repositório no GitHub Pages e aceda a `/admin.html`.

A chave `publishable` incluída no cliente é uma chave pública destinada ao browser. Nunca coloque uma chave `service_role` ou outra credencial secreta no HTML/JavaScript. A autorização real dos dados é aplicada pelas políticas RLS; a verificação de email no cliente é apenas uma camada adicional.

O painel permite gerir destinos/províncias, alojamentos, empresas/restaurantes/guias/experiências, anúncios com datas e estado, conteúdos/fotografias e idiomas. A versão inicial mantém imagens através de URLs; o upload para Supabase Storage e a sincronização dos conteúdos com as páginas públicas são passos separados.
