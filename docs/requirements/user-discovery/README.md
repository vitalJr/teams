# Encontrar pessoas: busca por nome e sugestões (DSC)

> Responsável: `business-analyst-senior`. Criado em 2026-12-31. Prefixo de IDs: `DSC`.
> Status: **requisitos escritos; Q-DSC-1 a Q-DSC-14 respondidas em 2026-12-31 ("todas recomendadas", todas = A); Q-DSC-15 = A (S-DSC-2 a 4 confirmadas); sem perguntas em aberto; fase 7, depois da fase 6 (Q-DSC-14 = A)**. Nenhum passo iniciado.
> Pedido do usuário (2026-12-31): "Quero que quando for adicionar algum contato eu possa pesquisar e va aparecendo os contatos que existem na aplicação no geral, mas que tambem tenha disponivel uma lista de usuarios que eu possa adicionar como sugestões. è possivel ?"
> As referências "(Q-DSC-n)" indicam a decisão de origem (§14).

## 1. Visão geral

**Hoje.** "Adicionar contato" pede o **e-mail exato** da pessoa (FR-REQ-001). O app procura o e-mail em `userEmails` (qualquer usuário logado lê; BR-REQ-008 aceita que isso revela se um e-mail tem conta). Nome e foto (`publicProfiles`) só são lidos por contatos e por quem tem pedido pendente (BR-PRF-005, FR-PRF-004). "Buscar pessoas por nome" e "sugestões de contatos" estão **fora do escopo** em [contact-requests §4](../contact-requests/README.md).
**Objetivo.** Na tela "Adicionar contato", o usuário (1) digita parte de um nome e vê, a cada letra, as pessoas do app que aceitaram ser encontradas, e (2) vê uma lista de sugestões, e envia o pedido com um toque.
**Sucesso.** (1) Um nome com 3 letras ou mais mostra resultados em até 1 s com internet. (2) Ninguém aparece na busca ou nas sugestões sem ter ligado "Aparecer na busca e nas sugestões" (Q-DSC-1 = A). (3) O e-mail de ninguém aparece na busca nem nas sugestões. (4) Enviar o pedido de um resultado leva 1 toque.

**É possível?** Sim, com limites. Não há servidor (Spark: sem Cloud Functions) e o Realtime Database não busca por trechos no meio de um texto. Por isso:
- a busca encontra **o começo de uma palavra do nome** ("ana" acha "Ana Souza"; "sou" também acha, porque cada palavra é indexada, Q-DSC-4 = A). Ela não encontra trechos do meio ("ouza") nem erros de digitação;
- é preciso um **índice público novo** (nome normalizado e uid; DADOS), lido por qualquer usuário logado. Isso permite que um usuário mal-intencionado copie a lista de quem aparece na busca. Sem servidor não há limite de leituras por pessoa, só de resultados por consulta (Q-DSC-7);
- sugestões só podem usar dados que o app já lê. "Amigos de amigos" exigiria tornar públicas as listas de contatos e ficou fora (Q-DSC-9 = A).

## 2. Glossário

| Termo | Significado |
|---|---|
| Diretório | Índice público com as pessoas que podem ser encontradas: nome normalizado de cada palavra, nome exibido e uid; sem foto e sem e-mail (Q-DSC-3 = A). |
| Encontrável | Usuário que ligou "Aparecer na busca e nas sugestões" e por isso está no diretório (Q-DSC-1 = A). |
| Busca por nome | Busca no diretório pelo começo de qualquer palavra do nome (Q-DSC-4 = A). |
| Sugestão | Pessoa que não é minha contato, mostrada na tela "Adicionar contato" sem eu buscar: membro encontrável de um grupo meu (Q-DSC-9 = A). |
| Dispensar sugestão | Ação que tira uma pessoa das minhas sugestões para sempre (Q-DSC-11 = A). |

## 3. Usuários e permissões

- Qualquer usuário logado busca, vê sugestões e envia pedido. O pedido segue as regras de hoje: BR-REQ-001 a 004, bloqueio (FR-REQ-001) e BR-REQ-006.
- Só o próprio usuário liga ou desliga a opção de aparecer (Q-DSC-1 = A) e grava ou apaga a própria entrada no diretório.
- Ninguém vê o e-mail de outra pessoa pela busca ou pelas sugestões; a foto também não aparece (Q-DSC-3 = A). Como hoje, o e-mail aparece depois de um pedido: o destinatário vê o e-mail de quem pediu (FR-REQ-002), e os dois se veem como contatos depois do aceite.

