# Teams — índice de requisitos

> Atualizado em 2026-12-18. Responsável: `business-analyst-senior`.
> **Status: fases 1 e 2 concluídas. Fase 3 em planejamento parcial (§4.3): imagens (ATT) priorizadas pelo usuário em 2026-12-18; seletor de emojis cancelado no mesmo dia. STEP-ATT-01 concluído em 2026-12-18 (commit aprovado pelo usuário sem o teste manual no aparelho; o teste manual fica para depois do STEP-ATT-02); STEP-ATT-02 e 03 prontos para desenvolvimento.**

## 1. Contexto e restrições

- **Finalidade (Q1 = A):** projeto de **portfólio/estudo**. Não será publicado nas lojas.
- **Orçamento (Q2 = B):** **custo zero**. Só o plano gratuito Spark do Firebase (Auth + Realtime Database). Sem Cloud Functions, sem Cloud Storage, sem nenhum serviço pago (inclusive a conta paga da Apple).
- **Plataforma (Q3 = B):** o app continua rodando no **Expo Go** (iOS e Android), sem build nativo.

**Consequências para todos os documentos:**
- Toda regra de negócio é aplicada pelo **app** e garantida pelas **Security Rules**. Não há processo no servidor nem tarefa agendada.
- Prazos (expiração de pedidos e intervalo após recusa, ambos adiados em 2026-12-14; edição de mensagens) são verificados pelas regras com o horário do servidor (`now`). Dados vencidos são limpos de forma "tardia", pelo app do dono, quando ele os encontra.
- Fotos e imagens ficam no Realtime Database, comprimidas, com limites de tamanho validados pelas regras.
- Limites do plano Spark que guiaram os tamanhos: 1 GB armazenado, 10 GB/mês de download e 100 conexões simultâneas.

## 2. Como está organizado

Cada funcionalidade tem seu documento em `docs/requirements/<funcionalidade>/README.md`. Os documentos das fases 1 e 2 têm 15 seções, com a §13 "Ordem de implementação"; os das fases 3 e 4 ainda têm 14 e ganham essa seção quando forem planejados (já tem: attachments).
Os IDs têm prefixo por funcionalidade (por exemplo, `FR-REQ-003`, `BR-DEL-002`), para serem citados por design e desenvolvimento.
A linha de base do comportamento atual está em [`current/`](current/README.md) (as-is).

## 3. Lacunas da versão atual

| ID | Lacuna | Tratada em |
|---|---|---|
| G1 | Não existe exclusão de conta | DEL |
| G2 | Adicionar contato revela se o e-mail está cadastrado | REQ (mantido de propósito, Q4 = B) |
| G3 | Pedidos insistentes sem limite; não existe bloqueio | CON (bloqueio); a parte de REQ (intervalo após recusa) foi adiada em 2026-12-14 |
| G4 | O pedido cruzado só é bloqueado na tela, não no banco | SEC |
| G5 | Um contato pode gravar texto e data falsos no meu resumo de conversa | SEC |
| G6 | Uma conta sem perfil fica sem saída | SEC |
| G7 | Senha fraca, e-mail não verificado, sem troca de senha | ACS |
| G8 | Quem enviou um pedido não vê nem cancela | REQ |
| G9 | Não dá para remover nem bloquear contato | CON |
| G10 | Não dá para editar ou apagar mensagens, nem arquivar conversas | MSG |
| G11 | Não dá para editar o perfil | PRF |
| G12 | Só as últimas 100 mensagens aparecem | HIS |
| G13 | Sem notificações, não lidas e horários | UNR, PSH |
| G14 | Envio travado quando está sem internet | DLV |
| G15 | Sem busca; pedidos sem ordem | SRC, UNR |
| G16 | Sem avatar, sem confirmação ao sair, visual a renovar | DSG, ACS, PRF |

## 4. Plano de fases e status

| Fase | Prop. | Funcionalidade | Documento | Status |
|---|---|---|---|---|
| 1 | #16 (estrutura) | `conversations` com chave `chatId`; `chats`/`chatMembers` só para grupos; sem migração (dados de chat apagados na publicação, D-WIPE) | [group-chats](group-chats/README.md) §8 e [data-model](../data-model/README.md) | Pronto |
| 1 | #4 | Reforço de segurança | [security-hardening](security-hardening/README.md) | Pronto |
| 1 | #11 | Renovação de design (pode começar já) | [design-refresh](design-refresh/README.md) | Pronto |
| 1 | #5 | Não lidas, horários, badges | [unread-and-timestamps](unread-and-timestamps/README.md) | Pronto |
| 1 | #7 | Status de envio | [message-delivery-status](message-delivery-status/README.md) | Pronto |
| 1 | #8 | Histórico completo | [message-history](message-history/README.md) | Pronto |
| 1 | #12 | Busca | [search](search/README.md) | Pronto |
| 2 | #2 | Pedidos de contato | [contact-requests](contact-requests/README.md) | Pronto |
| 2 | #3 | Remover e bloquear | [contact-management](contact-management/README.md) | Pronto |
| 2 | #9 | Conta mais segura + Minha conta | [account-security](account-security/README.md) | Pronto |
| 2 | #10 | Perfil (nome + foto compacta) | [profile](profile/README.md) | Pronto |
| 3 | #16 | Conversas em grupo | [group-chats](group-chats/README.md) | Pronto |
| 3 | #13 | Online, digitando, lida | [presence-and-read-receipts](presence-and-read-receipts/README.md) | Pronto |
| 3 | #14 | Editar/apagar mensagens, arquivar | [message-and-conversation-management](message-and-conversation-management/README.md) | Pronto |
| 3 | #6 | Notificações dentro do app (reduzida) | [push-notifications](push-notifications/README.md) | Pronto |
| 3 | #15 | Imagens comprimidas (reduzida) | [attachments](attachments/README.md) | STEP-ATT-01 concluído; STEP-ATT-02 e 03 prontos |
| 3 | novo (2026-12-18) | Seletor de emojis no chat, como no WhatsApp | [emoji-picker](emoji-picker/README.md) | **Cancelado** em 2026-12-18 (emojis já vêm do teclado do aparelho; achados em L-DLV-4) |
| 4 | #1 | Exclusão de conta | [account-deletion](account-deletion/README.md) | Pronto |

