# Fixar conversas (P-05)

> Responsável: `business-analyst-senior`. Criado em 2026-12-31 (fase 6).
> Status: **requisitos escritos; Q-PIN-1 a Q-PIN-5 com a opção recomendada aplicada** (resposta do usuário em 2026-12-31: "pode seguir com silenciar a conversar e fixar a conversa, recomendadas"). Respostas confirmadas pelo usuário em 2026-12-31 ("sim", §14). STEP-PIN-01 **concluído** (PR #98, merge `fd83b50`, 2026-12-31; branch `feat/pinned-conversations-step-pin-01`): regras do PIN-01 aprovadas sem mudança pelo DADOS e publicadas em `teams-fc3ac` em 2026-12-31 ("Deploy complete"); typecheck ok, npm test 2929 ok (183 suítes), test:rules 1132 ok (0 falhas), lint 0 erros (3 avisos antigos em `icons-base.js` dos protótipos); teste do dono no aparelho com o plano manual de 17 itens aprovado em 2026-12-31.
> Origem: [proposals/2026-12-28-pos-fase-4.md](../proposals/2026-12-28-pos-fase-4.md), P-05.

## 1. Visão geral

**Objetivo.** Deixar o usuário manter até 3 conversas no topo da lista de conversas, aberta pelo ícone de conversas da aba Novidades (FR-SOC-018).
**Problema.** Hoje a lista é ordenada só pela última mensagem (`updatedAt`); conversas importantes descem quando outras recebem mensagens.
**Sucesso.** (1) As conversas fixadas ficam no topo, abaixo da linha "Arquivadas", em qualquer momento. (2) Nunca há mais de 3 fixadas na tela. (3) Fixar e desafixar levam 1 toque a partir do menu da conversa.

## 2. Glossário

| Termo | Significado |
|---|---|
| Fixar | Ação individual (o outro não sabe) que põe uma conversa no topo da lista principal. |
| Conversa fixada | Conversa com `pinnedAt` no meu resumo (`conversations/{eu}/{chatId}`). |
| Desafixar | Ação que tira a conversa do topo; ela volta à ordem por última mensagem. |
| Lista de conversas | Tela aberta pelo ícone de conversas no cabeçalho da aba Novidades (BR-SOC-017). |

## 3. Usuários e permissões

- Qualquer usuário logado fixa e desafixa **as próprias** conversas da lista principal (1:1 e grupo, inclusive somente leitura, com bloqueio, de ex-contato ou de grupo de que saí).
- Só o dono do resumo lê e grava `pinnedAt`.

## 4. Escopo

**Incluído:** "Fixar" / "Desafixar" no menu da conversa (segurar a linha, BR-MSG-012) e no "Mais opções" (…) do chat; até 3 fixadas; seção do topo com marca de fixada; sincronizado entre aparelhos.
**Fora do escopo:** reordenar as fixadas arrastando; fixar dentro de "Arquivadas" (Q-PIN-2 = A); fixar mensagens dentro do chat; fixar na área social.

## 5. Fluxos

**Fixar:** lista de conversas → segurar a linha → "Fixar" → grava `pinnedAt` → a conversa vai para o topo, com a marca de fixada.
**Fixar pelo chat:** chat → "Mais opções" (…) → "Fixar" → mesmo efeito (ao voltar, a lista já mostra a conversa no topo).
**Desafixar:** mesmo menu, agora com "Desafixar" → apaga `pinnedAt` → a conversa volta à posição pela última mensagem.
**Alternativo, já há 3:** "Fixar" → "Você pode fixar até 3 conversas." → nada muda.
**Alternativo, arquivar uma fixada:** "Arquivar" → a conversa é desafixada e arquivada na mesma gravação.
**Alternativo, sem conexão:** nada muda; "Sem conexão com a internet.".

## 6. Requisitos funcionais

**FR-PIN-001 — Fixar e desafixar** (BR-PIN-001, 002, 003, 007) — *STEP-PIN-01.*
Como usuário, quero fixar conversas importantes, para encontrá-las sem procurar.
- Dado uma conversa da lista principal não fixada e menos de 3 fixadas, quando seguro a linha (ou abro "Mais opções" no chat) e toco em "Fixar", então a conversa vai para o topo da lista, abaixo da linha "Arquivadas", com a marca de fixada, e o leitor de tela anuncia "Conversa fixada." (BR-PIN-007).
- Dado uma conversa fixada, então o menu mostra "Desafixar"; quando toco, então ela sai do topo e volta à posição pela última mensagem, e o leitor de tela anuncia "Conversa desafixada.".
- Dado que já há 3 fixadas, quando toco em "Fixar" numa quarta, então vejo "Você pode fixar até 3 conversas." e nada muda (Q-PIN-3 = A).
- Dado uma conversa dentro de "Arquivadas", então o menu não mostra "Fixar" (Q-PIN-2 = A).
- Dado que estou sem conexão, quando toco em "Fixar" ou "Desafixar", então nada muda e vejo "Sem conexão com a internet.".
- Dado que fixei no aparelho 1, quando abro o app no aparelho 2, então a conversa aparece fixada lá também.
- Dado que o resumo da conversa ainda não carregou, então "Fixar" não aparece no "Mais opções" do chat (como S-MSG-10).

**FR-PIN-002 — Ordem da lista** (BR-PIN-004, 005) — *STEP-PIN-01.*
Como usuário, quero que as fixadas fiquem paradas no topo, para achá-las sempre no mesmo lugar.
- Dado que fixei Ana às 10:00 e depois Bruno às 10:05, então a lista mostra: "Arquivadas" (se houver), Bruno, Ana e depois as outras pela última mensagem (Q-PIN-1 = A).
- Dado que Ana (fixada) recebe uma mensagem nova, então Ana continua na mesma posição entre as fixadas; o contador e a prévia dela mudam como hoje.
- Dado que Carla (não fixada) recebe uma mensagem, então Carla sobe só até a primeira posição abaixo das fixadas.
- Dado que busco na lista, então os resultados seguem a ordem de hoje, sem seção de fixadas, cada um com a marca de fixada se for o caso.

**FR-PIN-003 — Fixar e outras ações** (BR-PIN-006) — *STEP-PIN-01.*
- Dado uma conversa fixada, quando toco em "Arquivar", então ela é arquivada e desafixada na mesma gravação; "Desfazer" a desarquiva, mas ela não volta a ficar fixada (Q-PIN-2 = A).
- Dado uma conversa fixada, quando uso "Apagar conversa", então ela continua fixada, sem prévia, até chegar mensagem nova (Q-PIN-4 = A). Esclarecimento (2026-12-31): é a única exceção à FR-MSG-006 ("some da lista"): a conversa apagada fica no bloco de fixadas com a prévia vazia e a data da última mensagem, encontrável na busca só pelo nome, e conta no limite de 3; uma conversa apagada não fixada continua sumindo da lista, como hoje. Ao desafixar uma conversa apagada sem mensagem nova, ela some da lista.
- Dado uma conversa fixada com alguém que me bloqueou, que excluiu a conta, ou um grupo de que saí ou fui removido, então ela continua fixada até eu desafixar.

## 7. Regras de negócio

- **BR-PIN-001 — Individual.** Fixar vale só para mim, sem prazo, até eu desafixar ou arquivar.
- **BR-PIN-002 — Gravação.** Fixar grava `pinnedAt` = horário do servidor no meu resumo; desafixar apaga `pinnedAt`. Fixada ⇔ `pinnedAt` existe e a conversa não está arquivada. Só o dono grava.
- **BR-PIN-003 — Limite de 3.** No máximo 3 conversas fixadas. O app confere antes de gravar (conta as fixadas que já carregou). Se houver mais de 3 com `pinnedAt` (por exemplo, dois aparelhos fixando ao mesmo tempo), o app mostra no topo só as 3 fixadas mais recentemente e trata as outras como não fixadas na ordem e no menu ("Fixar"); tocar em "Fixar" numa delas com 3 no topo mostra "Você pode fixar até 3 conversas.". Exemplo: aparelho 1 fixa D enquanto o aparelho 2 fixa E, já havendo A, B e C → topo = as 3 de `pinnedAt` mais novo.
- **BR-PIN-004 — Ordem (Q-PIN-1 = A).** Lista principal: linha "Arquivadas" (quando existe, S-MSG-5) → fixadas por `pinnedAt`, a mais recente no topo → demais por `updatedAt`, como hoje. Mensagem nova não muda a ordem das fixadas.
- **BR-PIN-005 — Busca.** Na busca da lista não há seção de fixadas; a ordem é a de hoje e a marca de fixada aparece.
- **BR-PIN-006 — Relação com outras ações.** Arquivar uma fixada a desafixa na mesma gravação (`pinnedAt` removido junto com o `archivedAt` do W18); "Desfazer" e "Desarquivar" não refixam (Q-PIN-2 = A). "Apagar conversa" não desafixa (Q-PIN-4 = A). Silenciar não muda o fixar, e vice-versa (BR-MUT-005). Bloqueio, saída do grupo, remoção e conta excluída não desafixam.
- **BR-PIN-007 — Textos.** Menu: "Fixar" / "Desafixar". Limite: "Você pode fixar até 3 conversas.". Sem conexão: "Sem conexão com a internet.". Rótulo acessível da linha: o de hoje + ", fixada". Sem confirmação visível depois de fixar (a conversa muda de lugar na hora); o leitor de tela anuncia "Conversa fixada." / "Conversa desafixada." (Q-UI6-3 = A).
- **BR-PIN-008 — Exclusão e exportação (Q-PIN-5 = A).** Na exclusão de conta, `pinnedAt` sai junto com os meus resumos (W30). "Baixar meus dados" não inclui o fixar, como não inclui arquivar e silenciar.

## 8. Dados

| Entidade | Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|---|
| Resumo da conversa `conversations/{uid}/{chatId}` | `pinnedAt` | número (horário do servidor) | opcional | Só o dono grava; valor = horário do servidor ou removido. W18 (arquivar) passa a remover `pinnedAt` junto. Ignorado por versões antigas do app. |

O limite de 3 é conferido pelo app (BR-PIN-003); o DADOS diz se a regra consegue conferir algo a mais sem custo. O DADOS confirma que o W30 apaga `conversations/{eu}` inteiro.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Sem conexão | Nada muda; "Sem conexão com a internet.". |
| Gravação negada ou falha | Nada muda; "Não foi possível fixar a conversa. Tente de novo." ou "Não foi possível desafixar a conversa. Tente de novo." (mesmo padrão de arquivar). |
| 4ª fixada | "Você pode fixar até 3 conversas."; nada muda. |
| Mais de 3 `pinnedAt` (dois aparelhos) | BR-PIN-003. |
| Conversa fixada arquivada em outro aparelho | Sai do topo e aparece em "Arquivadas" em até 5 s. |
| Lista ainda carregando | "Fixar" aparece só depois que a lista carregou (para contar as fixadas). |
| Versão antiga do app | Ignora `pinnedAt` (ordem por última mensagem). Aceito. |

## 10. Integrações

Nenhuma. Só app e Security Rules (Spark, Expo Go).

## 11. Requisitos não funcionais

- Acessibilidade: marca de fixada com rótulo; ordem lida pelo leitor de tela igual à da tela.
- Desempenho: a conversa muda de lugar em até 1 s depois da gravação; sem leitura nova além do resumo.
- Plataformas: iOS e Android (Expo Go).

## 12. Suposições

| ID | Suposição | Situação |
|---|---|---|
| S-PIN-1 | A marca de fixada (ícone de alfinete) e se há um divisor entre fixadas e as demais ficam com o UI. | Proposta pela analista; não muda regra. |

## 13. Ordem de implementação

**Regressão em todo passo (RG):** a da §4.1 do [índice](../README.md), mais o que o passo lista.

| Passo | Título | FR / BR | Depende de | Agentes | Paralelo com |
|---|---|---|---|---|---|
| STEP-PIN-01 | Fixar conversas — **concluído** (PR #98, merge `fd83b50`) | FR-PIN-001 a 003; BR-PIN-001 a 008 | STEP-MUT-01 | DADOS, UI, MOB | — |

### STEP-PIN-01 — Fixar conversas
- **Escopo:** DADOS: aceitar `pinnedAt` em `conversations/{uid}/{chatId}` (só o dono, horário do servidor ou removido); W18 remove `pinnedAt`; testes de regras, Zod; conferir W19 e W30. UI: itens do menu, marca na linha, posição abaixo de "Arquivadas", mensagem do limite. MOB: menu da lista e do chat, ordem (BR-PIN-004), limite (BR-PIN-003), arquivar desafixa, testes. Regras publicadas antes do app.
- **Depende de:** STEP-MUT-01 (mesmo menu e mesma regra de `conversations`; merges em sequência).
- **Agentes:** DADOS, UI, MOB.
- **O que deve continuar funcionando:** RG; STEP-MUT-01 (silenciar); ordem por última mensagem das não fixadas; arquivar, "Desfazer", desarquivar e "Apagar conversa"; linha "Arquivadas" e seu contador; busca na lista; número do ícone de conversas; exclusão de conta e "Baixar meus dados".
- **Como verificar:** critérios da FR-PIN-001 a 003; testes de regras (só o dono; só horário do servidor; W18 com `pinnedAt` removido); testes unitários da ordem (exemplo da FR-PIN-002), do limite e do caso de mais de 3; teste do dono com 4 conversas.
- **Riscos e rollback:** baixo. Risco de quebrar a ordem da lista → testes da ordem. Rollback: reverter o app; `pinnedAt` gravado é ignorado.

## 14. Registro de decisões

| Data | Pergunta | Resposta |
|---|---|---|
| 2026-12-31 | Aprovação da P-05 | Usuário: "pode seguir com silenciar a conversar e fixar a conversa, recomendadas". |
| 2026-12-31 | Q-PIN-1 a Q-PIN-5 | Opção recomendada aplicada ("recomendadas"): Q-PIN-1 = A (a fixada por último no topo; ordem fixa); Q-PIN-2 = A (arquivar desafixa; sem fixar em "Arquivadas"); Q-PIN-3 = A (4ª: mensagem, nada muda); Q-PIN-4 = A ("Apagar conversa" mantém fixada); Q-PIN-5 = A (não entra na exportação). |
| 2026-12-31 | Confirmação das respostas recomendadas | Pergunta: "Você confirma as 21 respostas recomendadas (as 11 de silenciar e fixar e as 10 de menções), e posso começar o modelo de dados e o design da fase 6 em paralelo?" Resposta do usuário: "sim". Q-PIN-1 a 5 confirmadas; modelo de dados e design da fase 6 iniciados. |
| 2026-12-31 | Q-DM-20, Q-UI6-1 a 3 e Q-DSC-15 | Pergunta: "Quais são as suas respostas para a Q-DM-20, a Q-DSC-15 e as Q-UI6-1 a Q-UI6-3?" Resposta do usuário: "sim, as recomendadas". Q-UI6-3 = A: só o leitor de tela anuncia "Conversa fixada." / "Conversa desafixada." (BR-PIN-007). |
| 2026-12-31 | Início do STEP-PIN-01 | STEP-MUT-01 concluído (PR #97, merge `6b0de5d`); STEP-PIN-01 em desenvolvimento, branch `feat/pinned-conversations-step-pin-01`. |
| 2026-12-31 | Esclarecimento do STEP-PIN-01 (sem regra nova) | Pergunta do desenvolvedor sobre FR-PIN-003 e Q-PIN-4 = A. Conferido pela analista: conversa fixada apagada fica no bloco de fixadas, sem prévia, com a data, buscável só pelo nome, contando no limite de 3; não fixada apagada continua sumindo (FR-MSG-006). |
| 2026-12-31 | STEP-PIN-01 implementado | Regras do PIN-01 aprovadas sem mudança pelo DADOS e publicadas em `teams-fc3ac` em 2026-12-31 ("Deploy complete"); typecheck ok, npm test 2929 ok (183 suítes), test:rules 1132 ok (0 falhas), lint 0 erros (3 avisos antigos em `icons-base.js` dos protótipos); teste do dono no aparelho com o plano manual de 17 itens aprovado em 2026-12-31; PR em preparação. Sem mudança de regra de negócio. |
| 2026-12-31 | STEP-PIN-01 concluído | PR #98 mergeado (merge `fd83b50`). |

**Perguntas desta rodada (para registro):**
- **Q-PIN-1 — Ordem entre as fixadas.** A) A fixada por último fica no topo; mensagem nova não muda a ordem (**recomendada**: posições estáveis, como no WhatsApp). B) Pela última mensagem.
- **Q-PIN-2 — Arquivar uma fixada.** A) Arquivar desafixa; não há "Fixar" em "Arquivadas" (**recomendada**: fixar e arquivar são opostos). B) Mantém e volta fixada ao desarquivar.
- **Q-PIN-3 — Quarta fixada.** A) "Você pode fixar até 3 conversas." e nada muda (**recomendada**). B) Desafixa a mais antiga e fixa a nova.
- **Q-PIN-4 — "Apagar conversa".** A) Continua fixada (**recomendada**). B) Desafixa.
- **Q-PIN-5 — Exportação.** A) Não entra, como arquivar (**recomendada**). B) Entra.

## 15. Perguntas em aberto

Nenhuma (Q-PIN-1 a 5 com a opção recomendada; §14).