## 4. Escopo

**Incluído:**
- na tela "Adicionar contato" (aba Contatos, como hoje), um campo que aceita nome ou e-mail;
- busca por nome no diretório;
- e-mail exato, como hoje;
- lista de sugestões;
- "Enviar pedido" no resultado;
- opção de privacidade em Conta → Privacidade;
- entrada no diretório atualizada na troca de nome e apagada na exclusão de conta;
- a opção e as sugestões dispensadas entram em "Baixar meus dados" (Q-DSC-12 = A);
- limite de 50 pedidos pendentes enviados (Q-DSC-13 = A).

**Fora do escopo:**
- busca por trecho do meio ou com erro de digitação;
- busca por telefone;
- convite para quem não tem conta;
- sugestões calculadas no servidor;
- "amigos de amigos", pessoas novas ou aleatórias como sugestão (Q-DSC-9 = A);
- foto na busca e nas sugestões (Q-DSC-3 = A).

## 5. Fluxos

**Buscar:** Contatos → "Adicionar contato" → digito "ana" → a cada letra (a partir de 3, Q-DSC-5 = A) a lista mostra até 20 pessoas (Q-DSC-7 = A), cada uma com nome, avatar de iniciais (Q-DSC-3 = A) e situação ("Enviar pedido", "Pedido enviado", "Responder pedido", "Contato") (Q-DSC-8) → toco em "Enviar pedido" → mensagem da BR-REQ-006 → a linha passa a "Pedido enviado".
**E-mail:** se o texto tem "@", vale o fluxo de hoje (FR-REQ-001), com as mesmas mensagens, inclusive para quem não está no diretório (Q-DSC-6 = A).
**Sugestões:** com o campo vazio, a tela mostra "Sugestões" (até 10 membros encontráveis dos meus grupos, Q-DSC-9 e 10 = A) → "Enviar pedido" ou "Dispensar" (Q-DSC-11 = A).
**Privacidade:** Conta → Privacidade → "Aparecer na busca e nas sugestões" (desligada por padrão, Q-DSC-1 = A) → ligar grava a minha entrada no diretório; desligar a apaga.
**Alternativos:** nenhum resultado → "Ninguém encontrado com esse nome."; sem conexão → "Sem conexão com a internet."; menos de 3 letras → dica "Digite pelo menos 3 letras." (Q-DSC-5 = A).

## 6. Requisitos funcionais

**FR-DSC-001 — Aparecer ou não na busca** (BR-DSC-001, 002) — *STEP-DSC-01.*
Como usuário, quero escolher se outras pessoas podem me encontrar pelo nome, para controlar quem me descobre.
- Dado Conta → Privacidade, então vejo "Aparecer na busca e nas sugestões", desligada por padrão, para contas novas e existentes (Q-DSC-1 e 2 = A), com a explicação "Pessoas que não são seus contatos poderão ver seu nome e enviar pedidos." (Q-DSC-3 = A).
- Dado que a chave está desligada e abro "Adicionar contato" pela primeira vez depois deste passo, então vejo uma única vez o convite "Quer que outras pessoas encontrem você pelo nome?" com "Ligar" e "Agora não"; nos dois casos o convite não volta (Q-DSC-1 = A).
- Dado o convite na tela, então ele só conta como visto depois de "Ligar" ou "Agora não"; se saio da tela sem tocar, ele volta na próxima visita (Q-UI7-1 = A). Depois de "Ligar", vejo "Agora você aparece na busca e nas sugestões." (Q-UI7-2 = A).
- Dado que ligo, então minha entrada no diretório é gravada; dado que desligo, então ela é apagada e deixo de aparecer em buscas e sugestões feitas depois. Quem já viu um resultado antes continua podendo enviar pedido pelo e-mail.
- Dado que troco meu nome e estou encontrável, então as entradas do diretório mudam na mesma gravação (W2); se não mudarem, o nome não é salvo, e o nome antigo nunca fica público (Q-DM-21 = A). Efeito aceito: numa versão antiga do app, quem está encontrável só consegue trocar o nome depois de atualizar o app.
- Dado que excluo a conta, então a entrada sai na operação da exclusão (W30).
- Dado que estou sem conexão, então a chave não muda e vejo "Sem conexão com a internet.".