**Por que esta ordem:**
- **Fase 1 — chat do dia a dia.** É o que mais aparece para quem avalia o portfólio. A estrutura de dados de grupos vem primeiro porque não lidas, presença e edição dependem da chave das conversas.
- **Fase 2 — contatos, conta e perfil.** A tela Minha conta (ACS) reúne perfil, bloqueados e, mais tarde, a exclusão.
- **Fase 3 — recursos avançados.**
- **Fase 4 — exclusão de conta.** Depende de pedidos, contatos, grupos e perfil, porque precisa limpar todos eles.

**O que ficou fora do escopo por custo:** push com o app fechado (iOS e Android); foto de perfil em alta resolução; anexos que não sejam imagem (documentos, áudio, vídeo); prazo de 30 dias para desistir da exclusão.

### 4.1 Ordem de implementação da fase 1

Cada documento da fase 1 tem a §13 "Ordem de implementação", com os passos `STEP-<PREFIXO>-NN` em detalhe (escopo, dependências, agentes, o que deve continuar funcionando, como verificar, rollback). Esta seção mostra a ordem **entre** as funcionalidades. Cada passo deixa o app funcionando e pode ser publicado sozinho; regras do banco e app do mesmo passo são publicados juntos.

**Agentes:** BA = `business-analyst-senior` · DADOS = `data-architect-nosql-senior` · UI = `ui-designer-senior` · MOB = `dev-mobile-senior`. **DM-n** = passo n do [data-model §11](../data-model/README.md).

| Onda | Passos (paralelos dentro da onda) | Depende de | Dados (DM) |
|---|---|---|---|
| 0 — concluída | STEP-DSG-01 a STEP-DSG-07 (design-refresh) | — | — |
| 1 | **STEP-GRP-01** (fundação) · STEP-SRC-01 · STEP-UNR-03 | onda 0 | DM-0, DM-1 |
| 2 | STEP-SEC-01 · STEP-SEC-02 · STEP-SEC-03 | STEP-GRP-01 | DM-2, DM-3 |
| 3 | **STEP-GRP-02** · STEP-HIS-01 | STEP-SEC-03 (e STEP-GRP-01) | DM-4 |
| 4 | STEP-UNR-01 · STEP-UNR-02 · STEP-DLV-01 · STEP-SRC-02 · STEP-HIS-02 | STEP-GRP-02 (UNR, DLV, SRC-02 também STEP-SRC-01); STEP-HIS-01 (HIS-02) | — |
| 5 | STEP-DLV-02 | STEP-DLV-01 | — |
| 6 | STEP-DLV-03 · STEP-SRC-03 | STEP-DLV-02 (DLV-03); STEP-SRC-02 e STEP-HIS-01 (SRC-03) | — |
| — | STEP-DSG-08 (sem entrega isolada: concluído quando os passos de UNR, DLV, HIS e SRC estiverem prontos) | ondas 1–6 | — |

> **Situação em 2026-12-11:** ondas 1 a 6 concluídas (último passo: STEP-SRC-03). A fase 1 está completa, faltando só a verificação visual do STEP-DSG-08 (design-refresh, ainda "A fazer").

```
GRP-01 ─┬─ SEC-01
        ├─ SEC-02
        └─ SEC-03 ─┬─ GRP-02 ─┬─ UNR-01 ── UNR-02
                   │          ├─ DLV-01 ── DLV-02 ── DLV-03
                   │          └─ SRC-02 (+ SRC-01)
                   └─ HIS-01 ── HIS-02
Independentes, a qualquer momento: SRC-01, UNR-03
```

**Ordem sequencial recomendada** (um passo por vez, para quem trabalha sozinho): GRP-01 → SEC-01 → SEC-03 → GRP-02 → SEC-02 → UNR-01 → UNR-02 → UNR-03 → DLV-01 → DLV-02 → DLV-03 → HIS-01 → HIS-02 → SRC-01 → SRC-02 → SRC-03. Motivo: primeiro as regras do banco que fecham as falhas de segurança (G4, G5) e a nova chave das conversas, que todos os outros passos usam; depois o que é mais visível no chat do dia a dia.

**Cuidados no paralelismo:** passos da mesma onda podem tocar os mesmos arquivos (`database.rules.json` e `rules-tests/` nos passos SEC; `ConversationsTab` em UNR-01, UNR-02 e SRC-02; `ChatScreen` em DLV-01 e HIS-02). Nesses casos, fazer em sequência ou combinar a ordem dos merges.

**Regressão em todo passo (RG):** entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair, no Android e no iOS, mais o que cada passo lista em "O que deve continuar funcionando".

**Comportamento aceito na publicação do STEP-GRP-02 (D-WIPE, substitui a abordagem da BA-13):** os dados de chat do projeto Firebase real são apagados e o app recomeça do zero; a aba Conversas começa vazia para todos. Não há limpeza tardia nem tratamento de resumos no formato antigo. Alcance confirmado pelo usuário em 2026-12-11: são apagados **`conversations` e `messages`** (o histórico anterior deixa de existir). Usuários, índice de e-mails, contatos e pedidos não são afetados.

**Passos das fases 3 e 4:** a fase 3 está sendo planejada por partes (§4.3: imagens primeiro). Os demais passos (STEP-GRP-03 em diante, PRS, MSG, PSH e STEP-DSG-10 a 12) e a fase 4 serão definidos depois. A fase 2 está na §4.2.

### 4.2 Ordem de implementação da fase 2

