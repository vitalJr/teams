# Busca em contatos e conversas

> Proposta aprovada: **#12**. Prefixo de IDs: `SRC`. Fase: **1**.
> Status: STEP-SRC-01 e STEP-SRC-02 **prontos**. Proposta **NEW-SRC-01** (buscar conversas pelas mensagens já carregadas no aparelho, §16) **aprovada em 2026-12-11**; STEP-SRC-03 **pronto** (2026-12-11). Condições pendentes para arquivar e apagar conversa: ver §16.3.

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
- **S-SRC-2 (técnica, STEP-SRC-03, 2026-12-11):** só mensagens de texto já confirmadas pelo servidor são guardadas para a busca; mensagens pendentes ("enviando"/"falhou", message-delivery-status) não entram. Ficam as 500 mais recentes por conversa (BR-SRC-006) e a busca nas mensagens começa com 3 caracteres (BR-SRC-008).

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = fluxos essenciais que todo passo precisa manter funcionando, no Android e no iOS: entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair (aba Conta). **DM-n** = passo n da ordem do modelo de dados ([`data-model` §11](../../data-model/README.md)). Ordem entre funcionalidades: [índice §4.1](../README.md#41-ordem-de-implementação-da-fase-1).
> Regras do banco e app do mesmo passo são publicados juntos (data-model §9). Rollback padrão: reverter o commit do passo e, se o passo mudou `database.rules.json`, publicar a versão anterior das regras.

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-SRC-01 | Busca na aba Contatos | FR-SRC-001, FR-SRC-003, BR-SRC-001 a BR-SRC-004 | — (STEP-DSG-05 já concluído) | UI, MOB | Pronto |
| STEP-SRC-02 | Busca na aba Conversas | FR-SRC-002, FR-SRC-003, BR-SRC-001 a BR-SRC-004 | STEP-SRC-01, STEP-GRP-02 | UI, MOB | Pronto |
| STEP-SRC-03 | Conversas encontradas pelas mensagens já carregadas | FR-SRC-004, BR-SRC-005 a BR-SRC-010 (§16) | STEP-SRC-02, STEP-HIS-01 | MOB | Pronto |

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
| 2026-12-11 | Durante o teste do STEP-SRC-02, o usuário buscou uma mensagem antiga e não achou (comportamento previsto pela BR-SRC-001/S-SRC-1). Pedido do usuário: "não é a ultima, mas podemos adicionar para ser a busca pelas conversas?". Registrado como proposta NEW-SRC-01 (§16), que reabriria a S-SRC-1. STEP-SRC-02 não muda. Perguntas Q-SRC-1 a Q-SRC-6 abertas. |
| 2026-12-11 | **NEW-SRC-01 aprovada.** Resposta do usuário: "1C 2A 3Mostra as conversas que possuem as mensagens 4A 5B 6B". Q-SRC-1 = C (só mensagens já carregadas no aparelho; sem download, sem índice); Q-SRC-2 = A (500 por conversa, agora limite do que fica na memória); Q-SRC-3 = resposta livre (a conversa aparece na lista; trecho não definido → Q-SRC-9); Q-SRC-4 = A; Q-SRC-5 = B; Q-SRC-6 = B (sem arquivadas). Q-SRC-4 e Q-SRC-5 foram respondidas para a busca com download; com a opção C → Q-SRC-8. Significado de "já carregadas" → Q-SRC-7. §16 reescrita para a opção C. STEP-SRC-02 não muda (PR #35). |
| 2026-12-11 | **Q-SRC-7 a Q-SRC-9.** Resposta do usuário: "2A 3A 4A". Q-SRC-7 = A (mensagens que o chat mostrou em cada conversa aberta na sessão, até 500 por conversa, na memória até sair da conta ou fechar o app); Q-SRC-8 = A (resultado na hora a partir de 3 caracteres, também sem internet, sem aviso; sem pausa); Q-SRC-9 = A (sem trecho, item normal da lista). STEP-SRC-03 pronto para desenvolvimento, só MOB. |
| 2026-12-11 | **STEP-SRC-03 concluído.** Android verificado pelo desenvolvimento; iOS pelo usuário ("ja testei no IOS pode fazer o commit"). Dois itens do "Pronto quando" (arquivada e apagar conversa) não puderam ser verificados porque essas funcionalidades ainda não existem; o passo foi fechado com eles, a pedido do usuário para fazer o commit, e viraram condições em FR-MSG-005 e FR-MSG-006 (message-and-conversation-management). Registrada a S-SRC-2. |

## 15. Perguntas em aberto

Nenhuma. Q-SRC-1 a Q-SRC-9 respondidas em 2026-12-11 (§14).

## 16. NEW-SRC-01 — Encontrar conversas pelas mensagens já carregadas (aprovada em 2026-12-11)

### 16.1 Problema, decisão e limites

- **Problema:** a busca de Conversas só olha o nome e a última mensagem (BR-SRC-001); uma mensagem antiga não é encontrada.
- **Decisão do usuário (Q-SRC-1 = C):** buscar só nas mensagens que o aparelho já carregou. Sem download para a busca, sem índice no servidor ou no aparelho, sem mudança no banco nem nas regras.
- **Limite aceito:** conversas não abertas nesta sessão do app só são encontradas pelo nome e pela última mensagem; mensagens que o chat não carregou (não roladas, STEP-HIS-01) não são encontradas. Exemplo: abri a conversa com Ana e rolei até a mensagem 120 → as 120 mais recentes entram na busca; a conversa com Bruno, que não abri, só pelo nome e pela última mensagem.
- **Impacto:** substitui a S-SRC-1. A BR-SRC-004 (busca local, sem internet) vale também para as mensagens.
- **Opções descartadas em 2026-12-11:** busca sob demanda com download; índice no servidor (fora do orçamento, LGPD); índice guardado no aparelho (texto de mensagens em disco).

### 16.2 Requisito e regras

**FR-SRC-004 — Encontrar conversas pelas mensagens já carregadas** (BR-SRC-005 a BR-SRC-010)
Como usuário, quero achar uma conversa digitando uma palavra de uma mensagem que já vi nesta sessão, para não precisar lembrar com quem falei.
- Dado que nesta sessão abri a conversa com Ana e vi a mensagem "Rua das Flores, 120", quando volto para Conversas e digito "flores", então a conversa com Ana aparece na lista (BR-SRC-005, BR-SRC-006).
- Dado que não abri a conversa com Bruno nesta sessão, quando digito uma palavra de uma mensagem antiga dele, então a conversa não aparece, salvo se o nome ou a última mensagem corresponderem (BR-SRC-006).
- Dado que digito só 1 ou 2 caracteres, então só nome e última mensagem são pesquisados (BR-SRC-008).
- Dado que a conversa corresponde pelo nome e por uma mensagem, então ela aparece uma vez só, na ordem por data (BR-SRC-003, BR-SRC-009).
- Dado que a conversa está arquivada, então ela não aparece pela busca nas mensagens (BR-SRC-006).
- Dado que apaguei a conversa ("apagar conversa"), então as mensagens dela guardadas na memória não são mais encontradas (BR-SRC-007).
- Dado que saio da conta ou fecho o app, então nada guardado para a busca permanece (BR-SRC-007).
- Dado que estou sem internet, quando digito uma palavra de uma mensagem já carregada, então a conversa aparece normalmente, sem aviso (BR-SRC-008).
- Dado que a conversa foi encontrada por uma mensagem, então ela aparece como um item normal da lista, com a última mensagem de sempre (BR-SRC-009).

**Regras**
- **BR-SRC-005.** Campo pesquisado nas mensagens: o texto das mensagens do tipo texto. Não entram imagens sem texto nem mensagens "apagadas para todos". Mesma comparação da BR-SRC-001 (sem maiúsculas nem acentos).
- **BR-SRC-006.** Alcance: só conversas da lista principal, sem arquivadas (Q-SRC-6 = B), inclusive as somente leitura; só mensagens que o chat mostrou nesta sessão em cada conversa aberta (página inicial de 50 e páginas antigas carregadas ao rolar; Q-SRC-7 = A), que continuam guardadas depois de sair do chat; no máximo as **500 mais recentes** por conversa (Q-SRC-2 = A). Em grupos (fase 3), só o que o membro pode ler (BR-GRP-003).
- **BR-SRC-007.** As mensagens guardadas para a busca ficam só na memória do app, separadas por conta, nunca em disco nem em log. São apagadas ao sair da conta, ao fechar o app e, para uma conversa, ao "apagar conversa" (BR-MSG-005).
- **BR-SRC-008.** A busca nas mensagens começa com 3 caracteres ou mais (Q-SRC-4 = A). O resultado aparece a cada tecla, sem pausa, também sem internet e sem aviso (Q-SRC-8 = A). Nome e última mensagem continuam a cada tecla (BR-SRC-001).
- **BR-SRC-009.** Uma conversa aparece uma única vez no resultado. A linha é a mesma da lista normal, sem trecho da mensagem encontrada (Q-SRC-9 = A).
- **BR-SRC-010.** As mensagens guardadas refletem o que o chat mostrou da última vez: edições ou exclusões feitas enquanto a conversa estava fechada só contam quando ela é aberta de novo. Exemplo: Ana apaga para todos uma mensagem enquanto estou na aba Conversas → a conversa ainda pode ser encontrada por ela até eu reabrir o chat (só a conversa aparece, nunca o texto).
- **Desempenho:** até 300 ms por tecla com 20 conversas × 500 mensagens na memória (meta da §1).

### 16.3 Onde entra na ordem

- **STEP-SRC-03 — Conversas encontradas pelas mensagens já carregadas.** Depois do STEP-SRC-02 (PR #35) e do STEP-HIS-01. Onda 6, independente dos passos DLV, mas toca o carregamento de mensagens do chat (`useChatMessages`/`ChatScreen`), também mexido pelos STEP-DLV-02/03: fazer em sequência ou combinar a ordem dos merges.
- **Agentes:** MOB. UI e DADOS não são necessários (sem mudança no banco, nas regras ou no armazenamento do aparelho).
- **O que deve continuar funcionando:** RG; busca por nome e última mensagem (STEP-SRC-02), instantânea e sem internet; busca em Contatos; paginação do chat (STEP-HIS-01); arquivar e apagar conversa.
- **Pronto quando:** abrir a conversa com Ana, rolar até uma mensagem antiga, voltar e buscar uma palavra dela → Ana aparece; uma conversa não aberta na sessão não aparece por mensagem antiga; conversa arquivada não aparece pela mensagem; depois de "apagar conversa", sair da conta ou fechar o app, a palavra não encontra mais a conversa; até 300 ms por tecla com 20 × 500 mensagens.
- **Verificado (2026-12-11):** Android pelo desenvolvimento; iOS pelo usuário. **Não verificáveis ainda** (as funcionalidades não existem no app): "conversa arquivada não aparece pela mensagem" e "depois de apagar conversa a palavra não a encontra". O código está preparado e com testes unitários; as condições ficaram registradas em [message-and-conversation-management](../message-and-conversation-management/README.md) FR-MSG-005 e FR-MSG-006, que devem verificar esses dois itens. Passo fechado assim a pedido do usuário ("ja testei no IOS pode fazer o commit").
- **Riscos e rollback:** só app. Risco: memória com muitas conversas abertas (limitado a 500 por conversa). Rollback: reverter o commit (volta à busca do STEP-SRC-02).
