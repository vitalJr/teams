# Perfil: editar nome e foto

> Proposta aprovada: **#10**. Prefixo de IDs: `PRF`. Fase: **2**.
> Status: **pronto para design e desenvolvimento** (Q22 = B: foto compacta no banco).
> Ordem de implementação (fase 2) na §13. Q-PRF-1 respondida em 2026-12-12.
> **2026-12-18:** nova FR-PRF-004 (perfil aberto a partir de um pedido) e STEP-PRF-04 (Q-PRF-2 a Q-PRF-10 respondidas). **STEP-PRF-04 concluído em 2026-12-18.**
> **Restrição (Q2 = B):** sem Firebase Storage (exige o plano Blaze) e sem Cloud Functions. Só o app + as Security Rules.

## 1. Visão geral

**Problema.** Não dá para mudar o nome nem ter foto, e o nome é copiado em várias listas (lacunas G11 e G16).
**Objetivo.** O usuário edita o nome e uma foto compacta, e os contatos veem a versão atual.
**Sucesso.** Os contatos veem a alteração em até 5 s, se estiverem online.

## 2. Glossário

| Termo | Significado |
|---|---|
| Perfil público | Nome e foto que os contatos podem ver: `publicProfiles/{uid}`. |
| Foto compacta | Imagem quadrada de 128×128 px em JPEG, guardada como texto (base64) no próprio banco, com no máximo 15 KB (15.360 bytes). |

## 3. Usuários e permissões

- Só o dono altera o próprio perfil.
- Podem ler o perfil público (nome e foto): os contatos e quem tem pedido pendente com o usuário, nos dois sentidos (BR-PRF-005).
- Membros de grupos em comum que **não** são contatos veem só o nome, copiado na participação do grupo, e o avatar de iniciais (BR-PRF-006).

## 4. Escopo

**Inclui:** editar o nome; foto compacta; ver o perfil de um contato; ver o perfil de quem tem pedido pendente comigo, recebido ou enviado (FR-PRF-004).
**Fora do escopo da FR-PRF-004:** abrir perfil a partir da lista de bloqueados, de Adicionar contato ou de membros de grupo.
**Fora do escopo:** foto em alta resolução; status ou recado; troca de e-mail.

## 5. Fluxos

1. Minha conta → Editar perfil.
2. Alterar o nome e/ou tocar no avatar e escolher "Tirar foto", "Escolher da galeria" ou "Remover foto".
3. Recortar a foto em quadrado; o app reduz para 128 px.
4. Tocar em "Salvar". Aparece "Perfil atualizado."

## 6. Requisitos funcionais

**FR-PRF-001 — Editar nome** (BR-PRF-001, BR-PRF-003)
- Dado um nome válido (1 a 60 caracteres), quando salvo, então vejo "Perfil atualizado." e os contatos passam a ver o novo nome nas listas e no chat.
- Dado um nome inválido, então vejo a mensagem de validação e nada é salvo.
- Dado que não alterei nada, então o botão "Salvar" fica desabilitado.
- Dado que o nome digitado, sem os espaços das pontas, é igual ao atual, então "Salvar" fica desabilitado e vejo a ajuda "Altere o nome para salvar." (BR-PRF-007). Exemplo: atual "Ana", digitado " Ana " → desabilitado.
- Dado que salvei com sucesso, então volto para a aba Conta e vejo o Snackbar "Perfil atualizado.".
- Dado que alterei o nome e saio sem salvar, então vejo "Descartar alterações?" com "O novo nome não será salvo."; ao descartar, saio sem gravar; ao cancelar, continuo na tela com o nome digitado.
- Dado que o aparelho está sem internet quando toco em "Salvar", então vejo "Sem conexão com a internet." e continuo na tela.
- Dado que toquei em "Salvar" e não há resposta em 10 s, então vejo "Não foi possível confirmar a alteração. Se a conexão voltar, o novo nome será salvo." e continuo na tela Editar perfil (BR-PRF-008).
- Dado uma conta antiga cujo nome guardado é inválido (vazio ou com mais de 60 caracteres), quando entro, então nenhum perfil público é criado e as telas usam as cópias do nome; quando salvo um nome válido em Editar perfil, então o perfil público é criado (BR-PRF-009).

**FR-PRF-002 — Foto compacta** (BR-PRF-002, BR-PRF-004)
- Dado que escolho uma foto, quando salvo, então ela aparece no meu avatar e no dos meus contatos.
- Dado que, mesmo depois de reduzida, a foto passa de 15 KB, então o app reduz a qualidade automaticamente. Se ainda passar, vejo "Não foi possível usar esta imagem. Escolha outra."
- Dado que não dei permissão de câmera ou galeria, então vejo a explicação e o botão "Abrir ajustes".
- Dado que removo a foto, então o avatar volta às iniciais (BR-DSG-001).
- Dado que a gravação falha, então vejo "Não foi possível salvar a foto. Tente novamente.", o perfil mantém a foto anterior e a tela mantém a foto escolhida, para eu tentar de novo com um toque em "Salvar" (BR-PRF-011).
- Dado que salvo só a foto, minha conta não tem perfil público e o nome guardado é inválido ou tem espaços nas pontas, então nada é gravado e vejo "Não foi possível salvar a foto. Tente novamente." (decisão "A", 2026-12-18).
- Dado que a câmera ou a galeria não abre, então vejo "Ocorreu um erro inesperado. Tente novamente.".
- Dado que não tenho foto, quando abro o menu do avatar, então "Remover foto" não aparece; dado que tenho foto, então aparece (2026-12-18).
- Dado que toco em "Remover foto", então não há pergunta de confirmação: a remoção fica pendente e só vale ao tocar em "Salvar"; sair sem salvar mostra "Descartar alterações?" (BR-PRF-012).
- Dado que alterei nome e foto e toco em "Salvar", então o nome e a foto são gravados separadamente, cada um com sua mensagem (textos em screens.md §13.11); se o nome é gravado e a foto falha, o novo nome fica salvo e vejo a mensagem de falha da foto (BR-PRF-010).
- Dado que toquei em "Salvar" com foto pendente e não há resposta em 10 s, então vejo a mensagem de tempo esgotado do que foi alterado: foto nova, remoção da foto ou nome e foto (textos em screens.md §13.11.8-3); só com o nome, continua a mensagem da BR-PRF-008 (BR-PRF-013).
- Dado que tenho alterações pendentes e saio sem salvar, então vejo "Descartar alterações?" com o texto do que está pendente (nome, foto ou os dois; textos em screens.md §13.11.4).

