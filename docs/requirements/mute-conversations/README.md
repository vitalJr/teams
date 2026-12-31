# Silenciar conversa (P-06)

> Responsável: `business-analyst-senior`. Criado em 2026-12-31 (fase 6).
> Status: **requisitos escritos; Q-MUT-1 a Q-MUT-6 com a opção recomendada aplicada** (resposta do usuário em 2026-12-31: "pode seguir com silenciar a conversar e fixar a conversa, recomendadas"). Respostas confirmadas pelo usuário em 2026-12-31 ("sim", §14). STEP-MUT-01 **concluído** (PR #97, merge `6b0de5d`, 2026-12-31; branch `feat/mute-conversations-step-mut-01`): regras publicadas em `teams-fc3ac` em 2026-12-31 depois da revisão independente do DADOS (aprovada); typecheck ok, npm test 2877 ok, test:rules 1118 ok; teste do dono aprovado em 2026-12-31 ("funciona, pode abrir o PR").
> Origem: [proposals/2026-12-28-pos-fase-4.md](../proposals/2026-12-28-pos-fase-4.md), P-06.

## 1. Visão geral

**Objetivo.** Deixar o usuário calar os avisos de uma conversa (1:1 ou grupo) sem sair dela, sem arquivá-la e sem bloquear ninguém.
**Problema.** Hoje a única forma de parar as faixas de uma conversa movimentada é arquivá-la (BR-PSH-002), o que a tira da lista principal.
**Sucesso.** (1) Uma conversa silenciada não gera nenhuma faixa (0 faixas em 10 mensagens de teste). (2) Ela continua na lista principal, com o contador de não lidas na linha. (3) Ela não aumenta o número do ícone de conversas. (4) Silenciar e reativar levam 1 toque a partir do menu da conversa.

## 2. Glossário

| Termo | Significado |
|---|---|
| Silenciar | Ação individual (o outro não sabe) que tira as faixas de aviso de uma conversa e a tira do número do ícone de conversas. |
| Conversa silenciada | Conversa com `mutedAt` no meu resumo (`conversations/{eu}/{chatId}`). |
| Reativar avisos | Ação que tira o silêncio. |
| Faixa | Aviso dentro do app (FR-PSH-001). Não há push com o app fechado. |
| Ícone de conversas | Ícone no cabeçalho da aba Novidades com o número de conversas com não lidas (FR-SOC-018, BR-SOC-017). |

## 3. Usuários e permissões

- Qualquer usuário logado silencia e reativa **as próprias** conversas (1:1 e grupo, inclusive as somente leitura, com bloqueio, de ex-contato ou de grupo de que saí).
- Só o dono do resumo lê e grava `mutedAt`. Os outros participantes não sabem que a conversa foi silenciada.

## 4. Escopo

**Incluído:** silenciar e reativar no menu da conversa (segurar a linha, BR-MSG-012) e no "Mais opções" (…) do chat; marca de silenciada na linha e no chat; sem faixa; fora do número do ícone; mesmas regras em 1:1 e grupo; sincronizado entre aparelhos.
**Fora do escopo:** prazos de silêncio (8 h, 1 semana; Q-MUT-1 = A); silenciar avisos da área social ou silenciar uma pessoa (Q-MUT-3 = A); menções que furam o silêncio (entram no STEP-MEN-02, BR-MUT-006); push com o app fechado (não existe).

## 5. Fluxos

**Silenciar (lista):** lista de conversas (ícone de conversas) → segurar a linha → "Silenciar" → grava `mutedAt` → "Conversa silenciada." → a linha mostra a marca de silenciada.
**Silenciar (chat):** chat → "Mais opções" (…) → "Silenciar" → mesmo efeito.
**Reativar:** mesmo menu, agora com "Reativar avisos" → apaga `mutedAt` → "Avisos reativados." → a marca some.
**Alternativo, sem conexão:** nada muda; "Sem conexão com a internet." (mesmo padrão da S-MSG-3).

## 6. Requisitos funcionais

**FR-MUT-001 — Silenciar e reativar** (BR-MUT-001, 002, 007) — *STEP-MUT-01.*
Como usuário, quero silenciar uma conversa, para não ser interrompido por ela sem precisar arquivá-la.
- Dado uma conversa não silenciada, quando seguro a linha (ou abro "Mais opções" no chat), então vejo "Silenciar"; quando toco, então a conversa fica silenciada, vejo "Conversa silenciada." e a linha mostra a marca de silenciada.
- Dado uma conversa silenciada, então o mesmo menu mostra "Reativar avisos" no lugar de "Silenciar"; quando toco, então a marca some e vejo "Avisos reativados.".
- Dado uma conversa arquivada, quando seguro a linha dentro de "Arquivadas", então também vejo "Silenciar" ou "Reativar avisos"; ao desarquivar, o silêncio continua (BR-MUT-005).
- Dado um grupo de que saí, uma conversa somente leitura (ex-contato) ou com bloqueio, então "Silenciar" / "Reativar avisos" também aparece.
- Dado que estou sem conexão, quando toco em "Silenciar" ou "Reativar avisos", então nada muda e vejo "Sem conexão com a internet.".
- Dado que silenciei no aparelho 1, quando abro o app no aparelho 2, então a conversa aparece silenciada lá também.
- Dado que o resumo da conversa ainda não carregou, então "Silenciar" não aparece no "Mais opções" do chat (mesma regra de "Apagar conversa", S-MSG-10).

**FR-MUT-002 — Sem faixa de conversa silenciada** (BR-MUT-003, 006) — *STEP-MUT-01.*
Como usuário, quero não ver faixa de uma conversa silenciada, para não ser interrompido.
- Dado que silenciei a conversa com Bruno, quando Bruno envia "oi", então não vejo faixa; o contador da linha sobe 1 e a mensagem aparece no chat.
- Dado que silenciei o grupo "Projeto", quando Ana envia uma mensagem ou me adiciona de novo depois de eu ter saído, então não vejo faixa (Q-MUT-4 = A).
- Dado que reativei os avisos, quando Bruno envia "oi", então vejo a faixa como hoje (FR-PSH-001).
- Dado que a conversa está silenciada, então nada muda em pedidos (FR-PSH-002) nem nos avisos da área social (BR-SOC-013; Q-MUT-3 = A).

**FR-MUT-003 — Silenciada fora do número do ícone** (BR-MUT-004) — *STEP-MUT-01.*
Como usuário, quero que uma conversa silenciada não aumente o número do ícone de conversas, para que esse número mostre só o que me interessa.
- Dado 2 conversas com não lidas, 1 delas silenciada, então o ícone de conversas mostra "1" e o rótulo acessível é "Conversas, 1 não lida".
- Dado que só conversas silenciadas têm não lidas, então o ícone não mostra número (rótulo "Conversas").
- Dado uma conversa silenciada com 4 não lidas, então a linha mostra o contador "4" numa cor neutra (definida pelo UI) e o rótulo acessível da linha inclui "silenciada".
- Dado uma conversa arquivada e silenciada com não lidas, então ela continua contando no número da linha "Arquivadas" (BR-MSG-010), como qualquer arquivada.

## 7. Regras de negócio

- **BR-MUT-001 — Individual e sem prazo (Q-MUT-1 = A).** Silenciar vale só para mim e só para aquela conversa, até eu tocar em "Reativar avisos". Não há prazo. Exemplo: silencio "Projeto" em 2027-01-02; em 2027-03-01 continua silenciado.
- **BR-MUT-002 — Gravação.** Silenciar grava `mutedAt` = horário do servidor no meu resumo; reativar apaga `mutedAt`. Silenciada ⇔ `mutedAt` existe. Só o dono do resumo grava.
- **BR-MUT-003 — Sem faixa.** Nenhuma mensagem de uma conversa silenciada gera faixa: texto, imagem e mensagens de sistema sobre mim (BR-PSH-005; Q-MUT-4 = A). Exceção nova à BR-PSH-002, que passa a dizer: "não há aviso de ... conversas arquivadas e de conversas silenciadas (BR-MUT-003)". As demais regras de aviso (BR-PSH-003 a 009) não mudam para as conversas não silenciadas.
- **BR-MUT-004 — Número do ícone (Q-MUT-2 = A).** O ícone de conversas (FR-SOC-018) conta conversas com pelo menos 1 não lida, **exceto as arquivadas e as silenciadas**. Exceção nova à BR-UNR-003. O contador da linha da conversa silenciada continua aparecendo (mesma contagem da BR-UNR-001 e 002), em cor neutra. Exemplo: 3 conversas com não lidas, 1 silenciada e 1 arquivada → ícone "1"; linha "Arquivadas" com "1".
- **BR-MUT-005 — Relação com outras ações.** Arquivar e desarquivar não mudam o silêncio. "Apagar conversa" (BR-MSG-005) não tira o silêncio (Q-MUT-5 = A). Sair do grupo, ser removido, bloquear, ser bloqueado ou o outro excluir a conta não mudam o silêncio. Exemplo: silencio e arquivo "Projeto"; desarquivo → continua silenciado.
- **BR-MUT-006 — Menções (P-08).** No STEP-MUT-01 nada fura o silêncio. A partir do STEP-MEN-02, uma menção a mim num grupo silenciado gera faixa ([mentions](../mentions/README.md) BR-MEN-006, Q-MEN-2 = A, 2026-12-31); as outras mensagens continuam sem faixa.
- **BR-MUT-007 — Textos.** Menu: "Silenciar" / "Reativar avisos". Confirmações (mesmo componente de "Conversa arquivada."): "Conversa silenciada." / "Avisos reativados.", **sem "Desfazer"** (Q-UI6-2 = A; reativar é pelo mesmo menu). Sem conexão: "Sem conexão com a internet.". Rótulo acessível da linha: o de hoje + ", silenciada".
- **BR-MUT-008 — Exclusão e exportação (Q-MUT-6 = A).** Na exclusão de conta, `mutedAt` sai junto com os meus resumos (W30). "Baixar meus dados" (BR-DEL-014) não inclui o silêncio, como não inclui arquivar hoje.

## 8. Dados

| Entidade | Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|---|
| Resumo da conversa `conversations/{uid}/{chatId}` | `mutedAt` | número (horário do servidor) | opcional | Só o dono grava; valor = horário do servidor ou removido. Ignorado por versões antigas do app. |

Nenhuma entidade nova. O DADOS confirma que o W30 já apaga `conversations/{eu}` inteiro e que nenhuma escrita existente (W11 a W25, W18, W19) apaga ou recusa `mutedAt`.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Sem conexão ao silenciar ou reativar | Nada muda; "Sem conexão com a internet.". |
| Gravação negada ou falha | Nada muda; "Não foi possível silenciar a conversa. Tente de novo." ou "Não foi possível reativar os avisos. Tente de novo." (mesmo padrão de arquivar). |
| Dois aparelhos: silencio num e reativo no outro | Vale a última gravação; os dois mostram o mesmo estado em até 5 s. |
| Mensagem chega enquanto o silêncio está sendo gravado | Pode gerar 1 faixa; aceito. |
| Conversa silenciada aberta | Igual a hoje: sem faixa e `lastReadAt` atualizado. |
| Busca na lista de conversas | Resultados mostram a marca de silenciada. |
| Versão antiga do app | Ignora `mutedAt`: mostra faixas e conta no número. Aceito (só o dono usa). |

## 10. Integrações

Nenhuma. Só app e Security Rules (Spark, Expo Go).

## 11. Requisitos não funcionais

- Acessibilidade: marca de silenciada com rótulo; "Silenciar" e "Reativar avisos" alcançáveis pelo leitor de tela; contraste do contador neutro AA nos temas claro e escuro.
- Desempenho: o estado aparece na linha em até 1 s depois da gravação; sem leitura nova além do resumo que a lista já assina.
- Plataformas: iOS e Android (Expo Go).

## 12. Suposições

| ID | Suposição | Situação |
|---|---|---|
| S-MUT-1 | O lugar exato da marca de silenciada (linha e cabeçalho do chat) e a cor neutra do contador ficam com o UI. | Proposta pela analista; não muda regra. |
| S-MUT-2 | Uma faixa que já está na tela quando silencio continua até o fim dos 4 s (BR-PSH-003). | Proposta pela analista. |

## 13. Ordem de implementação

**Regressão em todo passo (RG):** a da §4.1 do [índice](../README.md), mais o que o passo lista.

| Passo | Título | FR / BR | Depende de | Agentes | Paralelo com |
|---|---|---|---|---|---|
| STEP-MUT-01 | Silenciar conversa — **concluído** (PR #97, merge `6b0de5d`) | FR-MUT-001 a 003; BR-MUT-001 a 008 | fase 5 concluída | DADOS, UI, MOB | — (antes do STEP-PIN-01: mesmo menu e mesma regra de `conversations`) |

### STEP-MUT-01 — Silenciar conversa
- **Escopo:** DADOS: aceitar `mutedAt` em `conversations/{uid}/{chatId}` (só o dono, horário do servidor ou removido), testes de regras, Zod; conferir W18, W19 e W30. UI: itens do menu, marca na linha e no chat, contador neutro, rótulos. MOB: menu da lista e do chat, filtro nas faixas (BR-MUT-003), número do ícone (BR-MUT-004), testes. Regras publicadas antes do app (dado primeiro).
- **Depende de:** fase 5 concluída (STEP-SOC-10).
- **Agentes:** DADOS, UI, MOB.
- **O que deve continuar funcionando:** RG; faixas de mensagens 1:1 e grupo e de pedidos (PSH); faixas sociais (BR-SOC-013); arquivar, desarquivar, "Desfazer" e "Apagar conversa" (MSG); número do ícone de conversas e da linha "Arquivadas"; não lidas e `lastReadAt` (UNR); exclusão de conta e "Baixar meus dados".
- **Como verificar:** critérios da FR-MUT-001 a 003; testes de regras (só o dono grava; só horário do servidor; outro participante não lê nem grava); testes unitários do filtro de faixa e da contagem do ícone (exemplo da BR-MUT-004); teste do dono com 2 contas (1:1 e grupo).
- **Situação (2026-12-31):** regras publicadas em `teams-fc3ac` em 2026-12-31 depois da revisão independente do DADOS (aprovada); typecheck ok, npm test 2877 ok, test:rules 1118 ok; teste do dono aprovado em 2026-12-31 ("funciona, pode abrir o PR"); concluído com o PR #97 (merge `6b0de5d`, 2026-12-31).
- **Riscos e rollback:** baixo. Risco de esconder faixas de conversas não silenciadas → testes do filtro. Rollback: reverter o app; `mutedAt` gravado é ignorado; a regra que o aceita pode ficar.

## 14. Registro de decisões

| Data | Pergunta | Resposta |
|---|---|---|
| 2026-12-31 | Aprovação da P-06 | Usuário: "pode seguir com silenciar a conversar e fixar a conversa, recomendadas". |
| 2026-12-31 | P-08 aprovada | BR-MUT-006 reescrita: a partir do STEP-MEN-02 a menção a mim fura o silêncio (Q-MEN-2 = A). STEP-MUT-01 não muda. |
| 2026-12-31 | Q-MUT-1 a Q-MUT-6 | Opção recomendada aplicada ("recomendadas"): Q-MUT-1 = A (sem prazo); Q-MUT-2 = A (silenciada fora do número do ícone, contador da linha continua); Q-MUT-3 = A (avisos sociais não mudam); Q-MUT-4 = A (mensagens de sistema sobre mim também sem faixa); Q-MUT-5 = A ("Apagar conversa" não tira o silêncio); Q-MUT-6 = A (não entra na exportação). |
| 2026-12-31 | Confirmação das respostas recomendadas | Pergunta: "Você confirma as 21 respostas recomendadas (as 11 de silenciar e fixar e as 10 de menções), e posso começar o modelo de dados e o design da fase 6 em paralelo?" Resposta do usuário: "sim". Q-MUT-1 a 6 confirmadas; modelo de dados e design da fase 6 iniciados. |
| 2026-12-31 | Q-DM-20, Q-UI6-1 a 3 e Q-DSC-15 | Pergunta: "Quais são as suas respostas para a Q-DM-20, a Q-DSC-15 e as Q-UI6-1 a Q-UI6-3?" Resposta do usuário: "sim, as recomendadas". Q-UI6-2 = A: sem "Desfazer" depois de silenciar (BR-MUT-007). |
| 2026-12-31 | STEP-MUT-01 implementado | Regras publicadas em `teams-fc3ac` em 2026-12-31 depois da revisão independente do DADOS (aprovada); typecheck ok, npm test 2877 ok, test:rules 1118 ok; teste do dono aprovado em 2026-12-31 ("funciona, pode abrir o PR"); PR em preparação. Sem mudança de regra de negócio. |
| 2026-12-31 | STEP-MUT-01 concluído | PR #97 mergeado (merge `6b0de5d`). |

**Perguntas desta rodada (para registro):**
- **Q-MUT-1 — Prazo.** A) Sem prazo, até reativar (**recomendada**: simples, sem expiração para conferir). B) 8 h / 1 semana / sempre.
- **Q-MUT-2 — Número do ícone.** A) Silenciadas fora do número do ícone; contador da linha continua, em cor neutra (**recomendada**: silenciar é para não ser chamado). B) Contam como hoje.
- **Q-MUT-3 — Avisos sociais.** A) Só conversas; avisos sociais não mudam (**recomendada**: escopo pequeno). B) Também uma chave geral "Avisos da área social" em Conta. C) Silenciar a pessoa (conversa + avisos sociais dela).
- **Q-MUT-4 — Mensagem de sistema sobre mim em grupo silenciado.** A) Também sem faixa (**recomendada**). B) Sempre avisa.
- **Q-MUT-5 — "Apagar conversa".** A) O silêncio continua (**recomendada**: apagar mensagens não é pedir avisos). B) Tira o silêncio, como tira o arquivar.
- **Q-MUT-6 — Exportação.** A) Não entra, como arquivar hoje (**recomendada**). B) Entra como "silenciada" por conversa.

## 15. Perguntas em aberto

Nenhuma (Q-MUT-1 a 6 com a opção recomendada; §14).