**FR-DSC-002 — Buscar pessoas pelo nome** (BR-DSC-003 a 006) — *STEP-DSC-02.*
Como usuário, quero digitar parte do nome de alguém e ver quem existe no app, para adicionar a pessoa sem saber o e-mail.
- Dado que digito "ana" (3 letras ou mais, Q-DSC-5 = A), então vejo, em até 1 s, até 20 pessoas encontráveis cujo nome tem uma palavra que começa (Q-DSC-4 = A) com "ana", sem diferenciar maiúsculas e acentos, em ordem alfabética.
- Dado que digito "an", então não há busca e vejo "Digite pelo menos 3 letras.".
- Dado que digito um texto com "@", então vale o fluxo de e-mail de hoje, inclusive para quem não está no diretório (Q-DSC-6 = A).
- Dado que eu mesmo apareço no resultado, então não apareço (o app me tira).
- Dado alguém que eu bloqueei, então não aparece. Dado alguém que me bloqueou, então pode aparecer (o app não sabe), e o pedido é recusado com a mensagem de hoje (Q-DSC-8 = A).
- Dado alguém que já é meu contato ou com pedido pendente, então aparece com a situação "Contato", "Pedido enviado" ou "Responder pedido" (Q-DSC-8 = A); "Contato" abre o perfil e "Responder pedido" abre Pedidos → Recebidos.
- Dado nenhum resultado, então vejo "Ninguém encontrado com esse nome." e o texto "Só aparecem pessoas que escolheram aparecer na busca. Se souber o e-mail, digite o e-mail completo." (Q-UI7-2 = A).
- Dado o campo vazio, então vejo a dica "Digite o nome de alguém ou o e-mail completo." (Q-UI7-2 = A).
- Dado 2 ou mais resultados com o mesmo nome, então vejo acima da lista "Há mais de uma pessoa com este nome. Se não tiver certeza, use o e-mail." (Q-UI7-2 = A; S-DSC-3).
- Dado qualquer resultado, inclusive um contato, então o avatar é de iniciais, sem foto (Q-UI7-3 = A).
- Dado que estou sem conexão, então vejo "Sem conexão com a internet." e nenhum resultado.

**FR-DSC-003 — Enviar pedido pelo resultado** (BR-DSC-007) — *STEP-DSC-02.*
- Dado um resultado com "Enviar pedido", quando toco, então o pedido é enviado com as regras de hoje (BR-REQ-001 a 004, bloqueio). Vejo "Pedido enviado com sucesso! Aguarde até o usuário aceitar." e a linha mostra "Pedido enviado".
- Dado que a pessoa me bloqueou, então vejo "Não é possível enviar um pedido para esta pessoa agora." (FR-REQ-001) e nada é gravado.
- Dado que enviei por aqui, então em Enviados o pedido mostra o nome. O e-mail do destinatário não aparece, porque não o conheço (BR-DSC-007).
- Dado que já tenho 50 pedidos pendentes enviados (Q-DSC-13 = A), quando tento enviar outro por qualquer caminho (nome, e-mail ou sugestão), então vejo "Você tem muitos pedidos pendentes. Aguarde respostas ou cancele alguns." e nada é gravado.

**FR-DSC-004 — Sugestões** (BR-DSC-008, 009) — *STEP-DSC-03.*
Como usuário, quero ver pessoas que talvez eu conheça, para adicionar sem buscar.
- Dado o campo vazio, então vejo "Sugestões" com até 10 pessoas (Q-DSC-10 = A): membros ativos dos meus grupos que não são meus contatos e que são encontráveis (Q-DSC-9 = A). Cada uma tem nome, avatar e o motivo (por exemplo "Está no grupo Projeto"), com "Enviar pedido" e "Dispensar".
- Dado que toco em "Dispensar", então a pessoa sai das sugestões para sempre (Q-DSC-11 = A) e vejo "Sugestão dispensada." com "Desfazer", que a devolve ao mesmo lugar (Q-UI7-2 = A). Ela continua aparecendo na busca.
- Dado que não há nenhuma sugestão, então a seção não aparece.
- Dado alguém que é meu contato, tem pedido pendente comigo, eu bloqueei ou excluiu a conta, então não aparece nas sugestões.

