# Casa Targaryen — MU Dark Epoch

Site da guilda com **sincronização online**, área pública para os membros e área restrita de **Administrador/R5**.

## O que foi preparado

- Todos os visitantes veem os mesmos membros, Arcanjo, Kundun, recados e galeria.
- Quando o R5 altera uma informação, os demais usuários recebem a atualização automaticamente pelo Realtime do Supabase.
- Só o usuário com perfil `admin` pode alterar os dados.
- Login do R5: usuário `ohlavrac`.
- A senha **não fica gravada no código do site**. Você define a senha no usuário do Supabase.
- Rotação inicial: Ohlavrack → NathelSyorori → Antônio → Blissboyer → Boleta.
- Depois que todos recebem a Arma do Arcanjo, começa um novo ciclo.
- Novos membros cadastrados pelo R5 entram no final da rotação.
- Kundun e Cerco do Castelo aparecem no calendário.
- Galeria para fotos, prints e bonecos; somente o R5 pode enviar/excluir.

## Como colocar para funcionar

### 1. Criar o banco online

Crie uma conta/projeto no Supabase e abra **SQL Editor**.

Copie todo o conteúdo de `supabase.sql`, cole no SQL Editor e execute.

### 2. Criar o usuário do R5

No Supabase, abra **Authentication → Users → Add user** e crie:

- E-mail: `ohlavrac@casatargaryen.local`
- Senha: use a senha do R5 escolhida por você.

Se aparecer opção de confirmação de e-mail, deixe a confirmação desativada para esse usuário.

Depois copie o **User UID** desse usuário.

No SQL Editor execute, trocando `COLE_O_UUID_AQUI` pelo UID real:

```sql
insert into public.profiles(id, username, role)
values ('COLE_O_UUID_AQUI', 'ohlavrac', 'admin');
```

### 3. Colocar as chaves do Supabase no site

No painel do Supabase, abra as configurações da API e copie:

- Project URL
- chave `anon` / `publishable`

Abra `config.js` e substitua:

```js
window.SUPABASE_CONFIG = {
  url: 'COLE_AQUI_A_SUPABASE_URL',
  anonKey: 'COLE_AQUI_A_CHAVE_ANON_PUBLIC'
};
```

**Nunca coloque a chave `service_role` no site.**

### 4. Subir para GitHub Pages

1. Crie um repositório no GitHub, por exemplo `casa-targaryen`.
2. Envie todos os arquivos desta pasta mantendo `assets/logo-casa-targaryen.png`.
3. No GitHub, abra **Settings → Pages**.
4. Em **Build and deployment**, selecione `Deploy from a branch`.
5. Escolha a branch principal e a pasta `/ (root)`.
6. Salve e aguarde o GitHub publicar o site.

### 5. Segurança

O site usa Row Level Security (RLS). Visitantes podem **ler**, mas apenas o perfil `admin` pode **alterar**.

Não compartilhe a senha do R5. O login é apenas para a conta administrativa.

## Observação importante

GitHub Pages sozinho não guarda alterações compartilhadas. É o Supabase que funciona como banco online. Por isso o arquivo `supabase.sql` e o `config.js` são necessários para que todos vejam as atualizações.
