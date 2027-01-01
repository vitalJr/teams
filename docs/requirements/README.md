# Teams — índice de requisitos

> Atualizado em 2026-12-31. Responsável: `business-analyst-senior`.
> **Status (2026-12-31): fase 6 verificado, PR em preparação** (último passo: STEP-MEN-02) — [silenciar conversa](mute-conversations/README.md) (P-06, STEP-MUT-01) , [fixar conversas](pinned-conversations/README.md) (P-05, STEP-PIN-01) e [menções em grupos](mentions/README.md) (P-08, STEP-MEN-01 e 02), aprovadas em 2026-12-31; requisitos escritos, sem perguntas em aberto; STEP-MUT-01 concluído (PR #97, merge `6b0de5d`, 2026-12-31); STEP-PIN-01 concluído (PR #98, merge `fd83b50`, 2026-12-31); STEP-MEN-01 concluído (PR #99, merge `a0c9b47`, 2026-12-31); STEP-MEN-02 verificado, pronto para o PR (2026-12-31, branch `feat/mentions-step-men-02`; regras publicadas em `teams-fc3ac`). Respostas Q-MUT, Q-PIN e Q-MEN confirmadas pelo usuário ("sim", 2026-12-31); modelo de dados e design da fase 6 iniciados. **Fase 7 aprovada:** [encontrar pessoas](user-discovery/README.md) (STEP-DSC-01 a 03), depois da fase 6; Q-DSC-1 a 14 = A ("todas recomendadas"); Q-DSC-15 = A; sem perguntas em aberto. P-03, P-04, P-07, P-09 e P-10 não decididas. **Fase 5 concluída (2026-12-30).** STEP-QLT-01 e 02 (PRs #80, #81) e a [área social](social/README.md) (STEP-SOC-00 a 11) concluídos: STEP-SOC-09 no PR #95 (merge `ffb5723`, regras publicadas em `teams-fc3ac` em 2026-12-30); STEP-SOC-10 concluído em 2026-12-30 (PR #96, merge `b96ef3a`). Sem perguntas em aberto. Propostas P-03 a P-10 continuam não decididas ([proposals](proposals/2026-12-28-pos-fase-4.md)). Histórico (2026-12-28): fase 5 planejada. Fases 1 a 4 e renovação de design (STEP-DSG-01 a 12) concluídas (`master` 37739fa, PR #79). Nova fase 5: [portfolio-and-ci](portfolio-and-ci/README.md) (STEP-QLT-01 e 02, P-01 e P-02, pronto para desenvolvimento) e depois a [área social](social/README.md) inspirada no Orkut (STEP-SOC-00 a 10). **Perguntas em aberto:** Q-SOC-2 (confirmar S-SOC-1 a 14; bloqueia o STEP-SOC-01) e Q-SOC-1 (bloqueia só o STEP-SOC-09). Propostas P-03 a P-10 não decididas ([proposals](proposals/2026-12-28-pos-fase-4.md)). STEP-REQ-02 cancelado em 2026-12-28. Limitações aceitas continuam registradas (por exemplo L-PRS-1, L-MSG-2, L-DEL-1 a 4).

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

Cada funcionalidade tem seu documento em `docs/requirements/<funcionalidade>/README.md`. Os documentos das fases 1 e 2 têm 15 seções, com a §13 "Ordem de implementação"; os da fase 3 também têm a §13 (attachments, group-chats, presence-and-read-receipts, message-and-conversation-management, push-notifications); o da fase 4 (account-deletion) também, desde 2026-12-27.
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
| 3 | #16 | Conversas em grupo | [group-chats](group-chats/README.md) | **Concluído** em 2026-12-27: STEP-GRP-03 (PR #69; teste manual do dono aprovado em 2026-12-27), STEP-GRP-04 (PR #70; correção no PR #71, 9f3fa8c), STEP-GRP-05 (PR #71, merge e662f94). Fica para a fase 4: BR-GRP-007 (exclusão de conta em grupos) |
| 3 | #13 | Online, digitando, lida | [presence-and-read-receipts](presence-and-read-receipts/README.md) | **Concluído** em 2026-12-27: STEP-PRS-01 (PR #63, merge a69a0fb), STEP-PRS-02 (PR #70, merge 7c91ac9), STEP-PRS-03 (PR #72, merge 2312fa6; regras de `chatReads` no ar em 2026-12-27). Limitação aceita: L-PRS-1 |
| 3 | #14 | Editar/apagar mensagens, arquivar | [message-and-conversation-management](message-and-conversation-management/README.md) | **Concluído** em 2026-12-27: STEP-MSG-01 (PR #64, merge 0231e60), STEP-MSG-04 (PR #65, merge 39c44f0), STEP-MSG-05 (PR #66, merge c4f841d), STEP-MSG-02 (PR #70, merge 7c91ac9), STEP-MSG-03 (PR #71, merge e662f94; regras no ar em 2026-12-26). Limitação aceita: L-MSG-2 |
| 3 | #6 | Notificações dentro do app (reduzida) | [push-notifications](push-notifications/README.md) | **Concluído** em 2026-12-21: STEP-PSH-01 (PR #62, merge c182ef7) |
| 3 | #15 | Imagens comprimidas (reduzida) | [attachments](attachments/README.md) | **Concluído** em 2026-12-18: STEP-ATT-01 (PR #59), STEP-ATT-02 e 03 (PR #60, 7b64aeb) e correção do rótulo do visualizador (PR #61, b475811), no `master` |
| 3 | novo (2026-12-18) | Seletor de emojis no chat, como no WhatsApp | [emoji-picker](emoji-picker/README.md) | **Cancelado** em 2026-12-18 (emojis já vêm do teclado do aparelho; achados em L-DLV-4) |
| 4 | #1 | Exclusão de conta | [account-deletion](account-deletion/README.md) | **Concluído** em 2026-12-28: STEP-DEL-01 (PR #75, f5f9154), STEP-DEL-02 e 03 (PR #76, e42598e), STEP-DSG-11 (revisão visual); regras publicadas |
| 5 | P-01, P-02 | README do portfólio e CI | [portfolio-and-ci](portfolio-and-ci/README.md) | Pronto para desenvolvimento (2026-12-28) |
| 5 | novo (2026-12-28) | Área social inspirada no Orkut | [social](social/README.md) | **Concluído** em 2026-12-30: STEP-SOC-00 a 09 e SOC-11 (PRs #83 a #95; SOC-09 no PR #95, merge `ffb5723`); STEP-SOC-10 (PR #96, merge `b96ef3a`) |
| 6 | P-06 | Silenciar conversa | [mute-conversations](mute-conversations/README.md) | **Concluído** em 2026-12-31: STEP-MUT-01 (PR #97, merge `6b0de5d`) |
| 6 | P-05 | Fixar conversas | [pinned-conversations](pinned-conversations/README.md) | **Concluído** em 2026-12-31: STEP-PIN-01 (PR #98, merge `fd83b50`) |
| 6 | P-08 | Menções (@nome) em grupos | [mentions](mentions/README.md) | Verificado, PR em preparação (2026-12-31): STEP-MEN-01 concluído (PR #99, merge `a0c9b47`); STEP-MEN-02 verificado, pronto para o PR |
| 7 | novo (2026-12-31) | Encontrar pessoas: busca por nome e sugestões | [user-discovery](user-discovery/README.md) | **Aprovada** (2026-12-31, Q-DSC-1 a 14 = A); depois da fase 6; Q-DSC-15 = A; sem perguntas em aberto |

**Por que esta ordem:**
- **Fase 1 — chat do dia a dia.** É o que mais aparece para quem avalia o portfólio. A estrutura de dados de grupos vem primeiro porque não lidas, presença e edição dependem da chave das conversas.
- **Fase 2 — contatos, conta e perfil.** A tela Minha conta (ACS) reúne perfil, bloqueados e, mais tarde, a exclusão.
- **Fase 3 — recursos avançados.**
- **Fase 4 — exclusão de conta.** Depende de pedidos, contatos, grupos e perfil, porque precisa limpar todos eles.
- **Fase 5 — portfólio, CI e área social.** Primeiro README e CI (13A), que protegem a grande mudança de regras da área social.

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

**Passos das fases 3 e 4:** a fase 3 está na §4.3 (**concluída** em 2026-12-27). A fase 4 (e o STEP-DSG-11) será definida depois; o STEP-DSG-12 fica para depois da fase 4. A fase 2 está na §4.2.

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
| — | ~~STEP-REQ-02~~ (expiração e intervalo após recusa; adiado em 2026-12-14, **cancelado** em 2026-12-28 por decisão do usuário) | STEP-REQ-01, STEP-CON-02 | `declinedRequests` e regras de prazo |

Ficam para outras fases: FR-CON-004 "conta excluída", o perfil público apagado e o pedido de quem excluiu a conta (fase 4); BR-PRF-006, nome copiado em grupos (fase 3, STEP-GRP-04); presença offline ao sair, parte da BR-ACS-005 (fase 3, STEP-PRS-01). Sem fase definida: STEP-REQ-02.

```
ACS-01 (concluído) ─┬─ ACS-02 (concluído)
                    ├─ ACS-03 (concluído)
                    └─ PRF-01 (concluído) ─┬─ PRF-02 (concluído)
                                           └─ PRF-03 (concluído; também depende de CON-02) ── PRF-04 (concluído)
REQ-01 ─┐
CON-01 ─┴─ CON-02 ── CON-03   (REQ-01, CON-01, CON-02 e CON-03 concluídos)
REQ-02: cancelado em 2026-12-28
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

### 4.3 Ordem de implementação da fase 3

Pedido do usuário em 2026-12-18: "Gostaria de envio de emojis nas mensagens e gostaria tambem de envio de imagens". Imagens ([attachments](attachments/README.md#13-ordem-de-implementação)) vieram antes do restante da fase 3 e estão **concluídas**. O seletor de emojis foi cancelado no mesmo dia ("ja é possivel enviar pelo teclado do aparelho pode cancelar esta feature"; registro em [emoji-picker](emoji-picker/README.md)). O restante da fase 3 foi planejado em 2026-12-18 (pedido do usuário: "analisar a ordem de implementação. Não implementar nada agora"). Mesmas regras da §4.1: cada passo deixa o app funcionando e pode ser publicado sozinho; regras do banco e app do mesmo passo são publicados juntos. Pré-requisito: fase 2 concluída.

Detalhes de cada passo: [group-chats §13](group-chats/README.md#13-ordem-de-implementação) (GRP), [presence-and-read-receipts §13](presence-and-read-receipts/README.md#13-ordem-de-implementação) (PRS), [message-and-conversation-management §13](message-and-conversation-management/README.md#13-ordem-de-implementação) (MSG), [push-notifications §13](push-notifications/README.md#13-ordem-de-implementação) (PSH) e [design-refresh §13](design-refresh/README.md#13-ordem-de-implementação) (STEP-DSG-10).

**Ondas** (Q-F3-1 = A, confirmada pelo usuário em 2026-12-21):

| Onda | Passos (paralelos dentro da onda) | Depende de | Dados (DM) | Bloqueado por |
|---|---|---|---|---|
| 11 | ~~STEP-ATT-01~~ (concluído, PR #59) | fase 2 | DM-12 (publicado em `teams-fc3ac`) | — |
| 12 | ~~STEP-ATT-02~~ · ~~STEP-ATT-03~~ (concluídos, PR #60; correção PR #61) | STEP-ATT-01 | — | — |
| 13 | ~~STEP-PSH-01~~ (concluído, PR #62) · ~~STEP-PRS-01~~ (concluído, PR #63) · ~~STEP-MSG-01~~ (concluído, PR #64) · ~~STEP-MSG-04~~ (concluído, PR #65) (nenhum depende de grupos) | fase 2 | DM-10 (`presence`, `privacySettings`, V5) · DM-11 (`hiddenMessages`) · `archivedAt` já existe | — |
| 14 | ~~STEP-GRP-03~~ (concluído, PR #69; teste manual do dono aprovado em 2026-12-27) · ~~STEP-MSG-05~~ (concluído, PR #66) | STEP-ATT-02 (GRP-03); STEP-MSG-04 (MSG-05) | **DM-9** (grupos, completo) · `clearedAt` já existe | — |
| 15 | ~~STEP-GRP-04~~ · ~~STEP-MSG-02~~ · ~~STEP-PRS-02~~ (concluídos, PR #70; regras publicadas em `teams-fc3ac`) | STEP-GRP-03 (todos); STEP-MSG-01 (MSG-02) | DM-11 (W14) · DM-10 (`typing`) | — |
| 16 | ~~STEP-GRP-05~~ · ~~STEP-MSG-03~~ (concluídos, PR #71; regras do MSG-03 no ar em 2026-12-26) · ~~STEP-PRS-03~~ (concluído, PR #72, mergeado depois do #71; regras de `chatReads` no ar em 2026-12-27) | STEP-GRP-04 (GRP-05); STEP-MSG-02 (MSG-03); STEP-PRS-01 e STEP-GRP-03 (PRS-03) | GRP-05: sem mudança de regras (só testes) · DM-11 (W15, V7, apagar anexo) · DM-10 (`chatReads`, W17 completo) | — |
| — | ~~STEP-DSG-10~~ e ~~STEP-DSG-08~~ (sem entrega isolada): **concluídos** em 2026-12-27 (revisão do `ui-designer-senior` em `master` 2312fa6, resultado em [design §9](../design/design-refresh/README.md); 4 desvios menores corrigidos e aprovados pelo dono no aparelho) | ondas 11–16 (todas concluídas) | — | — |

```
ATT-01 ─┬─ ATT-02 ── GRP-03 ─┬─ GRP-04 ── GRP-05
        └─ ATT-03            ├─ PRS-02
                             ├─ MSG-02 (+ MSG-01) ── MSG-03
                             └─ PRS-03 (+ PRS-01)
Sem dependência de grupos: PSH-01 · PRS-01 · MSG-01 · MSG-04 ── MSG-05
(ATT-01 a 03 concluídos)
```

**Ordem sequencial recomendada** (um passo por vez, para quem trabalha sozinho; confirmada com a Q-F3-1 = A em 2026-12-21; todos concluídos em 2026-12-27; a onda 15 e a 16 foram feitas em paralelo, a pedido do usuário): ~~ATT-01~~ → ~~ATT-02~~ → ~~ATT-03~~ → ~~PSH-01~~ → ~~PRS-01~~ → ~~MSG-01~~ → ~~MSG-04~~ → ~~MSG-05~~ → ~~GRP-03~~ → ~~GRP-04~~ → ~~GRP-05~~ → ~~MSG-02~~ → ~~MSG-03~~ → ~~PRS-02~~ → ~~PRS-03~~. Motivo:
1. Primeiro o que não depende de grupos, é pequeno e bem visível: avisos no app (só app, sem dado novo), online e visto por último (fecha a pendência da BR-ACS-005), menu da mensagem, arquivar e apagar conversa (`archivedAt` e `clearedAt` já estão nas regras).
2. Depois os grupos (a maior mudança de regras da fase 3, DM-9), em três passos: conversar, criar e sair, administrar.
3. Por último o que precisa valer igual no 1:1 e no grupo (editar, apagar para todos, digitando, lida). Feitos depois do STEP-GRP-03, cada um é construído e testado uma vez só para os dois tipos de conversa, sem voltar ao código depois.

**Mudanças de dados (para o `data-architect-nosql-senior`):** STEP-PRS-01 (`presence`, `privacySettings`, V5), STEP-MSG-01 (`hiddenMessages`, e como a aba Conversas sabe que a última mensagem foi escondida por mim, BR-MSG-009), STEP-GRP-03 (DM-9 completo: `chats`, `chatMembers`, ramos de grupo de `messages`, `conversations` e `attachments`, W12, W13 em grupo, W20–W25), STEP-MSG-02 (edição, W14), STEP-PRS-02 (`typing`), STEP-MSG-03 (W15, V7, exclusão de anexo), STEP-PRS-03 (`chatReads`). STEP-MSG-04 e 05 só conferem os testes de `archivedAt`/`clearedAt`. STEP-PSH-01, STEP-GRP-04 e STEP-GRP-05: só app.

**Design (para o `ui-designer-senior`):** pronto para PSH (screens.md §19) e quase pronto para GRP (screens.md §18; faltam o aviso de quem saiu, a entrada "Novo grupo", renomear e o texto da promoção). **Não existe para PRS nem para MSG**: rodada do UI para os dois antes dos passos de PRS e MSG da onda 13 (STEP-DSG-10), feita a partir de 2026-12-21 (revisão final em andamento desde 2026-12-27), já com os textos decididos (BR-PRS-007, BR-MSG-007 a 009) (lista em [design-refresh §13, STEP-DSG-10](design-refresh/README.md#step-dsg-10--partes-visuais-da-fase-3)).

**Custo (Spark, Expo Go):** nenhum passo precisa de serviço pago nem de build nativo; não há corte de escopo recomendado por custo. Pontos a acompanhar no console do Firebase: envio em grupo grava até ~120 caminhos por mensagem e cada mensagem é baixada por até 19 membros (as imagens completas só ao tocar); "digitando" grava no máximo 1 vez a cada 3 s por pessoa digitando; a presença não abre conexões novas (usa a mesma do app).

**Cuidados no paralelismo:** passos da mesma onda tocam os mesmos arquivos:
- `database.rules.json` e `rules-tests/`: PRS-01 e MSG-01 (onda 13); GRP-03 (14); MSG-02 e PRS-02 (15); MSG-03 e PRS-03 (16). Fazer em sequência ou combinar a ordem dos merges; MSG-02 e MSG-03 mexem na mesma regra de `messages` e são sempre sequenciais.
- `ConversationsTab`/`ConversationListItem`: MSG-04, MSG-05, GRP-03, PRS-02 ("digitando" na prévia).
- `ChatScreen`, `MessageList`, `MessageBubble`: MSG-01, GRP-03, MSG-02, MSG-03, PRS-03. `ChatHeaderTitle`: PRS-01, PRS-02, GRP-03.
- `chat.service.ts` (W11, W12, W13): GRP-03, PRS-02 (linha de `typing`), MSG-02, MSG-03.
- Aba Conta (Privacidade): PRS-01 e PRS-03. `RootNavigator` e `navigation/types.ts`: PSH-01 (provider), MSG-04 (Arquivadas), GRP-04 (Novo grupo, Dados do grupo).

**Itens entre funcionalidades (onde ficam):**
- MSG "apagar para todos" apaga também `attachments` (BR-ATT-004) → STEP-MSG-03.
- Envio de imagem (W13) em grupos de até 20 membros → STEP-GRP-03.
- Aviso no app com "Foto" ou a legenda → STEP-PSH-01; formato de grupo e avisos de sistema só sobre mim (BR-PSH-005) → STEP-GRP-03; sem aviso de conversas arquivadas, que continuam arquivadas ao receber mensagem → STEP-MSG-04 (D-MSG-1, 2026-12-21, substitui a D-PSH-1).
- Mensagem de sistema só com "Apagar para mim" (BR-MSG-007): menu no STEP-GRP-03 (o STEP-MSG-01 vem antes); recusa de "apagar para todos" no STEP-MSG-03.
- BR-PRF-006 (nome copiado em grupos) → STEP-GRP-04. Presença offline ao sair (BR-ACS-005) → STEP-PRS-01.
- Pendências do STEP-SRC-03: arquivada fora da busca (BR-SRC-006) → STEP-MSG-04; `forget()` ao apagar conversa (BR-SRC-007) → STEP-MSG-05.
- "Histórico somente leitura até apagar a conversa" de quem saiu do grupo (FR-GRP-003) → apagar conversa vem do STEP-MSG-05.
- Verificação visual do STEP-DSG-08 (fase 1) → feita junto com a do STEP-DSG-10, no fim da fase 3 (Q-DSG-1 = A).

**Regressão em todo passo (RG):** a mesma da §4.1, mais o que cada passo lista em "O que deve continuar funcionando".

**Limitações aceitas na onda 16 (2026-12-27):** L-PRS-1 (leitura feita pouco antes de o app perceber que está sem conexão pode ficar na fila e ser carimbada na sincronização; fechar exige mudança de regras; [presence-and-read-receipts §9](presence-and-read-receipts/README.md#9-erros-e-casos-limite)) e L-MSG-2 (mensagem que não é a última, apagada para todos por outra pessoa com o meu chat fechado, continua na busca até eu abrir o chat; [message-and-conversation-management §9](message-and-conversation-management/README.md#9-erros-e-casos-limite)).

### 4.4 Fechamento da fase 3 e preparação da fase 4

**Fase 3 concluída em 2026-12-27.** A revisão do `ui-designer-senior` do STEP-DSG-10 e do STEP-DSG-08 (Q-DSG-1 = A) foi feita contra o `master` 2312fa6 (resultado em [design §9](../design/design-refresh/README.md), "Revisão do UI: STEP-DSG-08 e STEP-DSG-10"): veredito "pode fechar depois da verificação visual do dono", com 4 desvios menores. O dono escolheu corrigir os 4 antes de fechar: 4 desvios menores corrigidos antes do fechamento (menu da mensagem de sistema só com "Apagar para mim"; texto do `SearchField` limitado a `maxFontScale.fixed`; texto dos `SelectedChips` limitado e área de toque de 48; balão com falha usando `stateOpacity.pressed`); 1654 testes passando; teste do dono no aparelho aprovado em 2026-12-27; commit das correções em preparação. Fica para o STEP-DSG-12: o botão de limpar do `SearchField` só chega a 48 de área de toque pelo `hitSlop` no Android (o dono não pediu correção agora).

**O que a fase 4 precisa** (aval do usuário em 2026-12-27; planejamento na §4.5, que diz onde fica cada item abaixo):
- [account-deletion](account-deletion/README.md) ainda não tem a §13 "Ordem de implementação" (passos STEP-DEL-…), e o documento é de 2026-12-10: precisa ser revisto contra o que foi entregue nas fases 2 e 3 (pedidos, contatos, bloqueio, perfil, grupos, presença, `chatReads`, `hiddenMessages`, anexos, arquivamento), com uma rodada de perguntas se houver lacunas.
- Itens adiados para a fase 4: FR-CON-004 "conta excluída" (faixa "Esta conta foi excluída.", [contact-management](contact-management/README.md)); perfil público apagado ([profile](profile/README.md)); pedido de quem excluiu a conta ([contact-requests](contact-requests/README.md) §9); exclusão de conta em grupos (BR-GRP-007, [group-chats](group-chats/README.md)); presença de conta excluída ([presence-and-read-receipts](presence-and-read-receipts/README.md) §9); item "Excluir conta" da tela Minha conta ([account-security](account-security/README.md)).
- STEP-DSG-11 (partes visuais da exclusão de conta) e, depois da fase 4, o STEP-DSG-12 (limpeza final) em [design-refresh §13](design-refresh/README.md#13-ordem-de-implementação).
- Modelo de dados da exclusão pelo `data-architect-nosql-senior` (o que é apagado e o que fica em cada coleção, só com app + regras, plano Spark).
- ~~Sem fase definida (backlog): STEP-REQ-02 (§4.2).~~ Cancelado em 2026-12-28 por decisão do usuário.

### 4.5 Ordem de implementação da fase 4

Pedido do usuário em 2026-12-27: "quero dar inicio a fase 4" (o aval pedido na §4.4). Planejado no mesmo dia; Q-DEL-1 a Q-DEL-7 respondidas no mesmo dia ("seguir todas as recomendados", [account-deletion §14](account-deletion/README.md#14-registro-de-decisões)); passos prontos para modelo de dados e design. Modelo de dados e design feitos no mesmo dia; as perguntas deles (Q-DM-14, Q-DM-15, P-DEL-D1 a D4) foram respondidas com "todas recomendadas": **passos prontos para desenvolvimento**. Mesmas regras da §4.1: cada passo deixa o app funcionando e pode ser publicado sozinho; regras do banco e app do mesmo passo são publicados juntos. Pré-requisito: fase 3 concluída. Detalhes de cada passo: [account-deletion §13](account-deletion/README.md#13-ordem-de-implementação) (DEL) e [design-refresh §13](design-refresh/README.md#step-dsg-11--partes-visuais-da-fase-4) (STEP-DSG-11).

| Onda | Passos | Depende de | Dados (DM) | Bloqueado por |
|---|---|---|---|---|
| 17 | ~~STEP-DEL-01~~ (**concluído** em 2026-12-27; PR #75, merge f5f9154; regras 917fd52 publicadas em `teams-fc3ac`) — conta excluída vista pelos outros (marcador legível, "Usuário excluído" em todas as telas, aviso no lugar do campo de envio, limpeza tardia de bloqueados) | fase 3 | DM-14 (parte: leitura de `deletedUsers`; leitura negada ao excluído, BR-DEL-011) | — |
| 18 | ~~STEP-DEL-02~~ (**concluído** em 2026-12-28; PR #76, merge e42598e; regras publicadas em `teams-fc3ac`) — excluir a própria conta (Minha conta → informação → senha → operação única W30 → exclusão do login; "Concluir exclusão") | STEP-DEL-01 | DM-14 (W30 completo) | — |
| 19 | ~~STEP-DEL-03~~ (**concluído** em 2026-12-28; PR #76) — Baixar meus dados (código pode ser feito em paralelo ao DEL-02; merge depois dele) | STEP-DEL-02 | leituras atuais (DADOS confirma) | — |
| — | ~~STEP-DSG-11~~ (**concluído** em 2026-12-28: revisão do UI, 3 desvios menores e 1 detalhe corrigidos, teste do dono aprovado, PR mergeado); ~~STEP-DSG-12~~ concluído em 2026-12-28 (PR #78, `master` f32555b) e, depois, STEP-DSG-12 (limpeza final) | ondas 17–19 | — | — |

```
fase 3 ── DEL-01 ── DEL-02 ── DEL-03 ── DSG-11 (revisão) ── DSG-12
```

**Por que esta ordem:**
1. Primeiro o que os **outros** veem: é a base de que a exclusão precisa (regras que reconhecem o marcador e telas que o mostram) e não muda nada para quem usa o app hoje, porque ninguém consegue gravar um marcador pelo app antes do DEL-02. Testado com marcador gravado no emulador.
2. Depois a exclusão em si, que é destrutiva e definitiva: só entra quando as telas dos outros já estão prontas para recebê-la.
3. Por último a exportação, que só acrescenta um botão à tela informativa (Q-DEL-7 = A; S-DEL-11: publicar DEL-02 e DEL-03 em sequência).

**Itens adiados para a fase 4 (onde ficam):** FR-CON-004 "conta excluída" ([contact-management](contact-management/README.md)) → STEP-DEL-01; pedido de quem excluiu a conta ([contact-requests](contact-requests/README.md) §9) → exibição no STEP-DEL-01, remoção no STEP-DEL-02; presença de conta excluída ([presence-and-read-receipts](presence-and-read-receipts/README.md) §9) → STEP-DEL-01; BR-GRP-007 ([group-chats](group-chats/README.md)) → exibição no STEP-DEL-01 (Q-DEL-1 = A: some da lista de membros; BR-GRP-007 reescrita), saída dos grupos no STEP-DEL-02; perfil público apagado ([profile](profile/README.md)) e item "Excluir conta" ([account-security](account-security/README.md)) → STEP-DEL-02; descarte do texto devolvido (BR-DLV-005) → STEP-DEL-02.

**Mudanças de dados (para o `data-architect-nosql-senior`):** DM-14, em duas partes: no STEP-DEL-01, `deletedUsers` legível por logado e leitura negada ao uid marcado em todos os caminhos (BR-DEL-011); no STEP-DEL-02, abrir a gravação do marcador só junto com o W30, as exclusões nas listas dos outros, a anonimização, `leftAt`/promoção nos grupos e a leitura do próprio marcador (BR-DEL-012, 013). Notas técnicas a decidir pelo DADOS: N-DEL-1 (entradas de `typing` que o W30 não apaga) e N-DEL-2 (`deletedUsers` hoje com `.read: false`). STEP-DEL-03: confirmar que as leituras atuais bastam para a exportação.

**Design (para o `ui-designer-senior`):** quase todo pronto (screens.md §16, D22, `ReadOnlyNotice`). Falta desenhar só a tela de resultado incerto (BR-DEL-013); a saída do outro aparelho reaproveita o Login com "Sua conta foi excluída."

**Custo (Spark, Expo Go):** sem serviço pago nem build nativo. A exportação lê o histórico inteiro do usuário (cota de 10 GB/mês); a operação única fica bem abaixo do limite de tamanho (W30, ~2.500 caminhos com 500 contatos).

**Cuidados:** STEP-DEL-01 e 02 mexem nas mesmas regras (`database.rules.json`, `rules-tests/`) e sempre são sequenciais. A exclusão apaga dados de verdade: testar só com contas de teste, no emulador ou no projeto real com confirmação do dono; o rollback do código não devolve contas apagadas.

**Regressão em todo passo (RG):** a mesma da §4.1, mais o que cada passo lista em "O que deve continuar funcionando".

### 4.6 Ordem de implementação da fase 5

Pedidos do usuário em 2026-12-28: "o que tem para ser feito mais neste projeto do que foi planejado" (propostas P-01 a P-10, [proposals](proposals/2026-12-28-pos-fase-4.md)) e a área social inspirada no Orkut. Decisões em [social §14](social/README.md#14-registro-de-decisões) e [portfolio-and-ci §14](portfolio-and-ci/README.md#14-registro-de-decisões). Mesmas regras da §4.1. Pré-requisito: fase 4 concluída. **Cada passo SOC inclui a sua parte da exclusão de conta e da exportação (BR-SOC-014, 015).**

| Onda | Passos (paralelos dentro da onda) | Depende de | Dados (DM) | Bloqueado por |
|---|---|---|---|---|
| 20 | ~~STEP-QLT-01~~ (README e as-is) · ~~STEP-QLT-02~~ (CI) (concluídos, PRs #80, #81) | fase 4 | — | — |
| 21 | ~~STEP-SOC-00~~ (modelo de dados DM-15 e direção visual; só documentos; concluído, PR #83) | onda 20 | DM-15 (desenho) | Q-SOC-2 |
| 22 | ~~STEP-SOC-01~~ (perfil rico e perfil social; PR #84) | SOC-00 | DM-15 | — |
| 23 | ~~STEP-SOC-02~~ (recados; PR #85) · ~~STEP-SOC-03~~ (depoimentos; PR #86) · ~~STEP-SOC-08~~ (visitantes; PR #93) | SOC-01 | DM-15 | — |
| 24 | ~~STEP-SOC-04~~ (postagens, Novidades, aba nova; PR #87) · ~~STEP-SOC-11~~ (área social como tela inicial; PR #88) | SOC-01 | DM-15 | — |
| 25 | ~~STEP-SOC-05~~ (curtidas; PR #89) · ~~STEP-SOC-06~~ (comentários; PR #90) · ~~STEP-SOC-07~~ (Fotos; PR #92) | SOC-04 | DM-15 (SOC-07 sem dado novo) | — |
| 26 | ~~STEP-SOC-09~~ (denúncia; concluído em 2026-12-30, PR #95, merge `ffb5723`; regras publicadas em `teams-fc3ac`; teste do dono aprovado) | SOC-02, 03, 04, 06 | DM-15 | Q-SOC-1 |
| 27 | ~~STEP-SOC-10~~ (revisão visual final e README; 11 desvios R-SOC-1 a 11 corrigidos; concluído em 2026-12-30, PR #96, merge `b96ef3a`) | SOC-01 a 09 | — | — |

**Ordem sequencial recomendada:** QLT-01 → QLT-02 → SOC-00 → SOC-01 → SOC-02 → SOC-03 → SOC-04 → SOC-05 → SOC-06 → SOC-07 → SOC-08 → SOC-09 → SOC-10. Motivo: CI antes da maior mudança de regras desde a fase 3; perfil como base; textos antes de fotos; feed e fotos (cota) antes do que se apoia neles; visitas e denúncia, mais sensíveis, no fim.

**Para o `data-architect-nosql-senior` (DM-15, no STEP-SOC-00):** caminhos e regras de todas as entidades de [social §8](social/README.md#8-dados) com a leitura da BR-SOC-001 (contato mútuo, bloqueio nos dois sentidos, BR-DEL-011); estratégia das Novidades (gravar uma entrada por contato na postagem ou ler sob demanda; confirma ou derruba a S-SOC-4); contadores conferidos pelas regras (curtidas, comentários, fotos ≤ 50); intervalos mínimos com `now` (S-SOC-7); nome do autor copiado; visitas recíprocas (as duas configurações conferidas na gravação) e apagamento ao desligar; denúncia sem leitura e gravada junto com o bloqueio; aprovação de depoimento só se o texto não mudou; índices para exclusão e exportação; W30 ampliado (tamanho com 500 contatos e 50 postagens); estimativa de cota (1 GB e 10 GB/mês) com a prévia de 480 px / 40 KB (S-SOC-5); plano de testes de regras por passo.

**Para o `ui-designer-senior` (no STEP-SOC-00, revisão no STEP-SOC-10):** direção visual inspirada no Orkut e diferente do Instagram (perfil como página com seções, lista de Novidades em vez de grade de fotos), dentro do design system atual (temas claro e escuro, acessibilidade); nome, ícone e posição da aba nova (14A); telas: perfil social (meu e do contato), edição do perfil rico, recados, depoimentos (escrever, editar, pendentes, aprovar), nova postagem, Novidades com "Novas postagens", postagem com curtidas e comentários, lista de quem curtiu, Fotos e visualizador, Visitantes recentes e a chave em Privacidade com o texto de consentimento, Denunciar (motivos e confirmação), estados vazios, erros e textos das faixas de aviso.

**Custo (Spark, Expo Go):** sem serviço pago nem build nativo. Pontos a acompanhar: fotos de postagens (até 50 por pessoa, ≈ 9,5 MB), escrita por postagem (até ~500 caminhos com 500 contatos) e download das Novidades (só prévias).

**Regressão em todo passo (RG):** a da §4.1, mais o que cada passo lista em "O que deve continuar funcionando".

### 4.7 Ordem de implementação da fase 6

Aprovadas em 2026-12-31: P-06 e P-05 ("pode seguir com silenciar a conversar e fixar a conversa, recomendadas") e P-08 ("pode incluir o P-08 tambem nestes requisitos."). Mesmas regras da §4.1. Pré-requisito: fase 5 concluída.

| Onda | Passo | Depende de | Dados (DM) | Bloqueado por |
|---|---|---|---|---|
| 28 | ~~STEP-MUT-01~~ (silenciar conversa; concluído em 2026-12-31, PR #97, merge `6b0de5d`; regras publicadas em `teams-fc3ac`) | fase 5 | `mutedAt` em `conversations` | — |
| 29 | ~~STEP-PIN-01~~ (fixar conversas; concluído em 2026-12-31, PR #98, merge `fd83b50`; regras publicadas em `teams-fc3ac`) | STEP-MUT-01 | `pinnedAt` em `conversations`; W18 remove `pinnedAt` | — |
| 30 | ~~STEP-MEN-01~~ (mencionar e ver menções; concluído em 2026-12-31, PR #99, merge `a0c9b47`; regras publicadas em `teams-fc3ac`) | STEP-PIN-01 | `mentions` em `messages` de grupo (W12, W14, W15) | — |
| 31 | STEP-MEN-02 (aviso de menção e marca "@"; **verificado, pronto para o PR** em 2026-12-31, branch `feat/mentions-step-men-02`; regras publicadas em `teams-fc3ac`) | STEP-MEN-01, STEP-MUT-01 | marca de menção no resumo do mencionado (W12) | — |

**Ordem sequencial:** MUT-01 → PIN-01 → MEN-01 → MEN-02. MUT e PIN mexem no mesmo menu e na mesma regra de `conversations`; MEN mexe em `messages` e, no MEN-02, também em `conversations`; por isso nenhum é paralelo. Silenciar primeiro porque muda as regras de aviso (BR-PSH-002) e de contagem (BR-UNR-003); a menção fura o silêncio, então o MEN-02 vem depois do MUT-01; menções por último por serem as de maior risco (escrita em `messages` e no resumo de outro membro).

**Regressão em todo passo (RG):** a da §4.1, mais o que cada passo lista.

### 4.8 Ordem de implementação da fase 7

Aprovada em 2026-12-31 (Q-DSC-14 = A: depois da fase 6). Pré-requisito: STEP-MEN-02 concluído.

| Onda | Passo | Depende de | Dados (DM) | Bloqueado por |
|---|---|---|---|---|
| 32 | STEP-DSC-01 (opção de privacidade e diretório) | fase 6 | diretório público, opção, `sentRequests.email` opcional | — |
| 33 | STEP-DSC-02 (busca por nome e pedido pelo resultado) | STEP-DSC-01 | consulta de prefixo; limite de 50 pendentes | — |
| 34 | STEP-DSC-03 (sugestões) | STEP-DSC-02 | dispensadas | — |

**Ordem sequencial:** DSC-01 → DSC-02 → DSC-03. O diretório é preenchido antes de existir a busca.

## 5. Funcionalidades reduzidas pelo custo zero

| Prop. | Como ficou |
|---|---|
| #6 PSH | Só avisos dentro do app (faixa no topo), no Expo Go. Sem push. |
| #10 PRF | Nome lido de `publicProfiles`; foto compacta de 128 px / até 15 KB no banco. |
| #15 ATT | Só imagens: completa até 1024 px / 150 KB num caminho separado, baixada ao tocar; miniatura de 4 KB na mensagem. |
| #1 DEL | Exclusão feita pelo app numa única operação + marcador `deletedUsers` + limpeza tardia. Sempre imediata. |
| #2 REQ | Expiração (30 dias) e intervalo após recusa (7 dias) verificados pelas regras; limpeza tardia. Adiados em 2026-12-14 e **cancelados em 2026-12-28** por decisão do usuário (STEP-REQ-02). |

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
| Leitura | `lastReadAt` só em `chatReads`; arquivamento por `archivedAt` (desde a D-MSG-1, a conversa fica arquivada até desarquivar; forma técnica a confirmar pelo DADOS). | BA-6, BA-11, D-MSG-1 |

## 7. Perguntas em aberto

As perguntas do STEP-DLV-03 e do STEP-SRC-03 foram respondidas em 2026-12-11 (seção 9). Q-DLV-9 e Q-DLV-10 (conflito do STEP-DLV-02) também foram respondidas em 2026-12-11.

As quatro perguntas do planejamento da fase 2 (Q-REQ-1, Q-PRF-1, Q-CON-1, Q-ACS-1) foram respondidas em 2026-12-12 (seção 9).

As perguntas abertas em 2026-12-14 (Q-REQ-2, Q-REQ-3, Q-CON-2) foram respondidas no mesmo dia (seção 9).

As perguntas do STEP-CON-02 abertas em 2026-12-17 (Q-CON-3, Q-CON-4, Q-CON-5) foram respondidas no mesmo dia (seção 9).

As perguntas das imagens (Q-ATT-1, Q-ATT-2) foram respondidas em 2026-12-18 e as suposições S-ATT-2 a S-ATT-5 aceitas sem objeção ([attachments §14](attachments/README.md#14-registro-de-decisões)). As do seletor de emojis foram retiradas com o cancelamento.

As perguntas do planejamento do restante da fase 3 (Q-F3-1, Q-GRP-1, Q-PSH-1, Q-PRS-1, Q-PRS-2, Q-MSG-1 a Q-MSG-4, Q-DSG-1) foram respondidas em 2026-12-21 (seção 9). **Nenhuma pergunta da fase 3 bloqueia o início da onda 13.**

As confirmações abertas no mesmo dia (Q-MSG-5, Q-GRP-2, Q-PRS-3) foram aceitas em 2026-12-21 ("aceito todas as recomendações", seção 9).

A Q-MSG-6, aberta e respondida em 2026-12-21 (A, seção 9), foi: "Apagar para mim" quando a conexão cai entre a conferência e a resposta do servidor: a mensagem fica escondida, aparece "Sem conexão com a internet." aos 10 s e a gravação é aplicada quando a conexão volta. Escolhida a A: aceita como exceção da S-MSG-3 (vale também para arquivar, desarquivar e apagar conversa; não para editar e apagar para todos).

As perguntas da mudança de arquivamento (D-MSG-1), Q-MSG-7 a Q-MSG-10, foram abertas e respondidas em 2026-12-21 ("7A 8A 9A 10A", seção 9). **Não há perguntas em aberto.**

Situação em 2026-12-27: onda 16 concluída e STEP-GRP-03 aprovado. Revisão do STEP-DSG-10 concluída sem perguntas novas; fase 3 concluída.

**Fase 4 (2026-12-27):** Q-DEL-1 a Q-DEL-7 abertas e respondidas no mesmo dia ("seguir todas as recomendados"); S-DEL-3 a S-DEL-11 confirmadas ([account-deletion §14](account-deletion/README.md#14-registro-de-decisões)). Perguntas do DADOS e do UI (Q-DM-14, Q-DM-15, P-DEL-D1 a D4) respondidas no mesmo dia ("todas recomendadas"). **Não há perguntas em aberto.**

**STEP-DEL-03 (2026-12-27):** Q-DEL-8 = B (arquivo exportado apagado na próxima exportação, ao sair ou na exclusão) e S-DEL-12 confirmada ("seguir as recomendações"). **Não há perguntas em aberto.**

**2026-12-28:** STEP-REQ-02 cancelado pelo usuário.

**Fase 5 (2026-12-28):** abertas **Q-SOC-1** (denúncias na exclusão de conta; bloqueia só o STEP-SOC-09) e **Q-SOC-2** (confirmar S-SOC-1 a 14; bloqueia o STEP-SOC-01) em [social §15](social/README.md#15-perguntas-em-aberto). STEP-QLT-01 e 02 sem perguntas. P-03 a P-10 aguardam decisão do usuário (não bloqueiam nada).

**Fase 5 (2026-12-30):** Q-SOC-1 a Q-SOC-11 respondidas; fase 5 concluída (STEP-SOC-10 no PR #96, merge `b96ef3a`). P-03 a P-10 continuam não decididas.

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
| S-PRS-2 | Em grupo, ✓✓ só quando todos os membros que contam leram: ativos que entraram até o horário da mensagem e não saíram, exceto o autor (reescrita em 2026-12-21, Q-PRS-2 = A, BR-PRS-008). |
| S-MSG-1 | Editar em até 15 min; apagar para todos em até 60 min. |
| S-MSG-2 | "Apagar para todos" remove o texto do banco (exceção à Q8, por ação do autor). |
| S-ATT-1 | Imagem completa de até 150 KB / 1024 px; miniatura de até 4 KB (alterada pela BA-9). |
| S-ATT-2 a S-ATT-5 | Prazo de 15 s para imagem; sem edição na prévia; imagem baixada só na memória; legenda na busca. **Aceitas sem objeção em 2026-12-18** ([attachments §12](attachments/README.md#12-suposições)). |

**Confirmadas em 2026-12-21 (Q-MSG-4 = A):** S-MSG-3 (as ações de MSG pedem conexão no toque) e S-MSG-4 (o visualizador fecha se a imagem aberta é apagada para todos). Ver [message-and-conversation-management §12](message-and-conversation-management/README.md#12-suposições).

**Confirmadas em 2026-12-21 (Q-MSG-5, Q-GRP-2 e Q-PRS-3 = A):** S-MSG-5 ("Arquivadas (n)" só com n ≥ 1), S-GRP-1 (promoção simultânea sem efeito e sem erro), S-PRS-3 (ordem dos nomes de quem digita), S-PRS-4 ("digitando" visível a todos os membros ativos do grupo; §3 de PRS corrigido), S-PRS-5 (sem membro que conte, fica ✓).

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
| 2026-12-18 | **STEP-ATT-02 e 03 concluídos; imagens concluídas (ATT)** | STEP-ATT-01 no `master` (PR #59); STEP-ATT-02 e 03 juntos no PR #60 (7b64aeb, merge 17c4520), com teste manual do dono aprovado; correção do rótulo de status do visualizador no PR #61 (b475811, merge 26684f7). Status da §4 e da primeira linha corrigidos. Nenhuma regra alterada. |
| 2026-12-18 | **Planejamento do restante da fase 3 (GRP, PRS, MSG, PSH, DSG)** | Pedido do usuário: "analisar a ordem de implementação. Não implementar nada agora". Adicionada a §13 em presence-and-read-receipts (STEP-PRS-01 a 03), message-and-conversation-management (STEP-MSG-01 a 05) e push-notifications (STEP-PSH-01), com seções renumeradas para 15; STEP-GRP-03 a 05 em group-chats; STEP-DSG-10 a 12 em design-refresh. §4.3 completada (ondas 13–16, ordem sequencial, dados, design, custo, paralelismo). Abertas Q-F3-1, Q-GRP-1, Q-PSH-1, Q-PRS-1, Q-PRS-2, Q-MSG-1 a Q-MSG-4 e Q-DSG-1 (§7). Suposições novas a confirmar: S-MSG-3 e S-MSG-4. Nenhuma regra de negócio alterada; nada implementado. |
| 2026-12-21 | **Respostas do planejamento do restante da fase 3** | Resposta do usuário: "todas as recomendadas". Q-F3-1 = A (ondas 13–16 como na §4.3) · Q-GRP-1 = A (criada a FR-GRP-007 e a BR-GRP-012: promover sem rebaixar, "{ator} tornou {nome} administrador") · Q-PSH-1 = A (BR-PSH-005: aviso só quando me adicionam ou me incluem na criação) · Q-PRS-1 = A (BR-PRS-007: "Ana está digitando…", "Ana e Bruno estão digitando…", "3 pessoas estão digitando…") · Q-PRS-2 = A (BR-PRS-008 e S-PRS-2 reescrita: contam só membros que entraram antes da mensagem e não saíram) · Q-MSG-1 = A (BR-MSG-007: mensagem de sistema só com "Apagar para mim") · Q-MSG-2 = B (BR-MSG-008: arquivada com não lidas conta no badge; "Arquivadas (n)" = nº de conversas arquivadas) · Q-MSG-3 = B (BR-MSG-009: prévia sem texto até a próxima mensagem) · Q-MSG-4 = A (S-MSG-3 e S-MSG-4 confirmadas) · Q-DSG-1 = A (verificação do STEP-DSG-08 junto com a do STEP-DSG-10, no fim da fase 3). Coluna "Bloqueado por" e status da §4 atualizados; fase 3 pronta para começar pela onda 13 (próximo: STEP-PSH-01), com a rodada do UI para PRS e MSG recomendada antes. Novas suposições a confirmar, sem bloquear o início: S-MSG-5 (Q-MSG-5), S-GRP-1 (Q-GRP-2), S-PRS-3 a 5 (Q-PRS-3). Pendência técnica para o DADOS no STEP-MSG-01 (como saber que a última mensagem foi escondida). Nada implementado. |
| 2026-12-21 | **Confirmações da fase 3; início do STEP-PSH-01** | Resposta do usuário: "aceito todas as recomendações". Q-MSG-5 = A (S-MSG-5) · Q-GRP-2 = A (S-GRP-1) · Q-PRS-3 = A (S-PRS-3, S-PRS-4, S-PRS-5; §3 de PRS corrigido). Notas de "Bloqueado por" da §4.3 retiradas; nenhuma pergunta em aberto. Na mesma mensagem o usuário mandou começar o STEP-PSH-01: status Em andamento (2026-12-21). |
| 2026-12-21 | **Perguntas do design do STEP-PSH-01 (PSH)** | Perguntas P-PSH-D1 a D3 do `ui-designer-senior` (design-refresh §10). Resposta do usuário: "1A 2A 3B". Criados em [push-notifications](push-notifications/README.md): BR-PSH-006 (mensagens que chegam na volta da conexão não geram faixa; só contadores), BR-PSH-007 (com ActionSheet, prévia de imagem, visualizador ou Alert aberto, não há faixa, nem depois de fechar), BR-PSH-008 (pedido recebido gera faixa mesmo com Pedidos → Recebidos na tela) e FR-PSH-004. STEP-PSH-01 continua em andamento. |
| 2026-12-21 | **STEP-PSH-01 implementado (PSH)** | Resposta do usuário: "testei manualmente. Aceito os 3 segundos. E pode fazer o commit das alterações". Criada a BR-PSH-009 em [push-notifications](push-notifications/README.md): nos 3 s após voltar ao primeiro plano ou a conexão voltar, nenhum evento gera faixa, só contadores (ligada a FR-PSH-003 e BR-PSH-006). Situação: Implementado; teste manual do dono aprovado em 2026-12-21; commit em preparação; ainda não concluído. |
| 2026-12-21 | **STEP-PSH-01 concluído (PSH)** | PR #62 mergeado no `master` (b05819b docs, 1ef3ec3 feat, merge c182ef7); marcado como concluído a pedido do usuário. Próximo na ordem sequencial: STEP-PRS-01; a rodada de design de PRS e MSG (STEP-DSG-10) está em andamento com o `ui-designer-senior`. Nenhuma regra alterada. |
| 2026-12-21 | **Rodada de design de PRS e MSG (STEP-DSG-10)** | Perguntas P-PRS-D1, P-PRS-D2 e P-MSG-D1 do `ui-designer-senior` (design-refresh §10, decisões D37 a D42). Resposta do usuário: "todas as recomendadas". Em [presence-and-read-receipts](presence-and-read-receipts/README.md): BR-PRS-009 ("visto por último" nos formatos da BR-UNR-004: "terça às 14:05", "em 05/11/2026 às 14:05"; exemplo do FR-PRS-001 corrigido) e BR-PRS-010 (chaves de privacidade exigem conexão). Em [message-and-conversation-management](message-and-conversation-management/README.md): BR-MSG-010 ("Arquivadas (n)" em negrito com não lidas), BR-MSG-011 (balão não selecionável por partes; "Copiar" copia tudo) e BR-MSG-012 (menus ao segurar, sem deslizar; "Desfazer" ao arquivar). Escolhas de design informadas ao usuário, sem pedido de mudança. |
| 2026-12-21 | **STEP-PRS-01 concluído (PRS); início do STEP-MSG-01** | PR #63 mergeado no `master` (997331d docs, 1404f90 feat, merge a69a0fb); teste manual do dono aprovado; regras de `presence` e `privacySettings` publicadas em `teams-fc3ac`. Decisão do usuário: a chave "Mostrar online e visto por último" só muda depois da confirmação do servidor, sem mudança otimista (BR-PRS-010). STEP-MSG-01 em andamento; depois dele, na ordem sequencial: STEP-MSG-04. Nenhuma outra regra alterada. |
| 2026-12-21 | **STEP-MSG-01 implementado (MSG)** | Resposta do usuário: "pode fazer commit ja testei, ode abrir o PR". Situação: Implementado; teste manual do dono aprovado em 2026-12-21; regras publicadas em `teams-fc3ac` em 2026-12-21; commit em preparação. Decisões do usuário: `expo-clipboard` para "Copiar"; S2 (falha ao ler as escondidas → erro do chat com "Tentar de novo", nunca as escondidas); "Apagar" só depois que o resumo carregou. Limitação L-MSG-1 sem decisão: aberta a Q-MSG-6 (§7). |
| 2026-12-21 | **STEP-MSG-01 concluído (MSG); início do STEP-MSG-04** | PR #64 mergeado no `master` (7e49c04 docs, f69bd4a feat, merge 0231e60). O usuário autorizou começar o STEP-MSG-04: Em andamento (2026-12-21); depois dele, STEP-MSG-05. Q-MSG-6 continua aberta. Nenhuma regra alterada. |
| 2026-12-21 | **D-PSH-1 — aviso de mensagem em conversa arquivada (PSH, MSG)** | Pergunta do `data-architect-nosql-senior` no STEP-MSG-04 (toda mensagem nova desarquiva, então a exclusão das arquivadas da BR-PSH-002 só afetaria a primeira mensagem). Resposta do usuário: "A": essa mensagem gera aviso no app normalmente, porque a conversa volta para a lista principal. BR-PSH-002 reescrita em [push-notifications](push-notifications/README.md); STEP-MSG-04 sem trabalho de avisos. Q-MSG-6 continua aberta. |
| 2026-12-21 | **Q-MSG-6 = A (MSG)** | Resposta do usuário: "sim, vale para as duas". A limitação L-MSG-1 (conexão cai entre a conferência e a resposta) é aceita como exceção da S-MSG-3: a gravação fica na fila do Firebase, a tela mostra o estado final, aos 10 s aparece "Sem conexão com a internet." e a gravação é aplicada quando a conexão volta. Vale para apagar para mim, arquivar, desarquivar e apagar conversa; não para editar e apagar para todos (prazo conferido na chegada, a tratar nos STEP-MSG-02 e 03). Sem perguntas em aberto. |
| 2026-12-21 | **D-MSG-1 — conversa arquivada continua arquivada (MSG, PSH)** | Pedido do usuário durante o STEP-MSG-04 (implementado, sem commit nem teste do dono): "Se a conversa estiver arquivada, e eu receber uma mensagem na ocnvertsa arquivada, quero que a conversa continue arquivada, mas apareca um numero indicando na linha de arquivada indicando a quantidade de ocnversas arquivadas que tem mensagens. Mensagens arquivadas tambem não enviam push notifications." BR-MSG-004 reescrita (mensagem recebida não desarquiva), BR-MSG-010 reescrita (linha "Arquivadas" com o nº de conversas arquivadas com não lidas; substitui a P-MSG-D1 = C), BR-PSH-002 volta a excluir arquivadas dos avisos no app (substitui a D-PSH-1), BR-MSG-008 em revisão. Abertas Q-MSG-7 a Q-MSG-10 (§7). O STEP-MSG-04 precisa de ajuste do DADOS e do MOB depois das respostas. |
| 2026-12-21 | **Q-MSG-7 a Q-MSG-10 = A (MSG, UNR)** | Resposta do usuário: "7A 8A 9A 10A". Arquivadas não contam no badge da aba Conversas (BR-MSG-008; exceção na BR-UNR-003); linha só "Arquivadas" com contador à direita = nº de conversas arquivadas com não lidas, sem contador com 0 (BR-MSG-010); mensagem enviada por mim não desarquiva (BR-MSG-004); apagar conversa também desarquiva (BR-MSG-005, STEP-MSG-05). STEP-MSG-04: implementado com a regra antiga, ajuste em andamento. Sem perguntas em aberto. |
| 2026-12-21 | **STEP-MSG-04 implementado (MSG)** | Resposta do usuário: "ja testei pode abrir o PR". Situação: Implementado (regra D-MSG-1); teste manual do dono aprovado em 2026-12-21; sem mudança de regras do banco (só testes de regras); commit em preparação. Suposições aceitas: S-MSG-6 ("Não foi possível arquivar/desarquivar a conversa. Tente de novo.") e S-MSG-7 ("Desfazer" com sucesso sem novo Snackbar). |
| 2026-12-21 | **STEP-MSG-05 implementado (MSG)** | Resposta do usuário: "funcionou pode fazer o commit". Situação: Implementado; teste manual do dono aprovado em 2026-12-21; sem mudança de regras do banco (só testes de regras); commit em preparação. Suposições aceitas: S-MSG-8 (a conversa some da lista no toque; reaparece com erro se o servidor recusar), S-MSG-9 ("Conversa apagada." só após confirmação do servidor; "Não foi possível apagar a conversa. Tente de novo."), S-MSG-10 ("Apagar conversa" no "…" do chat só com resumo existente) e S-MSG-11 (volta para a tela anterior). Nota de dados aceita (W19: o dono poderia remover o próprio `clearedAt`; o app nunca faz isso). Consulta de grupo com `clearedAt` continua no STEP-GRP-03. |
| 2026-12-25 | **STEP-MSG-05 concluído (MSG); início do STEP-GRP-03 (GRP)** | PR #66 mergeado no `master` (461ad0a docs, c228867 feat, merge c4f841d). O usuário autorizou começar o STEP-GRP-03 antes do STEP-MSG-02 e 03 (Q-F3-1 = A): Em andamento (2026-12-25). Nenhuma regra alterada. |
| 2026-12-26 | **STEP-GRP-03 mergeado; início da onda 15 (GRP, MSG, PRS)** | PR #69 mergeado no `master` em 2026-12-25 (48d66c1 docs, fbba23c feat, merge 06afb47); teste manual do dono pendente, por isso não está Concluído. O usuário pediu os três passos da onda 15 em paralelo: STEP-GRP-04, STEP-MSG-02 e STEP-PRS-02 Em andamento (2026-12-26). Abertas Q-GRP-5 e Q-MSG-11. Nenhuma regra alterada. |
| 2026-12-26 | **Onda 15 implementada e testada (GRP, MSG, PRS)** | Resposta do usuário: "testei tudo, pode fazer o commit e abrir o PR das alterações" (teste conjunto no emulador). STEP-GRP-04, STEP-MSG-02 e STEP-PRS-02: Implementado; teste manual do dono aprovado em 2026-12-26; regras ainda não publicadas no projeto real; PR em preparação. Suposições aceitas: S-GRP-5 a 7, S-MSG-12 e 13, S-PRS-6. STEP-GRP-03 continua Mergeado com teste manual do dono pendente. Nenhuma regra alterada. |
| 2026-12-26 | **Onda 15 concluída; decisões da onda 16 (GRP, MSG, PRS)** | PR #70 mergeado no `master` (3e337b9 docs, b421ac1 feat, merge 7c91ac9); o coordenador conferiu em 2026-12-26 que as regras no ar em `teams-fc3ac` são iguais ao `database.rules.json` do `master` (onda 15 publicada, `typing` e edição incluídos). Resposta do usuário para a onda 16: "aceito recomendadas". P-GRP-D8 = A (confirmar promoção), P-GRP-D9 = Q-DM-13 = A (remover abaixo de 3, BR-GRP-016), Q-DM-12 = A (S-GRP-8), P-MSG-D3 = A (apagar para todos com a conexão caindo), P-PRS-D4 = Q-DM-11 = B (só ✓ em chat somente leitura, BR-PRS-011). Suposições do design e do DADOS confirmadas: BR-GRP-017, BR-GRP-018, BR-MSG-014, S-PRS-7 a S-PRS-10. Ordem do DADOS registrada na §4.3 e nos passos. Sem perguntas em aberto. |
| 2026-12-27 | **Onda 16 concluída (GRP, MSG, PRS)** | PR #71 mergeado no `master` (2cbd8ef docs, 9f3fa8c fix do STEP-GRP-04 "o chat não abria depois de criar o grupo / voltar travava", 49f1b68 feat, merge e662f94): STEP-GRP-05 e STEP-MSG-03 concluídos. PR #72 mergeado depois (007b09e, merge 2312fa6): STEP-PRS-03 concluído. Teste manual do dono aprovado nos três. Regras publicadas em `teams-fc3ac`: MSG-03 em 2026-12-26 e `chatReads` em 2026-12-27, conferidas iguais ao `master`. Limitações aceitas: L-PRS-1 e L-MSG-2 (§4.3). Nenhuma regra de negócio alterada. |
| 2026-12-27 | **STEP-GRP-03 concluído (GRP)** | Pergunta: "Você considera o STEP-GRP-03 testado e aprovado?" Resposta do dono: "sim". Teste manual aprovado; S-GRP-2 a S-GRP-4 aceitas ([group-chats §12](group-chats/README.md#12-suposições)). Todos os passos de funcionalidade da fase 3 concluídos. |
| 2026-12-27 | **STEP-DSG-10 e STEP-DSG-08 em revisão (DSG)** | Revisão visual do `ui-designer-senior` em andamento (Q-DSG-1 = A); os dois só ficam concluídos com a confirmação do UI. Criada a §4.4 (o que falta para fechar a fase 3 e o que a fase 4 precisa, sem planejar a fase 4). Status da primeira linha e da §4 atualizados. |
| 2026-12-27 | **Fase 3 concluída; STEP-DSG-10 e STEP-DSG-08 concluídos (DSG)** | Revisão do `ui-designer-senior` contra o `master` 2312fa6 (design §9): "pode fechar depois da verificação visual do dono", 4 desvios menores. Decisão do dono: "corrigir os 4 agora antes de fechar a fase"; 4 desvios menores corrigidos antes do fechamento (menu da mensagem de sistema só com "Apagar para mim"; texto do `SearchField` limitado a `maxFontScale.fixed`; texto dos `SelectedChips` limitado e área de toque de 48; balão com falha usando `stateOpacity.pressed`); 1654 testes passando; teste do dono no aparelho aprovado em 2026-12-27; commit das correções em preparação ("pode fazer o comit das alterações"). Botão de limpar do `SearchField` (48 só pelo `hitSlop` no Android) passa para o escopo do STEP-DSG-12. Próximo: fase 4, não iniciada. Nenhuma regra de negócio alterada. |
| 2026-12-27 | **Planejamento da fase 4 (DEL, DSG)** | Pedido do usuário: "quero dar inicio a fase 4". Revisão do account-deletion contra as fases 1 a 3; criada a §13 de [account-deletion](account-deletion/README.md) (STEP-DEL-01 a 03), definido o STEP-DSG-11 em [design-refresh](design-refresh/README.md) e criada a §4.5 (ondas 17 a 19). Novas suposições S-DEL-3 a S-DEL-11 (a confirmar) e perguntas Q-DEL-1 a Q-DEL-7. Contradição da BR-GRP-007 (lista de membros) levada à Q-DEL-1, sem mudar a regra. Nenhuma regra de negócio alterada; nenhum passo iniciado. |
| 2026-12-27 | **Respostas da fase 4 (DEL, GRP, DSG)** | Resposta do usuário: "seguir todas as recomendados". Q-DEL-1 = A (BR-GRP-007 reescrita: o excluído some da lista de membros) · Q-DEL-2 = A (BR-DEL-011) · Q-DEL-3 = A (BR-DEL-012) · Q-DEL-4 = A (BR-DEL-013) · Q-DEL-5 = B e Q-DEL-6 = A (BR-DEL-014) · Q-DEL-7 = A. S-DEL-3 a S-DEL-11 confirmadas. STEP-DEL-01 a 03 prontos para modelo de dados e design; nenhum iniciado. Notas N-DEL-1 e N-DEL-2 para o DADOS. |
| 2026-12-27 | **Perguntas do modelo de dados e do design da fase 4 (DEL, PRS)** | Resposta do usuário: "todas recomendadas". Q-DM-14 = A (BR-DEL-007 estendida a sobras em contatos e pedidos) · Q-DM-15 = A (autor no arquivo só pelo nome exibido) · bloqueios contra a conta antiga não valem para a nova com o mesmo e-mail (BR-DEL-009) · P-DEL-D1 = A · P-DEL-D2 = A (presence §9 corrigida) · P-DEL-D3 = A · P-DEL-D4 = A (BR-DEL-013). STEP-DEL-01 a 03 prontos para desenvolvimento; nenhum iniciado. |
| 2026-12-27 | **STEP-DEL-01 implementado (DEL)** | Resposta do dono: "ja testei pode fazer o commit e abrir o PR". Regras 621/621, unitários 1700/1700, tsc e lint limpos; revisão das regras pelo DADOS sem correções. Regras não publicadas em `teams-fc3ac`; concluído após merge do PR e publicação. Próximo: STEP-DEL-02, com o aval do usuário. Nenhuma regra alterada. |
| 2026-12-27 | **STEP-DEL-01 concluído; DEL-02 e 03 em paralelo (DEL)** | PR #75 mergeado (f5f9154); regras 917fd52 publicadas em `teams-fc3ac` a pedido do usuário. DEL-02 e DEL-03 em andamento em paralelo, juntados para um só teste do dono e um só PR com dois commits em ordem (decisão do usuário). Suposições do arquivo exportado conferidas: S-DEL-12 nova e Q-DEL-8 aberta ([account-deletion §15](account-deletion/README.md#15-perguntas-em-aberto)). Nenhuma regra alterada. |
| 2026-12-27 | **Q-DEL-8 = B e S-DEL-12 (DEL)** | Resposta do usuário: "seguir as recomendações". Arquivo exportado apagado na próxima exportação, ao sair da conta ou na exclusão; mensagem de sistema no arquivo sem autor. Sem perguntas em aberto. |
| 2026-12-28 | **STEP-DEL-02 e 03 implementados (DEL)** | Resposta do dono: "esta a funcionar, pode abrir o Pr com esta alteração. Se for necessario tambem pode publicar as alteração no firebase real". Unitários 1839/1839, regras 667/667, tsc e lint limpos; revisão das regras pelo DADOS sem pendências. Limitações aceitas L-DEL-1 a L-DEL-4 ([account-deletion §13](account-deletion/README.md#13-ordem-de-implementação)). Falta merge do PR e publicação das regras do DEL-02. Próximo: STEP-DSG-11, depois STEP-DSG-12. Nenhuma regra alterada. |
| 2026-12-28 | **STEP-DEL-02 e 03 concluídos; início do STEP-DSG-11 (DEL, DSG)** | PR #76 mergeado (4e25a39, merge e42598e); regras publicadas em `teams-fc3ac` com a autorização do usuário, iguais ao `master`. Todos os passos de DEL concluídos. STEP-DSG-11 iniciado com o aval do usuário ("sim"). Nenhuma regra alterada. |
| 2026-12-28 | **STEP-DSG-11 implementado (DSG)** | Revisão do `ui-designer-senior`: 3 desvios menores e 1 detalhe; decisão do dono: "sim , pode corrigir". Corrigidos; 1848 testes, tsc e lint limpos; teste do dono aprovado ("testei pode fazer o commit e abrir o pr"). Fase 4 concluída com o merge do PR. Próximo: STEP-DSG-12, com o aval do usuário. Nenhuma regra alterada. |
| 2026-12-28 | **Fase 4 concluída; STEP-DSG-12 implementado (DSG)** | STEP-DSG-11 concluído (PR mergeado). STEP-DSG-12 (limpeza final) implementado: imagens antigas apagadas, `SearchField` com 48 sem `hitSlop`, `StateView`, `NewMessagesButton`, `NoticeBanner`; 1855 testes; confirmado pelo UI; teste do dono aprovado ("testei pode fazer o commit"). Com o merge do PR, fases 1 a 4 e STEP-DSG-01 a 12 completos. Fica só o STEP-REQ-02 no backlog (adiado em 2026-12-14). Nenhuma regra alterada. |
| 2026-12-28 | **STEP-DSG-12 concluído; STEP-REQ-02 cancelado (DSG, REQ)** | PR #78 mergeado (`master` f32555b): STEP-DSG-12 e a renovação de design concluídos. Decisão do usuário sobre o STEP-REQ-02: "não vou fazer essas alterações", "poe cancelar nos requistos". Cancelados FR-REQ-006, BR-REQ-005, BR-REQ-007, BR-REQ-009 e `declinedRequests` ([contact-requests](contact-requests/README.md)). Nada resta a fazer nos requisitos. |
| 2026-12-28 | **Propostas pós-fase 4 (P-01 a P-10)** | Pedido do usuário: "o que tem para ser feito mais neste projeto do que foi planejado". Propostas em [proposals/2026-12-28-pos-fase-4.md](proposals/2026-12-28-pos-fase-4.md). Aprovadas P-01 e P-02 (13A), README em inglês; P-03 a P-10 não decididas. Criado [portfolio-and-ci](portfolio-and-ci/README.md) (STEP-QLT-01 e 02). |
| 2026-12-28 | **Fase 5 — área social inspirada no Orkut (SOC)** | Respostas do usuário: "1A 2A 3A 4A 5B 6A 7A 8A 9B 10A 12A 13A 14A", "6 limite por pessoa 50 fotos.", "11A". Só contatos; perfil + Novidades; sem comunidades, avaliações e fã; visitantes opt-in e recíprocos; 1 foto por postagem e 50 por pessoa; álbum automático; não contato com nome e iniciais; denúncia que esconde, bloqueia e grava para o console; exclusão apaga todo o conteúdo social; 1 depoimento por autor com nova aprovação ao editar; curtidas só em postagens; README e CI antes; aba nova. Criado [social](social/README.md) (FR-SOC-001 a 017, BR-SOC-001 a 016, STEP-SOC-00 a 10) e a §4.6 (ondas 20 a 27). Abertas Q-SOC-1 e Q-SOC-2. |
| 2026-12-30 | **STEP-SOC-09 concluído; STEP-SOC-10 implementado; fase 5 concluída (SOC)** | STEP-SOC-09: PR #95 mergeado (merge `ffb5723`), regras publicadas em `teams-fc3ac` em 2026-12-30, teste do dono aprovado. STEP-SOC-10: revisão do UI com 11 desvios (R-SOC-1 a 11), todos corrigidos (R-SOC-5 = A, escopo = A; "fazer o recomendado"); README atualizado; sem mudança de regras; teste do dono aprovado ("ja testei pode abrir o PR"); PR em preparação. Área social e fase 5 concluídas; P-03 a P-10 não decididas. |
| 2026-12-30 | **STEP-SOC-10 concluído (SOC)** | PR #96 mergeado (merge `b96ef3a`). Fase 5 concluída. |
| 2026-12-31 | **Fase 6 planejada (MUT, PIN)** | Resposta do usuário: "pode seguir com silenciar a conversar e fixar a conversa, recomendadas". P-06 e P-05 aprovadas; requisitos em [mute-conversations](mute-conversations/README.md) e [pinned-conversations](pinned-conversations/README.md) com a opção recomendada nas Q-MUT-1 a 6 e Q-PIN-1 a 5. Notas de exceção na BR-PSH-002, BR-UNR-003 e FR-SOC-018 (valem a partir do STEP-MUT-01). P-03, P-04 e P-07 a P-10 não decididas. |
| 2026-12-31 | **P-08 na fase 6 (MEN)** | Resposta do usuário: "pode incluir o P-08 tambem nestes requisitos." Requisitos em [mentions](mentions/README.md) (STEP-MEN-01 e 02, depois do STEP-PIN-01) com a opção recomendada nas Q-MEN-1 a 10; BR-MUT-006 reescrita (menção fura o silêncio a partir do STEP-MEN-02). P-03, P-04, P-07, P-09 e P-10 não decididas. |
| 2026-12-31 | **Fase 6 confirmada; novo pedido DSC** | Pergunta: "Você confirma as 21 respostas recomendadas ... e posso começar o modelo de dados e o design da fase 6 em paralelo?" Resposta: "sim". Novo pedido: "Quero que quando for adicionar algum contato eu possa pesquisar e va aparecendo os contatos que existem na aplicação no geral, mas que tambem tenha disponivel uma lista de usuarios que eu possa adicionar como sugestões. è possivel ?" → [user-discovery](user-discovery/README.md) (rascunho; Q-DSC-1 a 14 em aberto; fase 7 proposta). |
| 2026-12-31 | **Fase 7 aprovada (DSC)** | Pergunta: "Quais são as suas respostas para as perguntas Q-DSC-1 a Q-DSC-14?" Resposta: "todas recomendadas" (todas = A). Fase 7 depois da fase 6 (§4.8). Aberta a Q-DSC-15 (confirmar S-DSC-2 a 4). |
| 2026-12-31 | **Q-DM-20, Q-DSC-15, Q-UI6-1 a 3** | Pergunta: "Quais são as suas respostas para a Q-DM-20, a Q-DSC-15 e as Q-UI6-1 a Q-UI6-3?" Resposta: "sim, as recomendadas". Mentions: BR-MEN-002 (só quem o autor bloqueou fica fora; quem bloqueou o autor ignora a menção), §8 (`mentions` uid → nome; marca "@" apagada no W17). MUT: sem "Desfazer". PIN: anúncios "Conversa fixada." / "Conversa desafixada.". DSC: S-DSC-2 a 4 confirmadas. Sem perguntas em aberto nas fases 6 e 7. |
| 2026-12-31 | **Q-DM-21, Q-UI7-1 a 3 (DSC); início do STEP-MUT-01** | Pergunta: "Quais são as suas respostas para a Q-DM-21 e as Q-UI7-1 a Q-UI7-3?" Resposta: "sim, todas recomendadas" (todas = A; registradas em [user-discovery §14](user-discovery/README.md#14-registro-de-decisões)). STEP-MUT-01 em desenvolvimento desde 2026-12-31, branch `feat/mute-conversations-step-mut-01`. |
| 2026-12-31 | **STEP-MUT-01 implementado (MUT)** | Regras publicadas em `teams-fc3ac` em 2026-12-31 depois da revisão independente do DADOS (aprovada); typecheck ok, npm test 2877 ok, test:rules 1118 ok; teste do dono aprovado em 2026-12-31 ("funciona, pode abrir o PR"); PR em preparação. Sem mudança de regra de negócio. |
| 2026-12-31 | **STEP-MUT-01 concluído; início do STEP-PIN-01** | PR #97 mergeado (merge `6b0de5d`). STEP-PIN-01 em desenvolvimento, branch `feat/pinned-conversations-step-pin-01`. |
| 2026-12-31 | **STEP-PIN-01 concluído; início do STEP-MEN-01** | PR #98 mergeado (merge `fd83b50`). STEP-MEN-01 em desenvolvimento, branch `feat/mentions-step-men-01`. |
| 2026-12-31 | **STEP-MEN-01 implementado (MEN)** | Regras do MEN-01 revisadas pelo DADOS (aprovadas com notas, nada bloqueante; nota baixa D-P6-4 aceita: o nome gravado na menção não fica preso ao nome real do membro, mantido "nome como escrito"; `docs/data-model/rules-tests.md` §14.3 corrigido, mapa vazio) e publicadas em `teams-fc3ac` em 2026-12-31 ("Deploy complete", sem mudança depois); typecheck 0 erros, npm test 3035 ok (186 suítes), test:rules 1169 ok (0 falhas; 37 de menções), lint 0 erros (3 avisos antigos); correções no passo: edição que muda só as menções agora é gravada (BR-MEN-008); menções mantidas quando o rascunho volta (sair da edição, cancelar imagem, texto devolvido); UI corrigiu `docs/design/phase-6/README.md:82` (a lista esconde só quem eu bloqueei; BR-MEN-002, Q-DM-20 = A); teste do dono no aparelho com o plano manual de 15 itens aprovado em 2026-12-31; PR em preparação. Sem mudança de regra de negócio. |
| 2026-12-31 | **STEP-MEN-01 concluído; início do STEP-MEN-02** | PR #99 mergeado (merge `a0c9b47`). STEP-MEN-02 em desenvolvimento, branch `feat/mentions-step-men-02`. |
| 2026-12-31 | **STEP-MEN-02 implementado (MEN); fase 6 verificada** | Regras da marca (`lastMentionAt` / `lastMentionBy`) revisadas pelo DADOS (aprovadas com notas, nada bloqueante; notas baixas: app antigo não limpa a marca no W17/W19; W22 junto com menção na mesma gravação deixa marca para membro recém-removido, aceito como baixo impacto, ele limpa com o W17; depois de apagar para todos a marca fica até abrir o grupo, já coberto pela S-MEN-1; `docs/data-model/rules-tests.md`:933 corrigido) e publicadas em `teams-fc3ac` em 2026-12-31 ("Deploy complete", sem mudança depois); typecheck 0 erros, npm test 3079 ok (187 suítes), test:rules 1197 ok (0 falhas; inclui 8 casos extras do DADOS), lint 0 erros (3 avisos antigos); teste do dono no aparelho com o plano manual de 12 itens aprovado em 2026-12-31; PR em preparação. Sem mudança de regra de negócio. Fase 6 (MUT, PIN, MEN) completa após o merge deste PR. |
