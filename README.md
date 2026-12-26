# Vermillion — Pré-registro

Site público em [vermillion-pre-registro.vercel.app](https://vermillion-pre-registro.vercel.app). Projeto independente na equipe omatheusants-projects. A hospedagem usa arquivos estáticos em public/, uma função Node em api/pre-registro.js e o Vercel Blob privado na região de São Paulo. Cada usuário do Discord tem um registro. Nova inscrição com o mesmo usuário preserva os dados originais. A titularidade do perfil não é verificada pelo Discord.

## Consultar a lista de produção

No PowerShell com acesso ao projeto Vercel, execute na pasta do projeto. O comando usa as credenciais temporariamente. Mantenha o resultado privado.

~~~powershell
vercel.cmd env run --environment production --scope omatheusants-projects "--" node lista.js --producao
~~~

## Trocar o convite

O endereço da fila de espera fica na constante discord de register.js. A antiga variável DISCORD_INVITE não substitui esse valor. Atualize também a expectativa em server.test.js ao trocar o endereço. O navegador guarda apenas o identificador do fluxo e pede o convite ao servidor após a confirmação ou ao restaurar a sessão. Abas antigas que guardavam somente a URL precisam confirmar o cadastro novamente.

## Desenvolvimento

Com Node 24.2 ou mais recente, rode npm ci, npm test e npm start. Abra http://127.0.0.1:4173. Em desenvolvimento os dados ficam em data/pre-registro.sqlite, fora do Git e do deploy. Use npm run lista para consultar apenas os dados locais. Os testes automatizados usam um banco temporário.

## Publicar alterações

A Vercel acompanha a branch main de [omatheusant/vermillion-pre-register](https://github.com/omatheusant/vermillion-pre-register). Cada push ou merge na main dispara um deploy de produção em [vermillion-pre-registro.vercel.app](https://vermillion-pre-registro.vercel.app). O domínio passa a servir a nova versão quando o build termina com sucesso.

Após revisar e fazer commit das mudanças, execute:

~~~powershell
npm test
git push origin main
~~~

Acompanhe o build em [Deployments](https://vercel.com/omatheusants-projects/vermillion-pre-registro/deployments). Se o build falhar, consulte os logs antes de enviar a correção.

Outras branches geram prévias. O armazenamento de cadastros está ligado somente ao ambiente Production. Prévias precisam de um armazenamento de testes separado para aceitar cadastros. Nunca versione arquivos .env, a pasta .vercel ou os dados locais.

## O Pacto

A etapa `#pacto` exige uma assinatura antes de `#registro`. Ao revisar as regras, aumente `pactVersion` em register.js e `data-version` em public/index.html no mesmo commit. Uma versão diferente invalida assinaturas pendentes. O teste de integração verifica a versão.

O POST em /api/pre-registro aceita a ação sign com declaração explícita e versão. O servidor grava a data UTC e a versão e devolve um identificador aleatório para a aba. A ação check verifica esse identificador junto ao cookie de sessão HttpOnly. O envio do formulário repete a verificação e vincula o aceite ao primeiro usuário do Discord informado. A assinatura pendente vale por até 24 horas. O consentimento para armazenamento de dados continua independente.

O SQLite adiciona as colunas de aceite sem preencher dados de inscrições anteriores. No Blob privado, pactos/ contém as assinaturas e firmados/ vincula cada assinatura ao caminho de um cadastro em lista/. A expiração impede o uso de um aceite antigo e não apaga os objetos armazenados. Novos cadastros guardam pact_accepted, pact_accepted_at e pact_version. As tentativas repetidas preservam o primeiro cadastro.

A branch feature/o-pacto está excluída das prévias automáticas em vercel.json. Para testar localmente, execute npm start e abra http://127.0.0.1:4173/#pacto.

## Música

Bloodlines Main Theme toca em loop a partir do MP3 local. O volume começa em 22% e os botões de volume salvam a preferência no navegador. Quando o navegador bloqueia o áudio automático, a página tenta novamente na primeira interação.