**FR-PRF-003 — Ver perfil de um contato**
- Dado um contato, quando toco no avatar ou no nome no cabeçalho do chat, então vejo o avatar ampliado, o nome, o e-mail e as ações "Remover contato" e "Bloquear".

**FR-PRF-004 — Ver o perfil de quem tem pedido pendente comigo** (BR-PRF-015, BR-PRF-016; Q-PRF-2 a Q-PRF-10, 2026-12-18)
Como usuário, quero tocar na foto de um pedido e ver o perfil de quem está tentando me adicionar, para decidir se aceito.
Pedido do usuário (2026-12-18): "Preciso que ao clicar na imagem do pedido também abra o perfil da pessoa que está a tentar me adicionar."
- Dado um pedido pendente na aba Pedidos, recebido ou enviado (Q-PRF-2 = B), quando toco em qualquer ponto da parte de cima do item (avatar, nome, e-mail ou data do pedido, como "há 2 dias"; Q-PRF-3 = B, Q25 = A), então abre a tela de perfil dessa pessoa. Os botões do item ("Aceitar", "Recusar", "Mais opções", "Cancelar") continuam com a própria ação e não abrem o perfil.
- Dado um leitor de tela, quando foco o item do pedido, então ele oferece a ação "Ver perfil", que abre a mesma tela (Q-PRF-3 = B, como em Contatos).
- Dado o perfil aberto, então vejo o avatar ampliado (foto do perfil público ou iniciais, BR-DSG-001), o nome do perfil público (reserva: o nome copiado no pedido; num pedido enviado antigo sem nome, o e-mail, como na FR-REQ-002) e o e-mail copiado no pedido. Sem data do pedido nem outros dados (Q-PRF-4 = A).
- Dado um pedido recebido, então a tela mostra "Aceitar", "Recusar" e "Bloquear {nome}" (Q-PRF-5 = A); dado um pedido enviado, então mostra só "Cancelar pedido" (Q-PRF-6 = A). Confirmações e mensagens são as da aba Pedidos (BR-PRF-016).
- Dado que aceito pela tela, então continuo nela, que passa a ser o Perfil do contato da FR-PRF-003 (com "Enviar mensagem", "Remover contato" e "Bloquear {nome}"), e vejo o Snackbar "Agora você e {nome} são contatos." (Q-PRF-7 = A).
- Dado que recuso, cancelo ou bloqueio pela tela e confirmo, então volto para a aba Pedidos e vejo o Snackbar da ação: "Pedido recusado.", "Pedido cancelado." ou "Você bloqueou {nome}." (Q-PRF-8 = A). O item já saiu da lista.
- Dado que cancelo a confirmação, então continuo na tela, sem mudança.
- Dado que o pedido vira contato enquanto a tela está aberta (eu aceitei em outro aparelho, ou a pessoa aceitou o meu pedido enviado), então a tela passa a ser o Perfil do contato, sem Snackbar.
- Dado que o pedido deixa de estar pendente sem virar contato enquanto a tela está aberta (a pessoa cancelou, recusou ou me bloqueou, ou eu agi em outro aparelho), e a tela ainda não tinha mostrado a pessoa como contato, então a tela continua aberta, sem ações, com o texto "Este pedido não está mais pendente.", o nome copiado e as iniciais (Q-PRF-9 = A). O texto não diz se foi recusa, cancelamento ou bloqueio (Q-REQ-3 = A).
- Dado que aceitei (pela tela ou fora dela) e a tela passou a Perfil do contato, quando a pessoa deixa de ser contato com a tela aberta (remoção ou bloqueio, de qualquer lado), então a tela mostra "Vocês não são mais contatos.", sem ações, como no STEP-PRF-03, e não "Este pedido não está mais pendente." (Q26 = A; BR-PRF-015).
- Dado que toco numa ação e o pedido já mudou, então vejo "Este pedido não está mais pendente." (FR-REQ-003) e a tela segue as duas regras anteriores.
- Dado que o perfil público não carrega, então a tela usa o nome copiado no pedido e as iniciais (§9).
- Dado que estou sem internet, então a tela mostra o último estado conhecido e as ações têm as mesmas mensagens de falta de conexão e de tempo esgotado da aba Pedidos.

## 7. Regras de negócio

