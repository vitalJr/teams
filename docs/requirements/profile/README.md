# Perfil: editar nome e foto

> Proposta aprovada: **#10**. Prefixo de IDs: `PRF`. Fase: **2**.
> Status: **pronto para design e desenvolvimento** (Q22 = B: foto compacta no banco).
> Ordem de implementação (fase 2) na §13. Q-PRF-1 respondida em 2026-12-12.
> **Restrição (Q2 = B):** sem Firebase Storage (exige o plano Blaze) e sem Cloud Functions. Só o app + as Security Rules.

## 1. Visão geral

**Problema.** Não dá para mudar o nome nem ter foto, e o nome é copiado em várias listas (lacunas G11 e G16).
**Objetivo.** O usuário edita o nome e uma foto compacta, e os contatos veem a versão atual.
**Sucesso.** Os contatos veem a alteração em até 5 s, se estiverem online.

## 2. Glossário

| Termo | Significado |
|---|---|
| Perfil público | Nome e foto que os contatos podem ver: `publicProfiles/{uid}`. |
| Foto compacta | Imagem quadrada de 128×128 px em JPEG, guardada como texto (base64) no próprio banco, com no máximo 15 KB. |

## 3. Usuários e permissões

- Só o dono altera o próprio perfil.
- Podem ler o perfil público (nome e foto): os contatos e quem tem pedido pendente com o usuário, nos dois sentidos (BR-PRF-005).
- Membros de grupos em comum que **não** são contatos veem só o nome, copiado na participação do grupo, e o avatar de iniciais (BR-PRF-006).

## 4. Escopo

**Inclui:** editar o nome; foto compacta; ver o perfil de um contato.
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
- Dado que a gravação falha, então vejo "Não foi possível salvar a foto. Tente novamente." e a foto anterior é mantida.

**FR-PRF-003 — Ver perfil de um contato**
- Dado um contato, quando toco no avatar ou no nome no cabeçalho do chat, então vejo o avatar ampliado, o nome, o e-mail e as ações "Remover contato" e "Bloquear".

## 7. Regras de negócio

- **BR-PRF-001.** O nome tem de 1 a 60 caracteres, sem espaços nas pontas (regras do cadastro).
- **BR-PRF-002.** A foto compacta tem 128×128 px, em JPEG, com no máximo 15 KB depois da compressão. Ela é guardada como texto iniciado por `data:image/jpeg;base64,`, e as regras rejeitam textos fora desse formato ou acima de 20.000 caracteres.
- **BR-PRF-003.** Nome e foto passam a ser lidos de `publicProfiles/{uid}` em todas as telas, e não mais das cópias. As cópias antigas de `name` em contatos, pedidos e conversas ficam apenas como reserva, caso o perfil público não carregue.
- **BR-PRF-005.** Ao remover um contato, cada um deixa de ler o perfil público do outro. A conversa somente leitura mostra sempre o nome guardado no resumo da conversa e o avatar de iniciais, mesmo quando há pedido pendente e o perfil público pode ser lido (Q17 = A, 2026-12-17). Exemplo: Ana remove Bruno → no chat antigo, Ana vê "Bruno" (nome da época) com iniciais "B", sem foto.
- **BR-PRF-006.** Em grupos, o nome de cada membro também fica copiado na participação do grupo (`chatMembers/{g}/{uid}/name`). A cópia é atualizada pelo próprio membro, na mesma operação em que ele edita o nome. A foto só aparece para quem é contato; os demais membros veem as iniciais.
- **BR-PRF-004.** Só o dono grava o próprio perfil público (garantido pelas regras).
- **BR-PRF-007.** Em Editar perfil, "Salvar" fica habilitado só quando o nome digitado, sem os espaços das pontas, é diferente do nome atual (comparação exata, com maiúsculas e minúsculas). Exemplos: atual "Ana" → "ana" habilita; " Ana " não habilita (2026-12-17).
- **BR-PRF-008.** Salvar o nome sem resposta em 10 s mostra "Não foi possível confirmar a alteração. Se a conexão voltar, o novo nome será salvo." e mantém a tela Editar perfil aberta (Q16 = B, 2026-12-17); a gravação pode ser concluída mais tarde, quando a conexão voltar. Sem internet já detectada ao tocar em "Salvar", a mensagem é "Sem conexão com a internet.". Exemplo: conexão cai logo após o toque → após 10 s, a mensagem de confirmação incerta; modo avião ligado antes do toque → "Sem conexão com a internet.".
- **BR-PRF-009.** Conta antiga cujo nome guardado em `users` é inválido (vazio ou com mais de 60 caracteres) não ganha perfil público na criação tardia; as telas usam as cópias do nome até o usuário salvar um nome válido em Editar perfil, que cria o perfil público (2026-12-17).

## 8. Dados

| Caminho | Campos |
|---|---|
| `publicProfiles/{uid}` (novo) | `name` (1–60), `photo` (texto base64, opcional, ≤ 20.000 caracteres), `updatedAt`. Lido pelas pessoas da seção 3. |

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
| STEP-PRF-02 | Foto compacta | FR-PRF-002, BR-PRF-002; fecha G16 (avatar com foto) | STEP-PRF-01 | UI, DADOS, MOB | A fazer |
| STEP-PRF-03 | Perfil do contato | FR-PRF-003 | STEP-PRF-01, STEP-CON-02 | UI, MOB | A fazer |
| (fase 3) | Nome copiado em grupos | BR-PRF-006 | STEP-GRP-03 em diante | — | Entregue com os grupos ([group-chats](../group-chats/README.md)) |
| (fase 4) | Perfil público apagado na exclusão | §9, linha "Exclusão de conta" | fase 4 | — | Entregue na fase 4 ([account-deletion](../account-deletion/README.md)) |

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