## 7. Regras de negócio

- **BR-DSC-001 — Quem pode ser encontrado (Q-DSC-1, 2 = A).** Só quem está no diretório aparece na busca por nome e nas sugestões (S-DSC-4). Padrão para contas novas e existentes: desligado (Q-DSC-1 e 2 = A). Exemplo: Ana nunca ligou a chave → "ana" não a encontra; ela continua encontrável pelo e-mail exato (Q-DSC-6 = A).
- **BR-DSC-002 — O que é público (Q-DSC-3 = A).** O diretório guarda só o nome normalizado, o nome exibido e o uid. Nunca guarda a foto nem o e-mail. Os resultados mostram avatar de iniciais para todos, inclusive contatos (Q-UI7-3 = A). Troca de nome de quem está encontrável atualiza o diretório na mesma gravação, ou não é salva (Q-DM-21 = A).
- **BR-DSC-003 — Comparação (Q-DSC-4 = A).** Cada palavra do nome (até 5; a partir da 6ª, juntas à 5ª) é indexada. O texto e o nome são comparados em minúsculas, sem acentos e sem espaços nas pontas, como na BR-SRC-001, pelo **começo**. Exemplo: "sou" acha "Ana Souza"; "ouza" não acha.
- **BR-DSC-004 — Mínimo e limite (Q-DSC-5, 7 = A).** A busca começa com 3 caracteres ou mais e mostra no máximo 20 resultados por consulta, sem "carregar mais". O risco de alguém copiar o diretório consultando muitos prefixos é aceito (Q-DSC-7 = A), mitigado pela opção desligada por padrão. Com mais de 20, aparece "Mostrando os 20 primeiros. Digite mais letras para refinar.".
- **BR-DSC-005 — E-mail (Q-DSC-6 = A).** Um texto com "@" usa o fluxo de e-mail de hoje (BR-REQ-002, 008), inclusive para pessoas que não estão no diretório.
- **BR-DSC-006 — Situação no resultado (Q-DSC-8 = A).** "Contato" para quem já é contato, "Pedido enviado" e "Responder pedido" para pedidos pendentes, "Enviar pedido" para os demais. Eu e quem eu bloqueei ficam fora. Quem me bloqueou pode aparecer, porque o bloqueio é secreto; o pedido é recusado com "Não é possível enviar um pedido para esta pessoa agora." (FR-REQ-001). Conta excluída: fora (a entrada sai no W30; o app também confere `deletedUsers`).
- **BR-DSC-007 — Pedido sem e-mail.** Um pedido enviado pela busca ou pelas sugestões não leva o e-mail do destinatário em `sentRequests`, que hoje o exige (DADOS). Em Enviados aparece o nome do diretório, ou "Usuário" se o nome não carregar. O destinatário continua vendo o meu e-mail no pedido recebido (FR-REQ-002).
- **BR-DSC-008 — Fontes das sugestões (Q-DSC-9, 10 = A).** Membros ativos dos meus grupos ativos que não são meus contatos, são encontráveis (S-DSC-4) e não têm pedido pendente comigo; sem bloqueados por mim, sem contas excluídas e sem dispensadas. No máximo 10, primeiro quem está em mais grupos comigo, depois em ordem alfabética. Motivo: "Está no grupo {nome}" (o grupo em comum com a mensagem mais recente) ou "Está em {n} grupos com você". Exemplo: Bruno está em "Projeto" e "Futebol" comigo e não é contato → "Bruno · Está em 2 grupos com você".
- **BR-DSC-009 — Dispensar (Q-DSC-11 = A).** A dispensa é para sempre, guardada só para mim, e o outro não sabe. Não há tela para desfazer depois; só o "Desfazer" do aviso "Sugestão dispensada." logo após dispensar (Q-UI7-2 = A). A pessoa continua na busca e pode ser adicionada por ela. Ela sai na exclusão da minha conta e entra em "Baixar meus dados" (BR-DSC-011).
- **BR-DSC-010 — Limite de pedidos pendentes enviados (Q-DSC-13 = A).** No máximo 50 pedidos pendentes enviados ao mesmo tempo, por qualquer caminho (nome, e-mail, sugestão), conferido pelo app (e pelas regras, se o DADOS conseguir). No 51º: "Você tem muitos pedidos pendentes. Aguarde respostas ou cancele alguns." Exemplo: 50 em Enviados → bloqueado; cancelo 1 → posso enviar.
- **BR-DSC-011 — Exportação (Q-DSC-12 = A).** "Baixar meus dados" (BR-DEL-014) inclui "Aparecer na busca e nas sugestões: ligado/desligado" e as sugestões dispensadas pelo nome como o app mostra (sem uid; Q-DM-15 = A).