- **BR-PRF-001.** O nome tem de 1 a 60 caracteres, sem espaços nas pontas (regras do cadastro).
- **BR-PRF-002.** A foto compacta tem 128×128 px, em JPEG, com no máximo 15 KB (15.360 bytes) depois da compressão. Ela é guardada como texto (data URL) iniciado por `data:image/jpeg;base64,`, e as regras rejeitam textos fora desse formato ou acima de **20.503 caracteres**, contando o prefixo (Q-DM-4 = B, 2026-12-18). Cálculo: 15.360 bytes em base64 = 20.480 caracteres + 23 do prefixo = 20.503. Exemplos: JPEG de 15.360 bytes → 20.503 caracteres, aceito; texto de 20.504 caracteres → negado; texto iniciado por `data:image/png;base64,` → negado.
- **BR-PRF-003.** Nome e foto passam a ser lidos de `publicProfiles/{uid}` em todas as telas, e não mais das cópias. As cópias antigas de `name` em contatos, pedidos e conversas ficam apenas como reserva, caso o perfil público não carregue.
- **BR-PRF-005.** Ao remover um contato, cada um deixa de ler o perfil público do outro. A conversa somente leitura mostra sempre o nome guardado no resumo da conversa e o avatar de iniciais, mesmo quando há pedido pendente e o perfil público pode ser lido (Q17 = A, 2026-12-17). Exemplo: Ana remove Bruno → no chat antigo, Ana vê "Bruno" (nome da época) com iniciais "B", sem foto.
- **BR-PRF-006.** Em grupos, o nome de cada membro também fica copiado na participação do grupo (`chatMembers/{g}/{uid}/name`). A cópia é atualizada pelo próprio membro, na mesma operação em que ele edita o nome. A foto só aparece para quem é contato; os demais membros veem as iniciais.
- **BR-PRF-004.** Só o dono grava o próprio perfil público (garantido pelas regras).
- **BR-PRF-007.** Em Editar perfil, "Salvar" fica habilitado só quando o nome digitado, sem os espaços das pontas, é diferente do nome atual (comparação exata, com maiúsculas e minúsculas). Exemplos: atual "Ana" → "ana" habilita; " Ana " não habilita (2026-12-17).
- **BR-PRF-008.** Salvar o nome sem resposta em 10 s mostra "Não foi possível confirmar a alteração. Se a conexão voltar, o novo nome será salvo." e mantém a tela Editar perfil aberta (Q16 = B, 2026-12-17); a gravação pode ser concluída mais tarde, quando a conexão voltar. Sem internet já detectada ao tocar em "Salvar", a mensagem é "Sem conexão com a internet.". Exemplo: conexão cai logo após o toque → após 10 s, a mensagem de confirmação incerta; modo avião ligado antes do toque → "Sem conexão com a internet.".
- **BR-PRF-010.** Quando nome e foto mudam juntos, "Salvar" faz duas gravações separadas, cada uma com sua mensagem (Q18 = B, 2026-12-18). O nome pode ficar salvo e a foto não. Exemplo: novo nome "Ana Lima" + foto nova, a gravação da foto falha → o perfil mostra "Ana Lima" com a foto anterior, e a tela mostra a falha da foto com a foto escolhida ainda pendente.
- **BR-PRF-011.** Após falha ao gravar a foto, o perfil mantém a foto anterior e a tela Editar perfil mantém a foto escolhida (ou a remoção) como pendente, para nova tentativa com um toque em "Salvar" (Q19 = A, 2026-12-18).
- **BR-PRF-012.** "Remover foto" aparece no menu só quando há foto e não pede confirmação; a remoção só é gravada ao tocar em "Salvar", e sair sem salvar é coberto por "Descartar alterações?" (Q21 = A, 2026-12-18).
- **BR-PRF-013.** Salvar sem resposta em 10 s mostra um texto conforme o que mudou (Q20 = B, 2026-12-18): só o nome → texto da BR-PRF-008 (inalterado); foto nova, remoção da foto, ou nome e foto → as variantes definidas em screens.md §13.11.8-3. A tela continua aberta.
- **BR-PRF-014.** O app pode baixar de novo a foto de um contato só quando ela muda (2026-12-18).
- **BR-PRF-015.** (FR-PRF-004) A tela de perfil decide o que mostrar pela relação atual com a pessoa, nesta prioridade: 1) contato → Perfil do contato (FR-PRF-003); 2) pedido recebido pendente → perfil com as ações de pedido recebido; 3) pedido enviado pendente → perfil com "Cancelar pedido"; 4) nenhuma das anteriores → estado sem ações. O texto do estado 4 depende do último estado mostrado na tela: se a tela chegou a mostrar a pessoa como contato (aberta pelo chat ou por Contatos, ou aberta por Pedidos e o pedido foi aceito), "Vocês não são mais contatos.", como no STEP-PRF-03 (Q26 = A); se nunca mostrou como contato (pedido que deixou de estar pendente sem virar contato), "Este pedido não está mais pendente." (Q-PRF-9 = A). A relação é reavaliada ao vivo. Pelas regras atuais, o perfil público só pode ser lido nos casos 1 a 3 (§3); no caso 4 a tela usa o nome copiado e as iniciais. Exemplos: Bruno me enviou um pedido e cancela com a tela aberta → caso 4 com "Este pedido não está mais pendente.", a foto some e aparecem as iniciais "B". Abro o perfil de Bruno por Pedidos, aceito (caso 1) e, com a tela ainda aberta, Bruno me remove → caso 4 com "Vocês não são mais contatos." (Q26 = A).
- **BR-PRF-016.** (FR-PRF-004) Ações de pedido feitas pela tela de perfil usam as mesmas gravações, confirmações e mensagens da aba Pedidos (FR-REQ-003, FR-REQ-004, FR-REQ-005, FR-CON-002; screens.md §6), sem texto novo. Depois de aceitar, a tela fica e vira Perfil do contato (Q-PRF-7 = A); depois de recusar, cancelar ou bloquear, volta para Pedidos com o Snackbar da ação (Q-PRF-8 = A). Diferença em relação à lista: o Snackbar de aceite não tem a ação "Conversar", porque "Enviar mensagem" já está na tela. Exemplo: "Recusar" no perfil pede "Recusar pedido de {nome}?" e, ao confirmar, o pedido some dos dois lados, em silêncio para o remetente (Q-REQ-2 = B, Q-REQ-3 = A).
- **BR-PRF-009.** Conta antiga cujo nome guardado em `users` é inválido (vazio ou com mais de 60 caracteres) não ganha perfil público na criação tardia; as telas usam as cópias do nome até o usuário salvar um nome válido em Editar perfil, que cria o perfil público (2026-12-17).

## 8. Dados

| Caminho | Campos |
|---|---|
| `publicProfiles/{uid}` (novo) | `name` (1–60), `photo` (data URL JPEG em base64, opcional, ≤ 20.503 caracteres com o prefixo, BR-PRF-002), `updatedAt`. Lido pelas pessoas da seção 3. |