- **Escopo:** "Alterar foto" na tela Editar perfil com `ActionSheet` "Tirar foto", "Escolher da galeria", "Remover foto" (screens.md §13); recorte quadrado, redução para 128 px e compressão JPEG até 15 KB, com nova tentativa de qualidade menor e, se ainda passar, "Não foi possível usar esta imagem. Escolha outra." (FR-PRF-002); sem permissão, explicação e "Abrir ajustes"; falha ao gravar mantém a foto anterior. Regra do campo `photo`: texto iniciado por `data:image/jpeg;base64,` e até 20.000 caracteres (BR-PRF-002). `Avatar` com foto em todas as telas que já mostram o avatar (contatos e quem tem pedido pendente veem a foto; os demais, iniciais). Dependências `expo-image-picker` e `expo-image-manipulator` instaladas com `npx expo install` (AGENTS.md §13). Textos das permissões (Q-PRF-1 = A): a janela do sistema no Expo Go fica com o texto do Expo Go; a explicação e o "Abrir ajustes" do app em pt-BR; textos pt-BR das permissões de câmera e galeria configurados no projeto (`app.json`) para um build futuro.
- **Depende de:** STEP-PRF-01.
- **Agentes:** UI (revisão do avatar com foto e da tela; parte do STEP-DSG-09), DADOS (validação do campo e testes), MOB.
- **O que deve continuar funcionando:** RG; tudo do STEP-PRF-01; avatar de iniciais com cor fixa para quem não tem foto (BR-DSG-001, BR-DSG-002); rolagem das listas sem travar.
- **Pronto quando:** foto da câmera e da galeria salva e aparece no meu avatar e no dos contatos; remover volta às iniciais; foto que não cabe em 15 KB mostra a mensagem; permissão negada mostra "Abrir ajustes"; testes de regra rejeitam `photo` acima de 20.000 caracteres, fora do formato e gravada por outro usuário; `npx expo-doctor` sem problemas; testado no Android e no iOS (permissões de câmera e galeria nos dois).
- **Riscos e rollback:** download maior nas listas (cerca de 15 KB por contato, §8, risco aceito); limites de permissão do Expo Go no Android. Rollback padrão.

### STEP-PRF-03 — Perfil do contato

- **Escopo:** tela Perfil do contato (screens.md §12), aberta ao tocar no avatar ou no nome no cabeçalho do chat, em "Ver perfil" no menu do chat e no toque longo em Contatos (os itens "Ver perfil" aparecem neste passo); avatar ampliado, nome, e-mail, "Enviar mensagem" e as ações "Remover contato" e "Bloquear {nome}", com as mesmas confirmações dos STEP-CON-01 e 02. Se não for mais contato: as ações somem e aparece "Vocês não são mais contatos.".
- **Depende de:** STEP-PRF-01 (nome do perfil público); STEP-CON-02 (ações de remover e bloquear). A foto ampliada aparece quando o STEP-PRF-02 estiver publicado.
- **Agentes:** UI (revisão; parte do STEP-DSG-09), MOB.
- **O que deve continuar funcionando:** RG; menu do chat e toque longo em Contatos com remover e bloquear; conversa somente leitura.
- **Pronto quando:** os três caminhos abrem a tela; remover e bloquear pela tela têm o mesmo resultado dos outros caminhos; numa conversa somente leitura, a tela mostra o nome do resumo, iniciais e "Vocês não são mais contatos." sem ações.
- **Riscos e rollback:** baixo; sem mudança de regra. Rollback = reverter o commit.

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
| 2026-12-17 | **STEP-PRF-01 concluído** (ainda sem commit e sem PR nesta data). **Dados:** regras de `publicProfiles/{uid}` (gravação só pelo dono; leitura pelo dono, pelos contatos nos dois lados e por quem tem pedido pendente nos dois sentidos, incluindo `sentRequests`, W3; nome de 1 a 60 caracteres, sem espaços nas pontas e igual a `users/{uid}/name`; `updatedAt` = hora do servidor; `photo` negada até o STEP-PRF-02; campos extras negados); cláusula simétrica em `users/$uid/name`; 25 novos testes de regra (198/198); esquemas Zod `PublicProfileSchema` e `EditProfileInputSchema`; gravações W1, W1b e W2 (sempre com o próprio índice de e-mail) documentadas em docs/data-model/write-sets.md. Regras publicadas no projeto Firebase real em 2026-12-17, com a confirmação do usuário, antes do merge do app (compatíveis com a versão anterior). **App:** tela Editar perfil (só o nome); linha "Editar perfil" e botão no `ProfileHeader`; nome do perfil público em Contatos, Conversas, Pedidos e no cabeçalho do chat, com a cópia como reserva (BR-PRF-003); conversa somente leitura sempre com o nome do resumo (BR-PRF-005); W1 no cadastro e em "Complete seu cadastro"; W1b ao entrar (protegida contra troca de conta e renomeação simultânea); nova tentativa única com o nome atualizado quando W11, W3 ou W6 recebem permissão negada. Verificações automáticas passando (typecheck, lint, 1393 testes unitários, regras 198/198, export Android/iOS); 6 achados da revisão de código corrigidos (3 importantes); teste manual aprovado pelo usuário ("pode fazer o commit esta a funcionar"). Nenhuma regra de negócio alterada. Limites conhecidos: o comportamento da tela é coberto só pelo teste manual; o desempenho com 20 contatos (risco do STEP-PRF-01) não foi medido por verificação automática. |

## 15. Perguntas em aberto

Nenhuma. A Q-PRF-1 foi respondida em 2026-12-12 (A: aceitar o texto do Expo Go na janela do sistema).