## 8. Dados (para o DADOS desenhar)

| Entidade | Campos | Regras |
|---|---|---|
| Diretório (novo) | uid, nome exibido, nome normalizado (uma entrada por palavra, até 5; Q-DSC-4 = A); sem foto e sem e-mail (Q-DSC-3 = A) | Leitura: qualquer usuário logado não excluído, **só por consulta de prefixo com limite ≤ 20** (se as regras permitirem conferir a consulta). Gravação: só o dono; nome igual ao de `users/{uid}`. Apagado no W30 e ao desligar a opção. |
| Opção de privacidade | uid, discoverable (bool, padrão `false`; Q-DSC-1 = A); também a marca de convite já mostrado (FR-DSC-001) | Só o dono lê e grava. |
| Sugestões dispensadas (novo; Q-DSC-11 = A) | uid dono, uid dispensado, data | Só o dono; apagado no W30; exportado (BR-DSC-011). |
| `sentRequests` | `email` passa a ser opcional (BR-DSC-007) | Versões antigas do app mostram o e-mail; o DADOS confere o que elas fazem com o campo vazio. |

**Para o DADOS (`data-architect-nosql-senior`), antes do STEP-DSC-01:**
1. Desenhar o diretório: caminho, chave por palavra normalizada + uid, índice (`.indexOn`) e a consulta de prefixo (`orderByKey`/`orderByChild` com `startAt`/`endAt`).
2. Dizer se as regras conseguem aceitar só consultas de prefixo com `limitToFirst` ≤ 20 e prefixo com 3 caracteres ou mais (`query.*` nas regras), e negar ler o nó inteiro. Se não conseguirem, dizer o que fica protegido só pelo app.
3. Ler uma entrada por uid (`get`), para as sugestões confirmarem quem é encontrável (S-DSC-4), sem permitir listar.
4. Gravação só pelo dono, com nome igual ao de `users/{uid}`, sem e-mail nem foto. Atualizar no W2 (troca de nome) e apagar no W30 e ao desligar a opção.
5. Nós privados da opção (com a marca do convite) e das dispensadas. Incluí-los no W30 e na exportação.
6. Tornar `email` opcional em `sentRequests` e conferir as versões antigas do app e a regra de aceite (cópia do e-mail em `contacts`).
7. Limite de 50 pendentes enviados (BR-DSC-010): dizer se as regras conferem ou só o app.
8. Revisão de segurança: é a primeira leitura pública por consulta do app.

**Para o UI (`ui-designer-senior`), antes do STEP-DSC-01 e do STEP-DSC-02:**
1. Nova tela "Adicionar contato" com um campo único (nome ou e-mail), resultados com a situação e os estados (menos de 3 letras, sem resultado, mais de 20, sem conexão, erro).
2. Seção "Sugestões" com o motivo, "Enviar pedido" e "Dispensar".
3. Chave e texto em Conta → Privacidade e o convite único (FR-DSC-001).
4. Como mostrar duas pessoas com o mesmo nome sem foto e sem e-mail (S-DSC-3).

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Sem conexão | "Sem conexão com a internet."; as sugestões não aparecem (precisam confirmar no diretório quem é encontrável). |
| Consulta falha ou é negada | "Não foi possível buscar agora. Tente de novo." |
| Pessoa desligou a opção depois de aparecer na minha tela | O pedido ainda pode ser enviado (o uid já é conhecido); aceito. |
| Duas pessoas com o mesmo nome | Ambas aparecem iguais (avatar de iniciais, sem e-mail; Q-DSC-3 = A); só a situação ou o grupo em comum as diferencia (S-DSC-3). |
| Nome trocado | A entrada do diretório muda junto (W2). Resultados já na tela mostram o nome antigo até nova busca. |
| Copiar o diretório (abuso) | Risco residual sem servidor, aceito (Q-DSC-7 = A). |
| Muitos pedidos para desconhecidos (spam) | Bloqueio, como hoje, e limite de 50 pendentes (BR-DSC-010). |