**Riscos aceitos da foto no banco:**
- Cada abertura de lista baixa as fotos (cerca de 15 KB × número de contatos). No plano Spark (10 GB/mês de download), isso é suficiente para um portfólio.
- As regras validam o formato e o tamanho, mas não conseguem garantir que o conteúdo é de fato uma imagem.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Perfil público não carrega | Usa o nome copiado (BR-PRF-003) e as iniciais. |
| Exclusão de conta | O perfil público é apagado ([`account-deletion`](../account-deletion/README.md)). |
| Nome igual ao de outro usuário | Permitido. |
| Editar perfil: sem internet ao tocar em "Salvar" | "Sem conexão com a internet."; continua na tela. |
| Editar perfil: sem resposta em 10 s ao salvar | "Não foi possível confirmar a alteração. Se a conexão voltar, o novo nome será salvo."; continua na tela (BR-PRF-008). |
| Editar perfil: sair com alteração não salva | "Descartar alterações?" com "O novo nome não será salvo.". |
| Nome guardado inválido em conta antiga | Sem perfil público; usa as cópias do nome até salvar um nome válido (BR-PRF-009). |
| Lista de bloqueados | Mostra o nome copiado (não lê o perfil público). |
| Perfil por pedido: perfil público não carrega | Nome copiado no pedido e iniciais (FR-PRF-004). |
| Perfil por pedido: o pedido deixa de estar pendente com a tela aberta | Virou contato → Perfil do contato, sem Snackbar; senão, a tela fica sem ações, com "Este pedido não está mais pendente.", nome copiado e iniciais (BR-PRF-015, Q-PRF-9 = A). |
| Perfil por pedido: aceito e, com a tela aberta, deixa de ser contato | "Vocês não são mais contatos.", sem ações, como no STEP-PRF-03 (BR-PRF-015, Q26 = A). |
| Perfil por pedido: depois de recusar, cancelar ou bloquear | Volta para Pedidos com "Pedido recusado.", "Pedido cancelado." ou "Você bloqueou {nome}." (Q-PRF-8 = A). |
| Perfil por pedido: depois de aceitar | Fica na tela, agora Perfil do contato, com "Agora você e {nome} são contatos." (Q-PRF-7 = A). |
| Perfil por pedido: confirmação cancelada | Continua na tela, sem mudança. |
| Perfil por pedido: toque em ação quando o pedido já mudou | "Este pedido não está mais pendente." (FR-REQ-003, mesmo texto da aba Pedidos). |
| Foto: salvar só a foto sem perfil público e com nome guardado inválido ou com espaços nas pontas | Nada é gravado; "Não foi possível salvar a foto. Tente novamente." (decisão "A", 2026-12-18). |
| Câmera ou galeria não abre | "Ocorreu um erro inesperado. Tente novamente." |
| Foto: falha ao gravar | "Não foi possível salvar a foto. Tente novamente."; perfil com a foto anterior; a tela mantém a escolha pendente (BR-PRF-011). |
| Nome e foto juntos: nome gravado, foto falha | Nome salvo; mensagem de falha da foto (BR-PRF-010; textos em screens.md §13.11). |
| Foto: sem resposta em 10 s | Texto conforme o que mudou: foto nova, remoção ou nome e foto (BR-PRF-013; screens.md §13.11.8-3). Só nome: texto da BR-PRF-008. |
| Foto acima do limite mesmo após reduzir a qualidade | "Não foi possível usar esta imagem. Escolha outra." |
| Permissão de câmera ou galeria negada | Explicação e "Abrir ajustes". |
| Sair com foto, remoção ou nome pendente | "Descartar alterações?" com o texto do que está pendente (screens.md §13.11.4). |

## 10. Integrações

`expo-image-picker` e `expo-image-manipulator` (compatíveis com o Expo Go). Realtime Database. Custo zero.

## 11. Requisitos não funcionais

- Os textos das permissões de câmera e galeria são em pt-BR. Ressalva (Q-PRF-1 = A): no Expo Go, a janela de permissão do sistema mostra o texto do próprio Expo Go, e isso é aceito; a explicação do app e o "Abrir ajustes" são em pt-BR, e os textos pt-BR das permissões ficam configurados no projeto para valerem num build futuro.
- Testes de regras: outro usuário não altera meu perfil; foto acima do limite ou fora do formato é rejeitada; quem não é contato não lê.

## 12. Suposições

