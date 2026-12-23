# Vermillion — Pré-registro

Site público em [vermillion-pre-registro.vercel.app](https://vermillion-pre-registro.vercel.app). Projeto independente na equipe omatheusants-projects. A hospedagem usa arquivos estáticos em public/, uma função Node em api/pre-registro.js e o Vercel Blob privado na região de São Paulo. Cada usuário do Discord tem um registro. Nova inscrição com o mesmo usuário preserva os dados originais. A titularidade do perfil não é verificada pelo Discord.

## Consultar a lista de produção

No PowerShell com acesso ao projeto Vercel, execute na pasta do projeto. O comando usa as credenciais temporariamente. Mantenha o resultado privado.

~~~powershell
vercel.cmd env run --environment production --scope omatheusants-projects "--" node lista.js --producao
~~~

## Trocar o convite

Em Settings → Environment Variables na Vercel, defina DISCORD_INVITE para Production com o endereço HTTPS do convite de espera e publique novamente. O valor padrão é o convite provisório do portal dos jogadores. Teste em uma nova aba após o deploy. O convite aparece após o registro, sem entrar automaticamente no servidor.

## Desenvolvimento

Com Node 24.2 ou mais recente, rode npm ci, npm test e npm start. Abra http://127.0.0.1:4173. Em desenvolvimento os dados ficam em data/pre-registro.sqlite, fora do Git e do deploy. Use npm run lista para consultar apenas os dados locais. Os testes automatizados usam um banco temporário.

## Publicar alterações

~~~powershell
vercel deploy --prod --scope omatheusants-projects
~~~

O armazenamento de cadastros está ligado somente ao ambiente Production. Prévias precisam de um armazenamento de testes separado para aceitar cadastros.