## 10. Integrações

Nenhuma. Só app e Security Rules (Spark, Expo Go). Sem serviço de busca externo (pago ou fora das restrições Q1 a Q3).

## 11. Requisitos não funcionais

- **Privacidade (LGPD art. 46 e GDPR art. 25, privacidade por padrão):** dados pessoais não devem ficar acessíveis a um número indefinido de pessoas sem ação do titular. Isso sustenta a recomendação da Q-DSC-1.
- **Desempenho:** resultado em até 1 s com internet; no máximo 1 consulta por tecla, cancelando a anterior.
- **Acessibilidade:** resultados e situação lidos pelo leitor de tela; botões com 48 dp.
- **Plataformas:** iOS e Android (Expo Go).

## 12. Suposições

| ID | Suposição | Situação |
|---|---|---|
| S-DSC-1 | A tela continua sendo a "Adicionar contato" aberta pela aba Contatos; o UI redesenha o conteúdo. | Sem mudança de regra. |
| S-DSC-2 | A busca não guarda histórico do que digitei. | Confirmada em 2026-12-31 (Q-DSC-15 = A). |
| S-DSC-3 | Duas pessoas com o mesmo nome aparecem iguais na busca (sem foto e sem e-mail, Q-DSC-3 = A); a diferença só aparece pela situação, pelo grupo em comum ou depois do aceite. Aceito como limitação. | Confirmada em 2026-12-31 (Q-DSC-15 = A). |
| S-DSC-4 | A chave "Aparecer na busca e nas sugestões" vale também para as sugestões: um membro de grupo que não ligou a chave não aparece como sugestão, mesmo que eu já veja o nome dele no grupo. Segue o texto da chave escolhido na Q-DSC-1 = A. | Confirmada em 2026-12-31 (Q-DSC-15 = A). |

## 13. Ordem de implementação

Depois da fase 6 (STEP-MEN-02), como **fase 7** (Q-DSC-14 = A). Motivo: o modelo de dados e o design da fase 6 já começaram, e o diretório muda regras de leitura públicas que precisam de revisão de segurança sozinhas.

| Passo | Título | FR / BR | Depende de | Agentes | Paralelo com |
|---|---|---|---|---|---|
| STEP-DSC-01 | Opção de privacidade e diretório (sem tela de busca) | FR-DSC-001; BR-DSC-001, 002 | fase 6 concluída; respostas Q-DSC | DADOS, UI, MOB | — |
| STEP-DSC-02 | Busca por nome e pedido pelo resultado | FR-DSC-002, 003; BR-DSC-003 a 007, 010 | STEP-DSC-01 | DADOS, UI, MOB | — |
| STEP-DSC-03 | Sugestões | FR-DSC-004; BR-DSC-008, 009 | STEP-DSC-02 | DADOS, UI, MOB | — |

### STEP-DSC-01 — Opção de privacidade e diretório
- **Escopo:** chave em Conta → Privacidade (desligada por padrão) e o convite único; gravar e apagar a minha entrada no diretório; nome atualizado no W2; W30; exportação (BR-DSC-011, parte da opção). A busca ainda não existe: o diretório é preenchido antes de ser usado.
- **O que deve continuar funcionando:** RG; Privacidade (online e confirmação de leitura, visitas); editar nome (PRF); exclusão e "Baixar meus dados"; adicionar por e-mail.
- **Como verificar:** critérios da FR-DSC-001; testes de regras (só o dono grava; nome igual ao do perfil; nunca e-mail; leitura só por consulta limitada); teste do dono.
- **Riscos e rollback:** exposição de dados → revisão de segurança das regras. Rollback: esconder a chave e apagar as entradas pelo app.

### STEP-DSC-02 — Busca por nome e pedido pelo resultado
- **Escopo:** campo único nome ou e-mail; consulta de prefixo; situação por resultado; pedido sem e-mail (`sentRequests`); limite de 50 pendentes (BR-DSC-010).
- **O que deve continuar funcionando:** RG; adicionar por e-mail com todas as mensagens da FR-REQ-001; Recebidos e Enviados (FR-REQ-002 a 005); bloqueio; perfil a partir do pedido (FR-PRF-004).
- **Como verificar:** critérios da FR-DSC-002 e 003; testes de regras (consulta sem limite negada; pedido sem e-mail aceito só com as regras de hoje); teste do dono com 3 contas.
- **Riscos e rollback:** spam de pedidos e quebra do fluxo de e-mail → testes de regressão. Rollback: voltar ao campo só de e-mail.