- S-PRF-1 (substituída): foto compacta de 128 px e até 15 KB (antes, 10 MB com Storage).

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = fluxos essenciais que todo passo precisa manter funcionando, no Android e no iOS: entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair (aba Conta). **DM-n** = passo n da ordem do modelo de dados ([`data-model` §11](../../data-model/README.md)). Ordem entre funcionalidades: [índice §4.2](../README.md#42-ordem-de-implementação-da-fase-2).
> Regras do banco e app do mesmo passo são publicados juntos (data-model §9). Rollback padrão: reverter o commit do passo e, se o passo mudou `database.rules.json`, publicar a versão anterior das regras.

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-PRF-01 | Perfil público, nome atual nas telas e editar nome | FR-PRF-001, BR-PRF-001, BR-PRF-003, BR-PRF-004, BR-PRF-005, BR-PRF-007, BR-PRF-008, BR-PRF-009; fecha G11 (nome); DM-6 | STEP-ACS-01 | UI, DADOS, MOB | **Concluído** (2026-12-17) |
| STEP-PRF-02 | Foto compacta | FR-PRF-002, BR-PRF-002, BR-PRF-010 a BR-PRF-014; fecha G16 (avatar com foto) | STEP-PRF-01 | UI, DADOS, MOB | **Concluído** (2026-12-18) |
| STEP-PRF-03 | Perfil do contato | FR-PRF-003 | STEP-PRF-01, STEP-CON-02 | UI, MOB | **Concluído** (2026-12-18) |
| STEP-PRF-04 | Perfil a partir de um pedido | FR-PRF-004, BR-PRF-015, BR-PRF-016 | STEP-PRF-03 (commit feito) | UI, MOB (DADOS só para confirmar que não há mudança) | **Concluído** (2026-12-18) |
| (fase 3) | Nome copiado em grupos | BR-PRF-006 | STEP-GRP-03 em diante | — | Entregue com os grupos ([group-chats](../group-chats/README.md)) |
| STEP-DEL-02 | Perfil público apagado na exclusão | §9, linha "Exclusão de conta" | fase 4 | DADOS, UI, MOB | Fase 4, planejado em 2026-12-27 ([account-deletion §13](../account-deletion/README.md#13-ordem-de-implementação)) |

### STEP-PRF-01 — Perfil público, nome atual nas telas e editar nome

- **Escopo:**
  - **Dados (DM-6):** caminho `publicProfiles/{uid}` (`name`, `photo` opcional, `updatedAt` do servidor), gravado só pelo dono (BR-PRF-004) e lido pelo dono, pelos contatos e por quem tem pedido pendente com ele, nos dois sentidos (§3). Se o STEP-REQ-01 já estiver publicado, a leitura também vale pelo `sentRequests` (W3); se não, o STEP-REQ-01 inclui essa parte. Cadastro e "Complete seu cadastro" passam a gravar também o perfil público, na mesma operação (W1). Criação tardia (W1b): o app do dono cria o perfil público, com o nome de `users`, quando entra e ele não existe. Editar o nome grava `users/{uid}/name` e `publicProfiles/{uid}` na mesma operação (W2, ainda sem `chatMembers`, que é da fase 3).
  - **App:** linha "Editar perfil" (grupo "Conta") e botão "Editar perfil" no `ProfileHeader` da aba Conta; tela Editar perfil (screens.md §13) só com o nome (a parte da foto entra no STEP-PRF-02), "Salvar" desabilitado sem alteração, "Perfil atualizado.", "Descartar alterações?" ao sair sem salvar. Contatos, Conversas, Pedidos e o cabeçalho do chat passam a mostrar o nome do perfil público, com a cópia antiga como reserva (BR-PRF-003). Conversa somente leitura mostra o nome do resumo e iniciais (BR-PRF-005).
- **Depende de:** STEP-ACS-01 (o `ProfileHeader` da aba Conta). Não depende do STEP-CON-01: sem acesso ao perfil, o app já usa a cópia do nome.
- **Agentes:** UI (revisão da tela; parte do STEP-DSG-09), DADOS (regras, testes, Zod), MOB.
- **O que deve continuar funcionando:** RG; cadastro novo e "Complete seu cadastro" (agora com o perfil público); busca por nome em Contatos e Conversas (SRC), que passa a usar o nome exibido; ordem alfabética de Contatos; aba Conversas e contadores (UNR); contas antigas que nunca abriram esta versão aparecem com o nome copiado.
- **Pronto quando:**
  - A muda o nome; B (contato, online) vê o novo nome em Contatos, Conversas e no cabeçalho do chat em até 5 s (§1);
  - nome inválido (vazio, 61 caracteres) mostra a mensagem de validação e nada é gravado; nome com espaços nas pontas é salvo sem eles (BR-PRF-001);
  - conta antiga sem perfil público e com nome válido ganha o perfil ao entrar (W1b); com nome guardado inválido, não ganha, usa as cópias e ganha o perfil ao salvar um nome válido (BR-PRF-009);
  - "Salvar" só habilita com nome diferente do atual, sem os espaços das pontas, com a ajuda "Altere o nome para salvar." (BR-PRF-007); sucesso volta para Conta com "Perfil atualizado."; sair com alteração mostra "Descartar alterações?" com "O novo nome não será salvo.";
  - sem internet ao tocar em "Salvar" → "Sem conexão com a internet."; sem resposta em 10 s → mensagem de confirmação incerta e a tela continua aberta (BR-PRF-008);
  - conversa somente leitura mostra o nome do resumo com iniciais mesmo com pedido pendente (BR-PRF-005); a lista de bloqueados mostra o nome copiado;
  - depois de A remover B, nenhum dos dois lê o perfil do outro e a conversa mostra o nome do resumo com iniciais (exemplo da BR-PRF-005);
  - testes de regra (§11): outro usuário não grava meu perfil; quem não é contato nem tem pedido pendente não lê; anônimo não lê; nome fora de 1–60 caracteres é negado; `updatedAt` falso é negado.
- **Riscos e rollback:** cada lista passa a assinar um perfil por pessoa; medir o tempo de abertura das abas com 20 contatos. Conta antiga com perfil e sem índice de e-mail precisa gravar os dois juntos ao editar (data-model §11, passo 2). Rollback padrão; os perfis públicos gravados ficam inertes (o app antigo não os lê).

### STEP-PRF-02 — Foto compacta

- **Escopo:** "Alterar foto" na tela Editar perfil com `ActionSheet` "Tirar foto", "Escolher da galeria", "Remover foto" (screens.md §13); recorte quadrado, redução para 128 px e compressão JPEG até 15 KB, com nova tentativa de qualidade menor e, se ainda passar, "Não foi possível usar esta imagem. Escolha outra." (FR-PRF-002); sem permissão, explicação e "Abrir ajustes"; falha ao gravar mantém a foto anterior. Regra do campo `photo`: texto iniciado por `data:image/jpeg;base64,` e até 20.503 caracteres com o prefixo (BR-PRF-002). `Avatar` com foto em todas as telas que já mostram o avatar (contatos e quem tem pedido pendente veem a foto; os demais, iniciais). Dependências `expo-image-picker` e `expo-image-manipulator` instaladas com `npx expo install` (AGENTS.md §13). Textos das permissões (Q-PRF-1 = A): a janela do sistema no Expo Go fica com o texto do Expo Go; a explicação e o "Abrir ajustes" do app em pt-BR; textos pt-BR das permissões de câmera e galeria configurados no projeto (`app.json`) para um build futuro.
- **Depende de:** STEP-PRF-01.
- **Agentes:** UI (revisão do avatar com foto e da tela; parte do STEP-DSG-09), DADOS (validação do campo e testes), MOB.
- **O que deve continuar funcionando:** RG; tudo do STEP-PRF-01; avatar de iniciais com cor fixa para quem não tem foto (BR-DSG-001, BR-DSG-002); rolagem das listas sem travar.
- **Pronto quando:** foto da câmera e da galeria salva e aparece no meu avatar e no dos contatos; remover volta às iniciais; foto que não cabe em 15 KB mostra a mensagem; permissão negada mostra "Abrir ajustes"; testes de regra aceitam `photo` de exatamente 20.503 caracteres e rejeitam 20.504, fora do formato e gravada por outro usuário; "Remover foto" só aparece com foto e não pede confirmação (BR-PRF-012); nome e foto juntos são duas gravações, e com a foto falhando o nome fica salvo e a mensagem de falha da foto aparece (BR-PRF-010); falha da foto mantém a foto anterior no perfil e a escolha pendente na tela (BR-PRF-011); sem resposta em 10 s mostra a variante do que mudou, e só com o nome o texto da BR-PRF-008 (BR-PRF-013); "Descartar alterações?" com o texto do que está pendente; `npx expo-doctor` sem problemas; testado no Android e no iOS (permissões de câmera e galeria nos dois).
- **Riscos e rollback:** download maior nas listas (cerca de 15 KB por contato, §8, risco aceito); limites de permissão do Expo Go no Android. Rollback padrão.

### STEP-PRF-03 — Perfil do contato

> **Concluído em 2026-12-18** (teste manual aprovado; ainda sem commit e sem PR nesta data). Ver §14.

- **Escopo:** tela Perfil do contato (screens.md §12), aberta ao tocar no avatar ou no nome no cabeçalho do chat, em "Ver perfil" no menu do chat e no toque longo em Contatos (os itens "Ver perfil" aparecem neste passo); avatar ampliado, nome, e-mail, "Enviar mensagem" e as ações "Remover contato" e "Bloquear {nome}", com as mesmas confirmações dos STEP-CON-01 e 02. Se não for mais contato: as ações somem e aparece "Vocês não são mais contatos.".
- **Depende de:** STEP-PRF-01 (nome do perfil público); STEP-CON-02 (ações de remover e bloquear). A foto ampliada aparece quando o STEP-PRF-02 estiver publicado.
- **Agentes:** UI (revisão; parte do STEP-DSG-09), MOB.
- **O que deve continuar funcionando:** RG; menu do chat e toque longo em Contatos com remover e bloquear; conversa somente leitura.
- **Pronto quando:** os três caminhos abrem a tela; remover e bloquear pela tela têm o mesmo resultado dos outros caminhos; numa conversa somente leitura, a tela mostra o nome do resumo, iniciais e "Vocês não são mais contatos." sem ações.
- **Riscos e rollback:** baixo; sem mudança de regra. Rollback = reverter o commit.

### STEP-PRF-04 — Perfil a partir de um pedido

> **Concluído em 2026-12-18** (teste manual aprovado; ainda sem commit e sem PR nesta data). Ver §14.

- **Escopo:** na aba Pedidos (Recebidos e Enviados), tocar em qualquer ponto da parte de cima do item (avatar, nome, e-mail ou data, Q25 = A) abre a tela de perfil da pessoa, reaproveitando a tela do STEP-PRF-03; ação "Ver perfil" para leitor de tela no item. Estados novos da tela (BR-PRF-015): pedido recebido com "Aceitar", "Recusar" e "Bloquear {nome}"; pedido enviado com "Cancelar pedido"; "Este pedido não está mais pendente." sem ações; depois de virar contato, a perda do contato mostra "Vocês não são mais contatos." (Q26 = A). Conteúdo: avatar ampliado, nome e e-mail (Q-PRF-4 = A). Ações com o mesmo código, confirmações e textos da aba Pedidos (BR-PRF-016); depois de aceitar, fica na tela, agora Perfil do contato (Q-PRF-7 = A); depois de recusar, cancelar ou bloquear, volta para Pedidos com o Snackbar (Q-PRF-8 = A).
- **Dados:** nenhuma mudança esperada. Leituras que o app já faz: `contactRequests/{eu}/{x}` e `sentRequests/{eu}/{x}` (nome e e-mail copiados) e `publicProfiles/{x}`, já legível por quem tem pedido pendente nos dois sentidos (regra publicada no STEP-PRF-01, W3). Ações: W4 (cancelar), W5 (recusar), W6 (aceitar), W9 (bloquear), sem mudança. DADOS confirma isso antes do desenvolvimento.
- **Depende de:** STEP-PRF-03 testado e com commit (Q-PRF-10 = B). O STEP-PRF-03 não muda.
- **Agentes:** DADOS (só confirmar que não há mudança), UI (estados de pedido na tela de perfil, área de toque e ação de acessibilidade no item; revisão visual feita dentro deste passo, criado depois do fechamento do STEP-DSG-09), MOB.
- **O que deve continuar funcionando:** RG; tudo do STEP-PRF-03 (três entradas do perfil do contato, remover e bloquear pela tela, "Vocês não são mais contatos."); aba Pedidos: aceitar, recusar, cancelar e bloquear pelo item, contadores "Recebidos (n)"/"Enviados (n)" (BR-REQ-010), badge da aba, "Este pedido não está mais pendente."; acessibilidade dos botões do item.
- **Pronto quando:**
  - tocar no avatar, no nome, no e-mail ou na data de um pedido recebido e de um enviado abre o perfil com avatar, nome e e-mail; tocar nos botões do item não abre o perfil; o leitor de tela abre pela ação "Ver perfil";
  - pedido recebido: "Aceitar" deixa a tela como Perfil do contato com "Agora você e {nome} são contatos."; "Recusar" e "Bloquear {nome}" voltam para Pedidos com "Pedido recusado." e "Você bloqueou {nome}.", e o pedido some dos dois lados (Q-REQ-2 = B, Q-CON-2 = B);
  - pedido enviado: "Cancelar pedido" volta para Pedidos com "Pedido cancelado." e o pedido some dos dois lados;
  - com a tela aberta: a pessoa aceita o meu pedido → Perfil do contato; a pessoa cancela, recusa ou me bloqueia → "Este pedido não está mais pendente.", sem ações, nome copiado e iniciais (sem foto); aceito pela tela e depois removido ou bloqueado com a tela aberta → "Vocês não são mais contatos." (Q26 = A);
  - ação num pedido que já mudou → "Este pedido não está mais pendente.";
  - sem internet: mesmas mensagens da aba Pedidos;
  - testes unitários da escolha de estado da BR-PRF-015 (os 4 casos, os dois textos do caso 4 e a troca ao vivo); testado no Android e no iOS.
- **Riscos e rollback:** a tela do perfil passa a ter mais estados (risco de regressão no STEP-PRF-03; testar os dois juntos); recusa e bloqueio retiram a permissão de ler o perfil público na hora, então a tela não pode depender dele depois da ação. Sem mudança de regra; rollback = reverter o commit.

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #10 aprovada. |
| 2026-12-10 | Q2 = B: sem Storage. A foto passa a ser opcional e compacta (Q22). O nome é lido de `publicProfiles`, sem propagação por servidor. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q22 = B (foto compacta de 128 px no banco); S-PRF-1 confirmada. Documento pronto. |
| 2026-12-10 | Revisão do modelo de dados: BA-1 = A (nome do membro copiado em `chatMembers`; foto só para contatos), BA-14 confirmado (sem acesso ao perfil público após remoção). Novas BR-PRF-005 e BR-PRF-006. |
| 2026-12-12 | Adicionada a §13 "Ordem de implementação" (fase 2): STEP-PRF-01 a 03; BR-PRF-006 fica com os grupos (fase 3). As seções seguintes foram renumeradas (14 e 15). Aberta a Q-PRF-1 (textos de permissão no Expo Go). Nenhuma regra de negócio foi alterada. |
| 2026-12-12 | **Q-PRF-1 = A** (resposta do usuário): aceito o texto do Expo Go na janela de permissão do sistema; explicação e "Abrir ajustes" do app em pt-BR; textos pt-BR das permissões configurados para um build futuro. §11 e STEP-PRF-02 ajustados; STEP-PRF-02 desbloqueado. |
| 2026-12-17 | Perguntas do design para o STEP-PRF-01 (design-refresh README §10, perguntas 16 e 17; screens.md §13.10), resposta do usuário: "1B 2A". **Q16 = B:** salvar o nome sem resposta em 10 s mostra "Não foi possível confirmar a alteração. Se a conexão voltar, o novo nome será salvo." e mantém a tela Editar perfil (sem internet detectada ao tocar continua "Sem conexão com a internet."). **Q17 = A:** a conversa somente leitura mostra sempre o nome do resumo com iniciais, mesmo com pedido pendente e perfil público legível. Aceitas pelo usuário, sem mudança, as suposições do design e dos dados: "Salvar" só com nome (sem espaços nas pontas) diferente do atual, ajuda "Altere o nome para salvar."; "Descartar alterações?" com "O novo nome não será salvo."; Snackbar "Perfil atualizado." na aba Conta; lista de bloqueados com o nome copiado; conta antiga com nome guardado inválido (vazio ou > 60) sem perfil público até salvar um nome válido. Novas BR-PRF-007, BR-PRF-008 e BR-PRF-009; ajustados FR-PRF-001, BR-PRF-005, §9 e STEP-PRF-01. |
| 2026-12-17 | **STEP-PRF-01 concluído** (PR #55, merge 26997e2; commit c1ba54b). **Dados:** regras de `publicProfiles/{uid}` (gravação só pelo dono; leitura pelo dono, pelos contatos nos dois lados e por quem tem pedido pendente nos dois sentidos, incluindo `sentRequests`, W3; nome de 1 a 60 caracteres, sem espaços nas pontas e igual a `users/{uid}/name`; `updatedAt` = hora do servidor; `photo` negada até o STEP-PRF-02; campos extras negados); cláusula simétrica em `users/$uid/name`; 25 novos testes de regra (198/198); esquemas Zod `PublicProfileSchema` e `EditProfileInputSchema`; gravações W1, W1b e W2 (sempre com o próprio índice de e-mail) documentadas em docs/data-model/write-sets.md. Regras publicadas no projeto Firebase real em 2026-12-17, com a confirmação do usuário, antes do merge do app (compatíveis com a versão anterior). **App:** tela Editar perfil (só o nome); linha "Editar perfil" e botão no `ProfileHeader`; nome do perfil público em Contatos, Conversas, Pedidos e no cabeçalho do chat, com a cópia como reserva (BR-PRF-003); conversa somente leitura sempre com o nome do resumo (BR-PRF-005); W1 no cadastro e em "Complete seu cadastro"; W1b ao entrar (protegida contra troca de conta e renomeação simultânea); nova tentativa única com o nome atualizado quando W11, W3 ou W6 recebem permissão negada. Verificações automáticas passando (typecheck, lint, 1393 testes unitários, regras 198/198, export Android/iOS); 6 achados da revisão de código corrigidos (3 importantes); teste manual aprovado pelo usuário ("pode fazer o commit esta a funcionar"). Nenhuma regra de negócio alterada. Limites conhecidos: o comportamento da tela é coberto só pelo teste manual; o desempenho com 20 contatos (risco do STEP-PRF-01) não foi medido por verificação automática. |
| 2026-12-18 | Perguntas do design para o STEP-PRF-02 (design-refresh README §10, perguntas 18 a 21; screens.md §13.11.8) e do modelo de dados (Q-DM-4, data-model README §12), resposta do usuário: "1B 2A 3B 4A 5B". **1 = B** (contra a recomendação do design): nome e foto alterados juntos são duas gravações separadas, cada uma com sua mensagem; o nome pode ficar salvo sem a foto. **2 = A:** após falha da foto, o perfil mantém a foto anterior e a tela mantém a foto escolhida, para tentar de novo com um toque. **3 = B:** o texto de tempo esgotado depende do que mudou; o do nome (Q16) fica igual; variantes para foto nova, remoção e nome + foto, com textos definidos pelo design. **4 = A:** "Remover foto" sem confirmação (vale só ao salvar; coberto por "Descartar alterações?"). **5 = B:** limite da BR-PRF-002 passa a 20.503 caracteres para o data URL inteiro, com o prefixo, para caber um JPEG de até 15 KB (15.360 bytes); corrigida a inconsistência 15 KB × 20.000 caracteres; a meta de compressão continua "até 15 KB". Aceitas sem mudança: "Remover foto" só com foto; aviso de permissão com "Abrir ajustes"; "Descartar alterações?" com texto conforme o pendente; o app pode baixar a foto de um contato só quando ela muda. Novas BR-PRF-010 a BR-PRF-014; ajustados glossário, FR-PRF-002, BR-PRF-002, §8, §9 e STEP-PRF-02. |
| 2026-12-18 | Pergunta do desenvolvimento no STEP-PRF-02, resposta do usuário: "A". Ao salvar só a foto, se a conta não tem perfil público e o nome guardado é inválido ou tem espaços nas pontas, nada é gravado e aparece a mensagem genérica "Não foi possível salvar a foto. Tente novamente." (sem texto próprio). Ajustados FR-PRF-002 e §9. |
| 2026-12-18 | **STEP-PRF-02 concluído** (ainda sem commit e sem PR nesta data). **Dados:** validação de `photo` nas regras (data URL JPEG, caracteres base64, até 20.503 caracteres, BR-PRF-002), publicada no projeto Firebase real em 2026-12-18 com a confirmação do usuário; gravações independentes W2f e W2f-c (salvar só a foto cria o perfil público com o nome guardado relido). **App:** "Alterar foto" com câmera, galeria e "Remover foto"; recorte quadrado, 128 px, JPEG até 15 KB com uma nova tentativa; permissões de câmera e galeria com "Abrir ajustes"; mensagens por resultado (BR-PRF-010 a 013); foto nos avatares de Contatos, Conversas, Pedidos, cabeçalho do chat e Conta; iniciais mantidas na conversa somente leitura, na lista de bloqueados e para usuários excluídos. Câmera ou galeria que não abre mostra o erro genérico "Ocorreu um erro inesperado. Tente novamente." (o design não tinha texto). Novas dependências `expo-image-picker` e `expo-image-manipulator` (e atualizações de patch de `expo` e `jest-expo`). Verificações automáticas passando (typecheck, lint, 1492 testes unitários, regras 213/213, expo-doctor, export Android/iOS); 6 achados da revisão de código corrigidos (3 importantes); teste manual aprovado pelo usuário ("ja testei pode abrir o pr das alterações"). Nenhuma regra de negócio alterada além da decisão "A" acima. Limites conhecidos: o comportamento da tela é coberto só pelo teste manual; cerca de 20 KB baixados por pessoa exibida a cada abertura do app (risco aceito, §8); a otimização opcional da BR-PRF-014 não foi implementada. |

| 2026-12-18 | **STEP-PRF-03 concluído** (ainda sem commit e sem PR nesta data). **Dados:** nenhuma mudança de dados nem de regras. **App:** nova tela Perfil do contato (`ContactProfile`, screens.md §12) com três entradas: cabeçalho do chat 1:1 (avatar ou nome), "Ver perfil" no menu "…" do chat e "Ver perfil" no toque longo em Contatos; remover e bloquear reaproveitam os hooks e as confirmações dos STEP-CON-01 e 02, sem texto novo; decisões do design 22A (fica no perfil depois de remover ou bloquear), 23A e 24A ("Vocês não são mais contatos." sem ações, também com pedido pendente e quando eu bloqueei); `stateOpacity.pressed` = 0,6 confirmado pelo design. Verificações automáticas passando (typecheck, lint, 1508/1508 testes unitários, 16 novos, regras 213/213, export Android/iOS); teste manual aprovado pelo usuário ("ja testei, pode abrir o PR das laterações"). Nenhuma regra de negócio alterada. Limites conhecidos: o comportamento da tela é coberto só pelo teste manual; o menu "…" do chat 1:1 agora aparece sempre (o caso de conta excluída, na fase 4, precisa escondê-lo). |
| 2026-12-18 | Novo pedido do usuário: "Preciso que ao clicar na imagem do pedido também abra o perfil da pessoa que está a tentar me adicionar." (antes aceito como proposta). Adicionados FR-PRF-004, BR-PRF-015, BR-PRF-016, linhas na §4 e §9 e o STEP-PRF-04 (provisório, bloqueado). Confirmado nas regras (`database.rules.json`, `publicProfiles` `.read`) que quem tem pedido pendente nos dois sentidos já lê o perfil público: sem mudança de dados esperada. Abertas as Q-PRF-2 a Q-PRF-10. Nenhuma regra existente alterada. |
| 2026-12-18 | Respostas do usuário: "2B 3B 4A 5A 6A 7A 8A 9A 10B". **Q-PRF-2 = B:** recebidos e enviados abrem o perfil. **Q-PRF-3 = B:** toque no avatar, no nome ou no e-mail; ação "Ver perfil" para leitor de tela. **Q-PRF-4 = A:** avatar, nome e e-mail, sem a data. **Q-PRF-5 = A:** recebido com Aceitar, Recusar e Bloquear. **Q-PRF-6 = A:** enviado só com Cancelar pedido. **Q-PRF-7 = A:** depois de aceitar, fica na tela, que vira Perfil do contato, com o Snackbar. **Q-PRF-8 = A:** depois de recusar, cancelar ou bloquear, volta para Pedidos com o Snackbar. **Q-PRF-9 = A:** pedido que deixa de estar pendente com a tela aberta mostra "Este pedido não está mais pendente.", sem ações, com nome copiado e iniciais. **Q-PRF-10 = B:** passo próprio, o STEP-PRF-04, depois do teste e do commit do STEP-PRF-03, que não muda. As quatro suposições (nome e e-mail copiados e iniciais como reserva; virar contato com a tela aberta leva ao Perfil do contato; sem internet, mensagens da aba Pedidos; ação num pedido já mudado mostra "Este pedido não está mais pendente.") foram mostradas ao usuário e **aceitas sem objeção** (não confirmadas de forma explícita). Atualizados FR-PRF-004, BR-PRF-015, BR-PRF-016, §4, §9, STEP-PRF-04 e §15; STEP-PRF-04 desbloqueado. |
| 2026-12-18 | Perguntas do design do STEP-PRF-04 (design-refresh README §10, Q25 e Q26; screens.md §12.11), resposta do usuário: "25A 26A". **Q25 = A:** a data do pedido ("há 2 dias") também abre o perfil; toda a parte de cima do item é uma área de toque só, e os botões do item mantêm a própria ação (amplia a Q-PRF-3 = B). **Q26 = A:** perfil aberto por Pedidos, pedido aceito e, depois, a pessoa deixa de ser contato com a tela aberta → "Vocês não são mais contatos." (como no STEP-PRF-03), não "Este pedido não está mais pendente.". Ajustados FR-PRF-004, BR-PRF-015 (texto do estado 4 conforme o último estado mostrado), §9 e STEP-PRF-04. IDs mantidos. |
| 2026-12-18 | **STEP-PRF-04 concluído** (ainda sem commit e sem PR nesta data). **Dados:** nenhuma mudança de dados nem de regras (confirmado pelo arquiteto de dados); 2 novos testes de regra no emulador (215/215). **App:** o perfil abre a partir de Pedidos, recebidos e enviados, pela parte de cima do item (avatar, nome, e-mail e data, Q25 = A) e pela ação de acessibilidade "Ver perfil"; recebido com "Aceitar", "Recusar" e "Bloquear {nome}"; enviado com "Cancelar pedido"; aceitar deixa a tela como Perfil do contato, com o Snackbar sem a ação "Conversar"; recusar, cancelar e bloquear voltam para Pedidos com o Snackbar acima da barra de abas; texto do estado sem ações conforme a Q26 = A (BR-PRF-015). Os hooks compartilhados (`useRequestActions`, `useBlockUser`, `useContactChange`, `useSnackbar`) ganharam opções opcionais, sem mudança no comportamento da lista. Verificações automáticas passando (typecheck, lint, 1536/1536 testes unitários, 28 novos, regras 215/215, export Android/iOS); teste manual aprovado pelo usuário ("pode fazer o commit ja testei"). Nenhuma regra de negócio alterada. Limites conhecidos: o comportamento da tela é coberto só pelo teste manual (sem React Native Testing Library); com fonte a 200%, "Aceitar" e "Recusar" ficam empilhados com a mesma largura, mas não ocupam a largura toda da coluna (pequeno desvio de screens.md §12.11.6); se um aceite confirmado nunca gerar o contato, a tela continua no estado de pedido recebido (muito improvável). |

## 15. Perguntas em aberto

Nenhuma. Q-PRF-1 respondida em 2026-12-12; Q-PRF-2 a Q-PRF-10 respondidas em 2026-12-18 (todas com a opção recomendada; ver §14).
