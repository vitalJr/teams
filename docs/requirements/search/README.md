# Busca em contatos e conversas

> Proposta aprovada: **#12**. Prefixo de IDs: `SRC`. Fase: **1**.
> Status: **pronto para design e desenvolvimento**.

## 1. Visão geral

**Problema.** Com muitos contatos ou conversas, não há como encontrar alguém rapidamente (lacuna G15).
**Objetivo.** Filtrar as abas Contatos e Conversas enquanto o usuário digita.
**Sucesso.** O resultado aparece em até 300 ms após cada tecla, em listas de até 1.000 itens.

## 2. Glossário

| Termo | Significado |
|---|---|
| Termo de busca | O texto digitado, sem espaços nas pontas. |
| Correspondência | O termo aparece em qualquer posição do campo pesquisado, sem diferenciar maiúsculas/minúsculas nem acentos. |

## 3. Usuários e permissões

O usuário busca apenas nas próprias listas.

## 4. Escopo

**Inclui:** campo de busca no topo das abas Contatos e Conversas.
**Fora do escopo:** busca no conteúdo das mensagens; busca de pessoas que não são contatos; busca na aba Pedidos.

## 5. Fluxos

1. O usuário toca no campo "Buscar" e digita.
2. A lista é filtrada a cada tecla.
3. O "x" do campo limpa a busca e mostra a lista completa.

## 6. Requisitos funcionais

**FR-SRC-001 — Buscar contatos** (BR-SRC-001)
- Dado os contatos "José Silva" e "Ana", quando digito "jose", então aparece só "José Silva".
- Dado que digito "@empresa.com", então aparecem os contatos cujo e-mail contém esse texto.
- Dado que nada corresponde, então vejo "Nenhum contato encontrado para "{termo}"."

**FR-SRC-002 — Buscar conversas** (BR-SRC-001)
- Dado que digito "reunião", então aparecem as conversas cujo nome ou última mensagem contém "reuniao" ou "reunião".
- Dado que nada corresponde, então vejo "Nenhuma conversa encontrada para "{termo}"."

**FR-SRC-003 — Limpar busca**
- Dado um termo digitado, quando toco no "x" ou apago todo o texto, então a lista completa volta, na ordem original.

## 7. Regras de negócio

- **BR-SRC-001.** Campos pesquisados: em Contatos, nome e e-mail; em Conversas, nome e a prévia exibida da última mensagem (o texto, ou o rótulo do app, como "Foto" ou "Mensagem apagada"). A comparação ignora maiúsculas, minúsculas e acentos ("JOSÉ" = "jose").
- **BR-SRC-002.** Um termo vazio ou só com espaços equivale a não ter busca.
- **BR-SRC-003.** O resultado mantém a ordem da lista original: alfabética em Contatos e por data em Conversas.
- **BR-SRC-004.** A busca é local, sobre os dados já carregados, e funciona sem internet.

## 8. Dados

Nenhuma mudança no banco.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Nova mensagem chega durante a busca | A lista filtrada é atualizada em tempo real. |
| Trocar de aba | O termo de cada aba é mantido até sair da Home. |

## 10. Integrações

Nenhuma.

## 11. Requisitos não funcionais

- O campo tem o rótulo acessível "Buscar contatos" ou "Buscar conversas".

## 12. Suposições

- S-SRC-1 (confirmada): a busca não inclui o conteúdo das mensagens.

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = fluxos essenciais que todo passo precisa manter funcionando, no Android e no iOS: entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair (aba Conta). **DM-n** = passo n da ordem do modelo de dados ([`data-model` §11](../../data-model/README.md)). Ordem entre funcionalidades: [índice §4.1](../README.md#41-ordem-de-implementação-da-fase-1).
> Regras do banco e app do mesmo passo são publicados juntos (data-model §9). Rollback padrão: reverter o commit do passo e, se o passo mudou `database.rules.json`, publicar a versão anterior das regras.

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-SRC-01 | Busca na aba Contatos | FR-SRC-001, FR-SRC-003, BR-SRC-001 a BR-SRC-004 | — (STEP-DSG-05 já concluído) | UI, MOB | A fazer |
| STEP-SRC-02 | Busca na aba Conversas | FR-SRC-002, FR-SRC-003, BR-SRC-001 a BR-SRC-004 | STEP-SRC-01, STEP-GRP-02 | UI, MOB | A fazer |

Sem mudança no banco (§8).

### STEP-SRC-01 — Busca na aba Contatos

- **Escopo:** `SearchField` no cabeçalho de Contatos; filtro local a cada tecla por nome e e-mail, sem diferenciar maiúsculas nem acentos; ordem alfabética mantida; termo vazio ou só espaços = sem busca; "x" limpa; "Nenhum contato encontrado para "{termo}"."; o termo é mantido ao trocar de aba; rótulo acessível "Buscar contatos". A busca não aparece nos estados carregando, vazio e erro. A função de comparação fica em `src/lib/` com testes unitários, para ser reutilizada no STEP-SRC-02.
- **Depende de:** nada novo. Pode começar já, em paralelo com os passos de dados.
- **Agentes:** UI (`SearchField`), MOB.
- **O que deve continuar funcionando:** RG; abrir chat a partir de Contatos; estados da aba Contatos.
- **Pronto quando:** testes unitários cobrem "JOSÉ" = "jose", termo no meio do texto e termo só com espaços; filtro em lista de 1.000 contatos responde em até 300 ms por tecla.
- **Riscos e rollback:** só app. Rollback: reverter o commit.

### STEP-SRC-02 — Busca na aba Conversas

- **Escopo:** o mesmo campo em Conversas, filtrando por nome e pela prévia exibida (texto ou rótulo do app); ordem por data mantida; atualização em tempo real durante a busca; "Nenhuma conversa encontrada para "{termo}"."; rótulo acessível "Buscar conversas".
- **Depende de:** STEP-SRC-01 (componente e função de comparação) e STEP-GRP-02 (resumo novo, que define a lista). Recomendado depois do STEP-UNR-01, que define a prévia exibida.
- **Agentes:** UI, MOB.
- **O que deve continuar funcionando:** RG; contador, badge, datas e "Você:" (STEP-UNR-01/02, se já entregues); busca em Contatos.
- **Pronto quando:** "reuniao" encontra "reunião" na prévia; mensagem nova chegando durante a busca aparece ou some do filtro na hora.
- **Riscos e rollback:** só app. Rollback: reverter o commit.

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #12 aprovada. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q16 = A: S-SRC-1 confirmada. Documento pronto. |
| 2026-12-10 | Revisão do modelo de dados: BA-5 confirmado: a busca usa a prévia exibida, porque os rótulos não ficam no banco. |
| 2026-12-10 | Adicionada a §13 "Ordem de implementação" (fase 1), alinhada ao data-model §11 e ao design. As seções seguintes foram renumeradas (14 e 15). Nenhuma regra de negócio foi alterada. |

## 15. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