### STEP-DSC-03 — Sugestões
- **Escopo:** seção "Sugestões" com as fontes da Q-DSC-9; dispensar.
- **O que deve continuar funcionando:** RG; STEP-DSC-02; grupos ("Dados do grupo").
- **Como verificar:** critérios da FR-DSC-004; testes unitários das exclusões (contato, pendente, bloqueado, excluído, dispensado); teste do dono.
- **Riscos e rollback:** baixo. Rollback: esconder a seção.

## 14. Registro de decisões

| Data | Pergunta | Resposta |
|---|---|---|
| 2026-12-31 | Pedido do usuário (busca de pessoas e sugestões) | Documento criado como rascunho; Q-DSC-1 a 14 enviadas ao usuário. |
| 2026-12-31 | Q-DSC-1 a Q-DSC-14 | Pergunta: "Quais são as suas respostas para as perguntas Q-DSC-1 a Q-DSC-14?" Resposta do usuário: "todas recomendadas". Todas = A: opt-in desligado por padrão com convite único (1), contas existentes iguais (2), só nome e iniciais (3), começo de qualquer palavra (4), 3 letras (5), campo único com e-mail exato (6), até 20 resultados e risco de cópia aceito (7), situação no resultado e quem me bloqueou pode aparecer (8), sugestões de membros dos meus grupos (9), até 10 (10), dispensar para sempre (11), exportação inclui opção e dispensadas (12), até 50 pendentes enviados (13), fase 7 depois da fase 6 (14). FR, BR, §8, §9 e §13 atualizados; S-DSC-2 a 4 escritas (Q-DSC-15). |
| 2026-12-31 | Q-DSC-15 | Pergunta: "Quais são as suas respostas para a Q-DM-20, a Q-DSC-15 e as Q-UI6-1 a Q-UI6-3?" Resposta do usuário: "sim, as recomendadas". Q-DSC-15 = A: S-DSC-2, 3 e 4 confirmadas. |
| 2026-12-31 | Q-DM-21 e Q-UI7-1 a 3 | Pergunta: "Quais são as suas respostas para a Q-DM-21 e as Q-UI7-1 a Q-UI7-3?" Resposta do usuário: "sim, todas recomendadas". Q-DM-21 = A: trocar o nome obriga a atualizar o diretório na mesma gravação (nome antigo nunca fica público; versão antiga do app: quem está encontrável só troca o nome depois de atualizar) (FR-DSC-001, BR-DSC-002). Q-UI7-1 = A: convite visto só depois de "Ligar" ou "Agora não". Q-UI7-2 = A: textos de apoio do design (nota de mesmo nome, ajuda de "Ninguém encontrado", dica do campo vazio, "Sugestão dispensada." com "Desfazer", "Agora você aparece na busca e nas sugestões.") (FR-DSC-001, 002, 004; BR-DSC-009). Q-UI7-3 = A: iniciais para todos nos resultados. |

**Perguntas da 1ª rodada (respondidas, todas = A):** Q-DSC-1 opt-in desligado por padrão · Q-DSC-2 contas existentes iguais · Q-DSC-3 nome e iniciais · Q-DSC-4 começo de qualquer palavra · Q-DSC-5 3 letras · Q-DSC-6 campo único com e-mail · Q-DSC-7 até 20, risco aceito · Q-DSC-8 situação; bloqueio secreto · Q-DSC-9 membros dos meus grupos · Q-DSC-10 até 10 · Q-DSC-11 dispensar para sempre · Q-DSC-12 exportação inclui · Q-DSC-13 até 50 pendentes · Q-DSC-14 fase 7.

## 15. Perguntas em aberto

Nenhuma. Q-DSC-15 respondida em 2026-12-31 (A; §14): S-DSC-2 (sem histórico da busca), S-DSC-3 (mesmo nome aparece igual) e S-DSC-4 (a chave vale também para as sugestões) confirmadas.