Cada documento da fase 2 tem a §13 com os passos em detalhe: [contact-requests](contact-requests/README.md#13-ordem-de-implementação) (REQ), [contact-management](contact-management/README.md#13-ordem-de-implementação) (CON), [account-security](account-security/README.md#13-ordem-de-implementação) (ACS), [profile](profile/README.md#13-ordem-de-implementação) (PRF) e o STEP-DSG-09 em [design-refresh](design-refresh/README.md#13-ordem-de-implementação). Mesmas regras da §4.1: cada passo deixa o app funcionando e pode ser publicado sozinho; regras do banco e app do mesmo passo são publicados juntos. Pré-requisito: fase 1 concluída (o STEP-DSG-08 não bloqueia a fase 2).

**Simplificação de 2026-12-14 (decisão do usuário):** a expiração de 30 dias e o intervalo de 7 dias após recusa saíram da fase 2. O STEP-REQ-01 fica sem expiração e o STEP-REQ-02 passa a ser o passo adiado (backlog), com esse trabalho. Na mesma data: Q-REQ-2 = B (recusar apaga o pedido dos dois lados; o remetente pode reenviar na hora), Q-REQ-3 = A (some em silêncio) e Q-CON-2 = B (bloquear também apaga o pedido do bloqueado, como uma recusa). A fase 2 tem **10 passos** (mais o STEP-DSG-09): 10 concluídos (STEP-ACS-01, PR #45; STEP-REQ-01, PR #47; STEP-CON-01, 2026-12-14; STEP-CON-02, STEP-CON-03, STEP-ACS-02, STEP-ACS-03 e STEP-PRF-01, 2026-12-17; STEP-PRF-02 e STEP-PRF-03, 2026-12-18): os **10 concluídos**. Em 2026-12-18 entrou o STEP-PRF-04 (perfil a partir de um pedido, FR-PRF-004), concluído na mesma data: a fase 2 tem **11 passos, os 11 concluídos**.

| Onda | Passos (paralelos dentro da onda) | Depende de | Dados (DM) |
|---|---|---|---|
| 7 | ~~STEP-ACS-01~~ (concluído) · ~~STEP-REQ-01~~ (concluído) · ~~STEP-CON-01~~ (concluído) | fase 1 | DM-7 (só `sentRequests`, sem expiração) |
| 8 | ~~STEP-ACS-02~~ (concluído) · ~~STEP-ACS-03~~ (concluído) · ~~STEP-PRF-01~~ (concluído) · ~~STEP-CON-02~~ (concluído) | STEP-ACS-01 (ACS-02, ACS-03, PRF-01); STEP-CON-01 e STEP-REQ-01 (CON-02) | DM-6, DM-8 |
| 9 | ~~STEP-PRF-02~~ (concluído) · ~~STEP-CON-03~~ (concluído) · ~~STEP-PRF-03~~ (concluído) | STEP-PRF-01 (PRF-02); STEP-CON-02 (CON-03); STEP-CON-02 e STEP-PRF-01 (PRF-03) | — |
| 10 | ~~STEP-PRF-04~~ (concluído; perfil a partir de um pedido, FR-PRF-004) | STEP-PRF-03 | — (sem mudança de dados) |
| — | ~~STEP-DSG-09~~ (concluído em 2026-12-18 com os 10 passos originais de ACS, REQ, CON e PRF; o STEP-PRF-04, criado depois, faz a própria revisão visual e não reabre o DSG-09) | ondas 7–9 | — |
| backlog | STEP-REQ-02 (expiração e intervalo após recusa, **adiado**) | STEP-REQ-01, STEP-CON-02 | `declinedRequests` e regras de prazo |

Ficam para outras fases: FR-CON-004 "conta excluída", o perfil público apagado e o pedido de quem excluiu a conta (fase 4); BR-PRF-006, nome copiado em grupos (fase 3); presença offline ao sair, parte da BR-ACS-005 (fase 3). Sem fase definida: STEP-REQ-02.

```
ACS-01 (concluído) ─┬─ ACS-02 (concluído)
                    ├─ ACS-03 (concluído)
                    └─ PRF-01 (concluído) ─┬─ PRF-02 (concluído)
                                           └─ PRF-03 (concluído; também depende de CON-02) ── PRF-04 (concluído)
REQ-01 ─┐
CON-01 ─┴─ CON-02 ── CON-03   (REQ-01, CON-01, CON-02 e CON-03 concluídos)
Backlog: REQ-02 (depois de REQ-01 e CON-02)
```

**Ordem sequencial recomendada** (um passo por vez, para quem trabalha sozinho): ~~ACS-01~~ → ~~REQ-01~~ → ~~CON-01~~ → ~~CON-02~~ → ~~CON-03~~ → ~~ACS-02~~ → ~~ACS-03~~ → ~~PRF-01~~ → ~~PRF-02~~ → ~~PRF-03~~ → ~~PRF-04~~ (**fase 2 concluída**, 11/11; PRF-04 adicionado em 2026-12-18, depois do teste e do commit do PRF-03, Q-PRF-10 = B). Motivo: primeiro as regras do banco de pedidos e contatos (G8, G9 e, pelo bloqueio, G3), na ordem em que uma depende da outra; depois o que só usa o Firebase Auth (ACS-02, ACS-03); por último o perfil, a maior mudança de telas, cujo PRF-03 precisa de remover e bloquear prontos. Até o PRF-01, "Enviados" mostra só o e-mail, como permite a FR-REQ-002.

**Cuidados no paralelismo:** passos da mesma onda tocam os mesmos arquivos:
- `database.rules.json` e `rules-tests/`: REQ-01, CON-02 e PRF-01 (e testes no CON-01). CON-02 e PRF-01 estão na mesma onda: fazer em sequência. A cláusula do `sentRequests` na leitura de `publicProfiles` fica com quem vier depois entre REQ-01 e PRF-01.
- Aba Conta (`AccountTab`): ACS-02, ACS-03, PRF-01 e CON-02.
- Aba Pedidos e `contacts.service.ts`: REQ-01 e CON-02.
- `ChatScreen` e `ContactsTab`: CON-01, CON-02, CON-03, PRF-01 (nomes) e PRF-03. `ConversationsTab`: ACS-02 (aviso) e PRF-01 (nomes).
- `RootNavigator` e `navigation/types.ts`: ACS-03, PRF-01, CON-02, CON-03 e PRF-03.
- `auth.schema.ts` e `lib/errors.ts`: ACS-03 e CON-02 (mensagem neutra do pedido).

Nesses casos, fazer em sequência ou combinar a ordem dos merges.

**Regressão em todo passo (RG):** a mesma da §4.1, mais o que cada passo lista em "O que deve continuar funcionando".

**Publicação do STEP-REQ-01 (Q-REQ-1 = A, mantida em 2026-12-14):** os pedidos pendentes (`contactRequests`) do projeto Firebase real são apagados na publicação, como na D-WIPE. Sem expiração, um pedido antigo sem `sentRequests` travaria o reenvio para sempre, então a limpeza continua necessária. Usuários, índice de e-mails, contatos, conversas e mensagens não são afetados.

### 4.3 Ordem de implementação da fase 3 (parcial)

Pedido do usuário em 2026-12-18: "Gostaria de envio de emojis nas mensagens e gostaria tambem de envio de imagens". Imagens ([attachments](attachments/README.md#13-ordem-de-implementação)) vêm antes do restante da fase 3. O seletor de emojis foi cancelado no mesmo dia ("ja é possivel enviar pelo teclado do aparelho pode cancelar esta feature"; registro em [emoji-picker](emoji-picker/README.md)). Mesmas regras da §4.1. Pré-requisito: fase 2 concluída.

| Onda | Passos (paralelos dentro da onda) | Depende de | Dados (DM) |
|---|---|---|---|
| 11 | ~~STEP-ATT-01~~ (concluído em 2026-12-18; commit aprovado pelo usuário sem o teste manual no aparelho; o teste manual fica para depois do STEP-ATT-02) | fase 2 | DM-12 (publicado em `teams-fc3ac`) |
| 12 | STEP-ATT-02 (enviar imagem) · STEP-ATT-03 (salvar no aparelho) | STEP-ATT-01 | — |

```
ATT-01 (concluído) ─┬─ ATT-02
                    └─ ATT-03
```

**Ordem sequencial recomendada:** ~~ATT-01~~ → ATT-02 → ATT-03. Motivo: o ATT-01 deixa quem recebe pronto antes de alguém enviar; o ATT-03 é independente do ATT-02.

**Cuidados no paralelismo:** ATT-02 e ATT-03 tocam o `ImageViewer`/`ImageBubble` criados no ATT-01; `MessageComposer`/`ChatFooter`, `chat.service.ts` e outbox só no ATT-02. Combinar a ordem dos merges.

**Dependências com o restante da fase 3 (ainda sem passos):**
- MSG "apagar para todos" precisa apagar também `attachments` (BR-ATT-004): vem depois do STEP-ATT-01.
- Grupos precisam estender o envio de imagem (W13) para até 20 membros: o passo de mensagens em grupo vem depois do STEP-ATT-02, ou o inclui.
- Avisos dentro do app (PSH) mostram "Foto" ou a legenda: depois do STEP-ATT-01.
- O planejamento desses itens pode ficar para depois sem mudar a ordem acima.

## 5. Funcionalidades reduzidas pelo custo zero

| Prop. | Como ficou |
|---|---|
| #6 PSH | Só avisos dentro do app (faixa no topo), no Expo Go. Sem push. |
| #10 PRF | Nome lido de `publicProfiles`; foto compacta de 128 px / até 15 KB no banco. |
| #15 ATT | Só imagens: completa até 1024 px / 150 KB num caminho separado, baixada ao tocar; miniatura de 4 KB na mensagem. |
| #1 DEL | Exclusão feita pelo app numa única operação + marcador `deletedUsers` + limpeza tardia. Sempre imediata. |
| #2 REQ | Expiração (30 dias) e intervalo após recusa (7 dias) verificados pelas regras; limpeza tardia. **Adiados em 2026-12-14** (STEP-REQ-02, backlog). |

## 6. Modelo de dados

A **fonte da verdade técnica** é [`docs/data-model/`](../data-model/README.md), do `data-architect-nosql-senior`: caminhos, tipos, Security Rules, escritas atômicas e testes. Os documentos de requisitos citam caminhos e campos só para explicar regras de negócio. Em caso de divergência técnica, vale o `data-model`; divergência de regra de negócio volta para a analista.

Pontos do modelo com efeito de negócio, decididos na revisão de 2026-12-10:

| Tema | Decisão | Regras |
|---|---|---|
| Conversas 1:1 | Sem nós em `chats`/`chatMembers`; a participação é implícita no `chatId`. Remover o contato não tira o acesso ao histórico. | BA-12, BR-CON-001 |
| Migração | Nenhuma. Os dados de chat do projeto real são apagados na publicação do STEP-GRP-02 e o app recomeça do zero; sem limpeza tardia. Apagados `conversations` e `messages` (confirmado em 2026-12-11). | BA-13, D-WIPE |
| Nomes em grupos | O nome do membro fica copiado em `chatMembers`; a foto só aparece para contatos. | BA-1, BR-PRF-006 |
| Limites de grupo | 3–20 membros e "sempre um administrador" aplicados pelo app. | BA-2, BA-3, BR-GRP-010 |
| Bloqueio e pedidos | Bloquear apaga o pedido do bloqueado dos "Enviados" dele, como uma recusa (BA-7 substituída pela Q-CON-2 = B em 2026-12-14). | BR-CON-007 |
| Retenção | Mensagens e imagens mantidas enquanto o projeto existir. | BA-8, BR-DEL-010 |
| Imagens | 1024 px / 150 KB (≈ 4.900 imagens em 1 GB). | BA-9, BR-ATT-002 |
| Edição | Só mensagens de texto. | BA-10, BR-MSG-007 |
| Rótulos | "Foto", "Mensagem apagada" e avisos de sistema não ficam no banco. | BA-5, BR-SEC-001a |
| Leitura | `lastReadAt` só em `chatReads`; arquivamento por data (`archivedAt`). | BA-6, BA-11 |

## 7. Perguntas em aberto

As perguntas do STEP-DLV-03 e do STEP-SRC-03 foram respondidas em 2026-12-11 (seção 9). Q-DLV-9 e Q-DLV-10 (conflito do STEP-DLV-02) também foram respondidas em 2026-12-11.

As quatro perguntas do planejamento da fase 2 (Q-REQ-1, Q-PRF-1, Q-CON-1, Q-ACS-1) foram respondidas em 2026-12-12 (seção 9).

As perguntas abertas em 2026-12-14 (Q-REQ-2, Q-REQ-3, Q-CON-2) foram respondidas no mesmo dia (seção 9).

As perguntas do STEP-CON-02 abertas em 2026-12-17 (Q-CON-3, Q-CON-4, Q-CON-5) foram respondidas no mesmo dia (seção 9).

As perguntas das imagens (Q-ATT-1, Q-ATT-2) foram respondidas em 2026-12-18 e as suposições S-ATT-2 a S-ATT-5 aceitas sem objeção ([attachments §14](attachments/README.md#14-registro-de-decisões)). As do seletor de emojis foram retiradas com o cancelamento. **Nenhuma em aberto.**

## 8. Suposições (todas confirmadas em 2026-12-10, Q16 = A)

| ID | Suposição |
|---|---|
| S-SEC-1 | Limite de pedidos por dia fica fora do escopo (o abuso é tratado por bloqueio e intervalo após recusa; o intervalo está adiado desde 2026-12-14, então na fase 2 só o bloqueio). |
| S-ACS-1 | Senha mínima de 8 caracteres, sem exigir tipos de caractere. |
| S-ACS-2 | Usuários antigos não são obrigados a trocar a senha. |
| S-REQ-1 | Cancelar um pedido não avisa o destinatário. |
| S-CON-1 | O bloqueado não é avisado de forma alguma, mas pode perceber o bloqueio ao tentar reenviar um pedido (reescrita em 2026-12-14, Q-CON-2 = B). |
| S-CON-2 | Denúncia fica fora do escopo. |
| S-UNR-1 | Datas: "14:05" / "Ontem" / dia da semana / "05/11/2026". |
| S-UNR-2 | O badge de Conversas conta conversas, não mensagens. |
| S-DLV-1 | Mensagens pendentes se perdem se o app for fechado antes de enviar. |
| S-DLV-2 | Tempo-limite de 15 s para marcar "falhou". |
| S-HIS-1 | Página de 50 mensagens. |
| S-SRC-1 | A busca não inclui o conteúdo das mensagens. |
| S-DSG-1 | O tema segue o do aparelho, sem opção no app. |
| S-PRF-1 | Foto compacta de 128 px, até 15 KB. |
| S-PSH-2 | A faixa do aviso no app dura 4 s. |
| S-PRS-1 | A privacidade de presença e leitura é recíproca e vem ligada por padrão. |
| S-PRS-2 | Em grupo, ✓✓ só quando todos leram. |
| S-MSG-1 | Editar em até 15 min; apagar para todos em até 60 min. |
| S-MSG-2 | "Apagar para todos" remove o texto do banco (exceção à Q8, por ação do autor). |
| S-ATT-1 | Imagem completa de até 150 KB / 1024 px; miniatura de até 4 KB (alterada pela BA-9). |
| S-ATT-2 a S-ATT-5 | Prazo de 15 s para imagem; sem edição na prévia; imagem baixada só na memória; legenda na busca. **Aceitas sem objeção em 2026-12-18** ([attachments §12](attachments/README.md#12-suposições)). |

Retiradas: S-DEL-1 e S-DEL-2 (o app não será publicado) e S-PSH-1 (push fora do escopo).

## 9. Registro de decisões

| Data | Pergunta / tema | Decisão |
|---|---|---|
| 2026-12-10 | Propostas #1–#16 | Todas aprovadas pelo usuário. |
| 2026-12-10 | 14 propostas de design do `ui-designer-senior` | Todas aprovadas. |
| 2026-12-10 | Q8 — mensagens após exclusão de conta | "Após excluir uma conta as mensagens devem ser mantidas em histórico do firebase, mas o usuário não tem mais acesso, a não ser que tenha salvado backup." |
| 2026-12-10 | Q10 — marca, cor, logo, tema escuro | Delegado ao `ui-designer-senior`. |
| 2026-12-10 | Q1, Q2 — finalidade e orçamento | "O app é para portfólio. Não quero gastar dinheiro com a aplicação no momento, é apenas para estudos." Q1 = A, Q2 = B. Q14 encerrada (só exclusão imediata). |
| 2026-12-10 | Respostas finais ("confirmo tudo") | Q3 = B (só avisos no app, Expo Go) · Q4 = B (manter a mensagem "não cadastrado") · Q5 = A (7 dias após recusa) · Q6 = A (recusa não avisada; expiração em 30 dias) · Q7 = A (remove dos dois lados, histórico somente leitura) · Q9 = B (verificação de e-mail como aviso) · Q11 = A (estrutura de grupos na fase 1) · Q12 = A (Baixar meus dados) · Q13 = A ("Usuário excluído") · Q15 = A (e-mail livre para conta nova) · Q16 = A (suposições confirmadas) · Q17 = A (20 membros) · Q18 = A (criador administrador) · Q19 = A (só contatos) · Q20 = A (só mensagens a partir da entrada) · Q21 = A (imagens comprimidas no banco) · Q22 = B (foto compacta). |
| 2026-12-10 | Questões do design (rodada 1), decididas pela analista | (1) atalho "Enviar pedido" na conversa somente leitura, com e-mail preenchido e sem revelar bloqueio (FR-CON-004); (2) `image.width`/`image.height` obrigatórios em mensagens de imagem (BR-ATT-006); (3) só administradores renomeiam o grupo (FR-GRP-006, BR-GRP-008); (4) grupos sem foto, avatar com iniciais; o campo `chats/{chatId}/photo` foi retirado (BR-GRP-009, BR-DSG-005); (5) "Enviados (n)" e "Recebidos (n)" contam só pendentes não vencidos (BR-REQ-010). Sem novas perguntas ao usuário. |
| 2026-12-10 | Revisão do modelo de dados (BA-1 a BA-18), decidida pela analista | BA-1 = A (nome em `chatMembers`, foto só para contatos) · BA-2 = A (limites de grupo no app) · BA-3 = A (segunda remoção simultânea falha; promoção pelo app) · BA-7 = A (bloqueio não altera os "Enviados" do bloqueado) · BA-8 = A (retenção enquanto o projeto existir) · BA-9 = B (imagens 1024 px / 150 KB; altera S-ATT-1, justificado pela Q2) · BA-10 = A (só texto é editável) · BA-13 = A (sem migração) · confirmados BA-4, 5, 6, 11, 12, 14, 15, 16, 17, 18. Sem novas perguntas ao usuário. |
| 2026-12-10 | Revisão de consistência | Ajustes derivados das respostas: (1) o bloqueado vê a mesma mensagem do intervalo após recusa (CON alinhado a REQ); (2) cancelar após uma recusa não revela a recusa (REQ); (3) `conversations` passa a usar a chave `chatId` em todos os documentos; (4) exceções ao vínculo resumo-mensagem para edição, exclusão, imagem e exclusão de conta (BR-SEC-001a); (5) logout não mexe mais em token de push (ACS); (6) `chatReads` definido para a confirmação de leitura (PRS). |
| 2026-12-10 | Ordem de implementação da fase 1 | Adicionada a §4.1 (ordem entre funcionalidades) e a §13 nos documentos da fase 1 (DSG, GRP fase 1, SEC, UNR, DLV, HIS, SRC). STEP-DSG-01 a 07 marcados como concluídos. Nenhuma regra de negócio alterada; sem novas perguntas. |
| 2026-12-10 | Tamanho da primeira página do chat na fase 1 | Decisão do usuário: o STEP-SEC-03 mantém 100 mensagens (`limitToLast(100)`); a redução para 50 (BR-HIS-001) entra no STEP-HIS-01, junto com "carregar mais antigas" (FR-HIS-001), para as mensagens 51–100 não ficarem inacessíveis entre os dois passos. Nenhuma regra de negócio alterada. |
| 2026-12-10 | **D-WIPE** — dados de chat na publicação do STEP-GRP-02 | Decisão do usuário: "o app não foi lançado e não há conversas importantes"; os dados de chat do projeto Firebase real são apagados e o app recomeça do zero. Substitui a abordagem da BA-13 (sem limpeza tardia, sem tratamento de resumos `conversations/{uid}/{outroUid}`). Alcance (só `conversations` ou também `messages`) pendente de confirmação com o usuário na publicação. Atualizados §4.1 e §6 aqui e o STEP-GRP-02 em group-chats. |
| 2026-12-11 | **D-WIPE — alcance confirmado** | Decisão do usuário: "o app não foi lançado, o Firebase pode começar do zero". No projeto Firebase real são apagados **`conversations` e `messages`**. Fecha a pendência de alcance da D-WIPE. Atualizados §4.1 e §6 aqui e o STEP-GRP-02 em group-chats. Só documentação; nenhuma regra de negócio alterada. |
| 2026-12-11 | **Decisão 2 — digitação rápida no Android (DLV)** | Resposta do usuário: "decisão 2: A (aceitar o risco)." Limitação conhecida L-DLV-1: no Android, um toque em enviar durante a entrega de letras pelo teclado pode dividir a mensagem ou perder letras (só reproduzido com digitação automatizada). FR-DLV-001 (limpar o campo na hora) não muda. |
| 2026-12-11 | **Decisão 1 — mensagens pendentes ao sair da conta (DLV)** | Resposta do usuário: "decisão 1: Acho que seria melhor deixar sair da pagina, mas gostaria que quando o usuario voltar a conversa a mensagem ja esteja digitada no campo. Fica a criterio dele apagar ou enviar depois." Criados FR-DLV-005, BR-DLV-005 a 009 e o STEP-DLV-03 (onda 6, após STEP-DLV-02). Descarte sem aviso do STEP-DLV-01 fica provisório. Perguntas Q-DLV-1 a 7 abertas. |
| 2026-12-11 | **Q-DLV-6 e Q-DLV-7 (DLV)** | Resposta do usuário: "so pode existir uma mensagem pendente.Contato removido ou bloqueado a mensagem não existe mais. Sem aviso, a mensagem aparece na mensagem que vai ser enviada e fica a criterio do usuario enviar ou não." Q-DLV-6 = A (descartar sem aviso em conversa somente leitura); Q-DLV-7 = B (sem aviso). "Só uma pendente" ambíguo: aberta Q-DLV-8; STEP-DLV-01 não muda. |
| 2026-12-11 | **Respostas finais do STEP-DLV-03 (DLV)** | Resposta do usuário: "1A1 2A 3A 4A 5A 6A". Só a última pendente de cada conversa volta ao campo; só na memória do app; única exceção à BR-ACS-005; perde-se ao sair da conversa sem enviar; conferência no servidor por id; suposições confirmadas. STEP-DLV-01 não muda. Falta confirmar S-DLV-3. |
| 2026-12-11 | **S-DLV-3 (DLV)** | Resposta do usuário: "A". Sem conexão ao abrir a conversa, o texto devolvido vai para o campo sem conferência no servidor. STEP-DLV-03 pronto para desenvolvimento após o STEP-DLV-02. |
| 2026-12-11 | **Conflito no STEP-DLV-02 (DLV)** | Relatado no desenvolvimento: "Apagar" numa mensagem que falhou sem internet não impede que ela chegue depois, porque a fila do SDK não pode ser cancelada. Abertas Q-DLV-9 e Q-DLV-10; STEP-DLV-02 bloqueado. |
| 2026-12-11 | **Q-DLV-9 e Q-DLV-10 (DLV)** | Resposta do usuário: "1A 2A". O app guarda as mensagens enquanto está sem conexão e as envia na ordem quando ela volta; "Apagar" cancela de verdade (BR-DLV-010). Mensagem que já saiu sem resposta não oferece "Apagar", só "Tentar de novo" e "Cancelar" (BR-DLV-011). BR-DLV-004 e FR-DLV-003 ajustados. STEP-DLV-02 pronto para desenvolvimento; STEP-DLV-03 depois dele. |
| 2026-12-11 | **STEP-DLV-02 concluído; L-DLV-2 (DLV)** | Verificado no Android (emulador) e no iOS pelo usuário. Resposta do usuário: "2A": aceito que, sem conexão, a aba Conversas só mostra a mensagem como última (e atualiza o contador) quando ela é enviada (limitação L-DLV-2). STEP-DLV-03 pronto para desenvolvimento. |
| 2026-12-11 | **Lacunas do STEP-DLV-03 (DLV, CON, DEL)** | Resposta do usuário: "1A 2A". (1) Campo de texto visível na conversa com contato removido até existir o modo somente leitura (L-DLV-3; ligado ao FR-CON-001). (2) Descarte do texto devolvido na exclusão de conta adiado para a exclusão de conta (FR-DEL-001). |
| 2026-12-11 | **STEP-DLV-03 concluído (DLV)** | Android verificado pelo desenvolvimento; iOS pelo usuário ("IOS passou em tudo"). STEP-DLV-01 a 03 prontos. |
| 2026-12-11 | **STEP-SRC-03 concluído (SRC); fase 1** | Android verificado pelo desenvolvimento; iOS pelo usuário ("ja testei no IOS pode fazer o commit"). Itens de arquivar e apagar conversa ficaram como condições em FR-MSG-005/006. Todos os passos da fase 1 concluídos, exceto a verificação visual do STEP-DSG-08. |
| 2026-12-12 | **Ordem de implementação da fase 2** | Adicionada a §4.2 (ondas 7–10) e a §13 em contact-requests, contact-management, account-security e profile (seções renumeradas para 15), e o STEP-DSG-09 em design-refresh. O DM-7 foi dividido entre STEP-REQ-01 e STEP-REQ-02. Status do STEP-GRP-01/02 e do STEP-SEC-01/02/03 corrigidos para concluídos, conforme o git (PRs #24 a #28). STEP-DSG-08 não alterado. Abertas Q-REQ-1, Q-PRF-1, Q-CON-1 e Q-ACS-1. Nenhuma regra de negócio alterada. |
| 2026-12-11 | **Busca pelo conteúdo das mensagens (SRC)** | Pedido do usuário durante o teste do STEP-SRC-02: "não é a ultima, mas podemos adicionar para ser a busca pelas conversas?". Registrado como proposta NEW-SRC-01 (search §16), não aprovada; reabriria a S-SRC-1. Recomendada a busca sob demanda na memória (custo zero, sem mudar o banco). STEP-SRC-03 proposto após STEP-SRC-02 e STEP-HIS-01. Perguntas Q-SRC-1 a 6 em search §15. STEP-SRC-02 não muda. |
| 2026-12-11 | **NEW-SRC-01 aprovada (SRC)** | Resposta do usuário: "1C 2A 3Mostra as conversas que possuem as mensagens 4A 5B 6B". Busca só nas mensagens já carregadas no aparelho, até 500 por conversa, só lista principal. STEP-SRC-03 na onda 6 (após STEP-SRC-02 e STEP-HIS-01), só MOB. Abertas Q-SRC-7 a 9. STEP-SRC-02 não muda. |
| 2026-12-11 | **Q-SRC-7 a Q-SRC-9 (SRC)** | Resposta do usuário: "2A 3A 4A". Mensagens de cada conversa aberta na sessão (até 500, na memória); resultado na hora, também sem internet, sem aviso; sem trecho. STEP-SRC-03 pronto para desenvolvimento (MOB). |
| 2026-12-12 | **Perguntas da fase 2** | Respostas do usuário: Q-REQ-1 = A (apagar os pedidos pendentes do projeto real na publicação do STEP-REQ-01) · Q-PRF-1 = A (aceitar o texto do Expo Go na janela de permissão; textos do app em pt-BR; textos pt-BR configurados para build futuro) · Q-CON-1 = A ("Você bloqueou {nome}.", FR-CON-004 ajustado) · Q-ACS-1 = A (Minha conta = aba Conta; account-security §5 corrigida). Nenhuma pergunta em aberto. |
| 2026-12-14 | **Simplificação de pedidos (REQ)** | Decisão do usuário: "Quero simplificar, quero remover os tempos de expiração por enquanto do STEP-REQ-01 e os 7 dias para esperar no banco após uma recusa do STEP-REQ-02." Expiração de 30 dias (FR-REQ-006, BR-REQ-007) e intervalo de 7 dias (BR-REQ-005, BR-REQ-009) adiados para o backlog (STEP-REQ-02), com os textos mantidos e marcados. STEP-CON-02 passa a depender do STEP-REQ-01 e cria a mensagem neutra. §4.2 refeita: ondas 7–9, 9 passos restantes. Ajustados contact-requests, contact-management, unread-and-timestamps (BR-UNR-003) e §1, §3, §5, §8 aqui. Q-REQ-1 = A mantida. Aberta a Q-REQ-2. |
| 2026-12-14 | **Q-REQ-2 = B (REQ)** | Resposta do usuário: recusar apaga o pedido dos dois lados; o remetente vê que não está mais pendente e pode reenviar na hora. Substitui a Q6 = A na parte "a recusa não é revelada". Ajustados contact-requests e contact-management (BR-CON-007 em revisão). Abertas a Q-REQ-3 (o que o remetente vê) e a Q-CON-2 (efeito no bloqueio). Ondas e ordem da §4.2 não mudam. |
| 2026-12-14 | **Q-REQ-3 = A e Q-CON-2 = B (REQ, CON)** | Respostas do usuário: o pedido recusado some em silêncio dos "Enviados" do remetente; bloquear também tira o pedido do bloqueado dos "Enviados" dele, e ao reenviar ele vê "Não é possível enviar um pedido para esta pessoa agora.". S-CON-1 e BR-CON-007 reescritas (o bloqueio não é anunciado, mas pode ser percebido ao reenviar); BA-7 substituída. STEP-REQ-01 e STEP-CON-02 desbloqueados. Nenhuma pergunta em aberto. |
| 2026-12-17 | **Q-CON-3, Q-CON-4 e Q-CON-5 = A (CON)** | Respostas do usuário ("3A 4A 5A") às perguntas do modelo de dados e do design para o STEP-CON-02: quem bloqueou e tenta enviar pedido vê "Você bloqueou esta pessoa. Desbloqueie para enviar um pedido." (BR-CON-008); bloquear em qualquer conversa 1:1, inclusive somente leitura; se o pedido sumir com a confirmação aberta, bloqueia assim mesmo (BR-CON-009). A faixa "Você bloqueou {nome}." continua no STEP-CON-03. Ver [contact-management](contact-management/README.md). |
| 2026-12-17 | **STEP-CON-02 concluído (CON)** | Bloquear e desbloquear implementado e verificado (typecheck, lint, 1205 testes unitários, 173 testes de regras; revisão de código corrigida; teste manual do usuário: "Funcionou, pode abrir o PR com esta feature."). `database.rules.json` publicado no projeto Firebase real em 2026-12-17, a pedido do usuário. §4.2 atualizada: 3 concluídos, 7 a fazer. Nenhuma regra alterada. |
| 2026-12-17 | **STEP-REQ-01 concluído (REQ)** | PR #47 já mesclado; o usuário confirmou e pediu para marcar como pronto ("pode marcar como pronto e abrir o PR das alterações"). §4.2 atualizada: 4 concluídos, 6 a fazer. Nenhuma regra alterada. |
| 2026-12-17 | **STEP-CON-03 concluído (CON)** | Atalho da conversa somente leitura implementado e verificado (typecheck, lint, 1233 testes unitários, 173 testes de regras; sem mudança de regra). Decisões do usuário sobre o design: após enviar pelo atalho, volta para a conversa com o Snackbar de sucesso, sem "Ver enviados" (1A); "Pedido enviado" é só status, sem toque (2A). Teste manual do usuário: "esta a funcionar pode abrir o PR". §4.2 atualizada: 5 concluídos, 5 a fazer. |
| 2026-12-17 | **Perguntas do design do STEP-ACS-02 (ACS)** | Resposta do usuário: "1A 2A 3B". A espera de 60 s do reenvio fica só na memória (1A) e começa só ao tocar em "Reenviar e-mail" (2A) (BR-ACS-003); o app também verifica a confirmação ao voltar para o primeiro plano e esconde o aviso sozinho (3B, altera a BR-ACS-006). Ver [account-security](account-security/README.md). |
| 2026-12-18 | **STEP-PRF-03 concluído (PRF); STEP-DSG-09 concluído** | Teste manual aprovado pelo usuário ("ja testei, pode abrir o PR das laterações"); ainda sem commit e sem PR. Os 10 passos originais da fase 2 estão concluídos, o que fecha o STEP-DSG-09. O STEP-PRF-04 (FR-PRF-004), criado depois, fica como o único passo a fazer da fase 2 e faz a própria revisão visual. Nenhuma regra de negócio alterada. |
| 2026-12-18 | **STEP-PRF-04 concluído (PRF); fase 2 concluída** | Teste manual aprovado pelo usuário ("pode fazer o commit ja testei"); ainda sem commit e sem PR. Sem mudança de dados nem de regras. Com ele, os 11 passos da fase 2 estão concluídos (o STEP-REQ-02 continua adiado, no backlog). Nenhuma regra de negócio alterada. |
| 2026-12-18 | **Fase 3: imagens e emojis primeiro (ATT, EMJ)** | Pedido do usuário: "Gostaria de envio de emojis nas mensagens e gostaria tambem de envio de imagens"; sobre emojis: "quero poder selecionar os emojis como seleciono no whatsapp" (seletor no app; reações e emoji grande ficam fora). attachments conferido contra o código e com §13 (STEP-ATT-01 a 03); BR-ATT-004 ajustada (apagar para todos ainda não existe). Criado [emoji-picker](emoji-picker/README.md) (EMJ). Adicionada a §4.3 (ondas 11–12). Abertas Q-ATT-1, Q-ATT-2 e Q-EMJ-1 a 6. Os demais itens da fase 3 serão planejados depois. |
| 2026-12-18 | **Seletor de emojis cancelado (EMJ)** | Resposta do usuário: "ja é possivel enviar pelo teclado do aparelho pode cancelar esta feature". [emoji-picker](emoji-picker/README.md) mantido só como registro, marcado como cancelado; STEP-EMJ-01/02 e Q-EMJ-1 a 6 retirados da §4.3 e da §7; dependências do STEP-ATT-02 com EMJ retiradas. Achados sobre emojis no texto registrados como limitação L-DLV-4 em [message-delivery-status](message-delivery-status/README.md) §11, sem trabalho novo. Nenhuma regra de negócio alterada. |
| 2026-12-18 | **Q-ATT-1 = A, Q-ATT-2 = B (ATT)** | Resposta do usuário: "ATT-1A ATT-2B". Imagem pendente descartada ao sair da conta, com a legenda devolvida ao campo se for a última pendente (BR-ATT-008); texto do campo vira legenda inicial e volta ao cancelar (BR-ATT-012). S-ATT-2 a S-ATT-5 aceitas sem objeção. STEP-ATT-02 desbloqueado; STEP-ATT-01 a 03 prontos. Nenhuma pergunta em aberto. |
| 2026-12-18 | **STEP-ATT-01 concluído (ATT)** | Pedido do usuário: "pode comitar então para que eu possa fazer o merge." — commit aprovado pelo usuário sem o teste manual no aparelho; o teste manual fica para depois do STEP-ATT-02. Regras DM-12 já publicadas em `teams-fc3ac`. Verificações automáticas, revisão de código e limitações em [attachments §13](attachments/README.md#13-ordem-de-implementação). Ainda sem commit e sem PR. Nenhuma regra de negócio alterada. |
