# Menções (@nome) em grupos (P-08)

> Responsável: `business-analyst-senior`. Criado em 2026-12-31 (fase 6).
> Status: **requisitos escritos; Q-MEN-1 a Q-MEN-10 com a opção recomendada aplicada** (aprovação da P-08 pelo usuário em 2026-12-31: "pode incluir o P-08 tambem nestes requisitos."). Respostas confirmadas pelo usuário em 2026-12-31 ("sim", §14). STEP-MEN-01 **concluído** (PR #99, merge `a0c9b47`, 2026-12-31; branch `feat/mentions-step-men-01`): Regras do MEN-01 revisadas pelo DADOS (aprovadas com notas, nada bloqueante; nota baixa D-P6-4 aceita: o nome gravado na menção não fica preso ao nome real do membro, mantido "nome como escrito"; `docs/data-model/rules-tests.md` §14.3 corrigido, mapa vazio) e publicadas em `teams-fc3ac` em 2026-12-31 ("Deploy complete", sem mudança depois); typecheck 0 erros, npm test 3035 ok (186 suítes), test:rules 1169 ok (0 falhas; 37 de menções), lint 0 erros (3 avisos antigos); correções no passo: edição que muda só as menções agora é gravada (BR-MEN-008); menções mantidas quando o rascunho volta (sair da edição, cancelar imagem, texto devolvido); UI corrigiu `docs/design/phase-6/README.md:82` (a lista esconde só quem eu bloqueei; BR-MEN-002, Q-DM-20 = A); teste do dono no aparelho com o plano manual de 15 itens aprovado em 2026-12-31. STEP-MEN-02 **verificado, pronto para o PR** (2026-12-31; branch `feat/mentions-step-men-02`): Regras da marca (`lastMentionAt` / `lastMentionBy`) revisadas pelo DADOS (aprovadas com notas, nada bloqueante; notas baixas: app antigo não limpa a marca no W17/W19; W22 junto com menção na mesma gravação deixa marca para membro recém-removido, aceito como baixo impacto, ele limpa com o W17; depois de apagar para todos a marca fica até abrir o grupo, já coberto pela S-MEN-1; `docs/data-model/rules-tests.md`:933 corrigido) e publicadas em `teams-fc3ac` em 2026-12-31 ("Deploy complete", sem mudança depois); typecheck 0 erros, npm test 3079 ok (187 suítes), test:rules 1197 ok (0 falhas; inclui 8 casos extras do DADOS), lint 0 erros (3 avisos antigos); teste do dono no aparelho com o plano manual de 12 itens aprovado em 2026-12-31.
> Origem: [proposals/2026-12-28-pos-fase-4.md](../proposals/2026-12-28-pos-fase-4.md), P-08. Fora do escopo em [group-chats §4](../group-chats/README.md) até esta decisão.

## 1. Visão geral

**Objetivo.** Deixar um membro de grupo chamar a atenção de outro membro escrevendo "@" e escolhendo o nome, e avisar quem foi mencionado mesmo com o grupo silenciado.
**Problema.** Em grupos de até 20 pessoas, uma pergunta dirigida a alguém se perde, principalmente quando a pessoa silenciou o grupo (P-06).
**Sucesso.** (1) Quem é mencionado vê a faixa, inclusive com o grupo silenciado. (2) A linha do grupo mostra "@" enquanto a menção não foi lida. (3) A menção leva no máximo 2 toques ("@" e o nome).

## 2. Glossário

| Termo | Significado |
|---|---|
| Menção | Trecho "@{nome}" numa mensagem de texto de grupo, ligado a um membro escolhido na lista de sugestões. |
| Lista de sugestões | Lista que abre ao digitar "@" no campo de mensagem de um grupo, com os membros que posso mencionar (BR-MEN-002). |
| Mencionado | Membro ligado a uma menção da mensagem. |
| Marca "@" | Sinal na linha do grupo na lista de conversas enquanto há menção a mim não lida (BR-MEN-007). |

## 3. Usuários e permissões

- Qualquer membro **ativo** de um grupo menciona outros membros ativos daquele grupo (BR-MEN-002).
- Quem saiu ou foi removido (somente leitura, BR-GRP-011) não envia mensagens e por isso não menciona.
- Só existe em grupos. Em conversas 1:1, "@" é um caractere comum: não abre lista e não gera menção (BR-MEN-001).

## 4. Escopo

**Incluído:** lista de sugestões ao digitar "@" em grupos; menção destacada no balão; faixa própria para o mencionado, que fura o silêncio; marca "@" na linha do grupo; edição que atualiza as menções; mesmo comportamento em iOS e Android.
**Fora do escopo:** menções em conversas 1:1; menções em legenda de imagem (Q-MEN-6 = A); "@todos" (Q-MEN-7 = A); menções em comentários, recados e depoimentos da área social (Q-MEN-9 = A); busca por "menções a mim"; lista de menções recebidas.

## 5. Fluxos

**Mencionar:** grupo aberto → digito "@" (no começo do texto ou depois de um espaço) → abre a lista de sugestões com os membros possíveis → digito letras para filtrar → toco em "Ana" → o campo mostra "@Ana " → termino o texto → envio.
**Receber (mencionado):** chega a mensagem → faixa "{grupo} · {autor} mencionou você: {texto}" (inclusive com o grupo silenciado; não com o grupo arquivado) → linha do grupo com a marca "@" → abro o grupo → marca some.
**Alternativos:** nenhum membro possível → a lista mostra "Ninguém para mencionar"; apago o "@" ou toco fora → a lista fecha e o texto fica como digitado; sem conexão → a mensagem segue a fila de envio de hoje e a menção vai junto.

## 6. Requisitos funcionais

**FR-MEN-001 — Mencionar um membro** (BR-MEN-001 a 004) — *STEP-MEN-01.*
Como membro de um grupo, quero mencionar alguém, para que a pessoa saiba que a mensagem é para ela.
- Dado o grupo "Projeto" com Ana, Bruno e eu, quando digito "@" no começo do texto ou depois de um espaço, então abre a lista de sugestões com Ana e Bruno (foto e nome), sem mim.
- Dado a lista aberta, quando digito "@br", então a lista mostra só Bruno (comparação sem maiúsculas e acentos, como a BR-SRC-001); quando toco em Bruno, então o campo mostra "@Bruno " e a lista fecha.
- Dado que digito "email@exemplo" (o "@" vem colado a uma letra), então a lista não abre.
- Dado uma conversa 1:1, quando digito "@", então nada abre e "@" é texto comum.
- Dado que Carla saiu do grupo, Pedro excluiu a conta ou eu bloqueei Davi, então nenhum deles aparece na lista (BR-MEN-002).
- Dado que Davi me bloqueou, então Davi aparece na lista (o bloqueio é secreto) e posso mencioná-lo; no app de Davi a menção é ignorada: sem faixa, sem marca "@" e sem destaque "a você" (BR-MEN-002, Q-DM-20 = A).
- Dado que só restam eu e quem não posso mencionar, então a lista mostra "Ninguém para mencionar".
- Dado que escolho Bruno e depois apago letras de "@Bruno" no campo, então a menção se desfaz e o que sobrou fica como texto comum (BR-MEN-003).
- Dado que sou somente leitura no grupo (saí ou fui removido), então não há campo de mensagem e não há menção (como hoje).

**FR-MEN-002 — Ver menções nas mensagens** (BR-MEN-004, 005) — *STEP-MEN-01.*
- Dado uma mensagem com "@Bruno" ligado a Bruno, então todos os membros veem "@Bruno" destacado no balão; quem é Bruno vê o destaque mais forte (definido pelo UI), com o rótulo acessível "menção a você".
- Dado que Bruno depois muda de nome para "Bruno S.", então as mensagens antigas continuam mostrando "@Bruno" (Q-MEN-4 = A).
- Dado que digitei "@Ana" à mão, sem escolher na lista, então é texto comum, sem destaque e sem aviso.
- Dado que a última mensagem do grupo tem menção, então a prévia da lista mostra o texto como foi escrito ("Ana: @Bruno pode revisar?"), sem destaque.

**FR-MEN-003 — Aviso ao mencionado** (BR-MEN-006, 007) — *STEP-MEN-02.*
Como membro, quero ser avisado quando me mencionam, mesmo com o grupo silenciado, para não perder o que é comigo.
- Dado que Ana me menciona no grupo "Projeto" (não silenciado), então vejo a faixa "Projeto · Ana mencionou você: @Bruno pode revisar?" em vez da faixa comum (Q-MEN-1 = A).
- Dado que silenciei "Projeto", quando Ana me menciona, então vejo a mesma faixa; quando Ana envia uma mensagem sem menção, então não vejo faixa (Q-MEN-2 = A; BR-MUT-006).
- Dado que arquivei "Projeto", quando Ana me menciona, então não vejo faixa e o grupo continua em "Arquivadas" (Q-MEN-3 = A; BR-PSH-002).
- Dado que estou com o chat do "Projeto" aberto, ou com um ActionSheet, visualizador ou Alert aberto, então valem as regras de hoje (sem faixa; BR-PSH-007), e o mesmo vale para a BR-PSH-006 e 009.
- Dado que Ana me menciona, então a linha do "Projeto" mostra a marca "@" junto ao contador até eu abrir o grupo (inclusive dentro de "Arquivadas"); quando abro, então a marca some em até 1 s.
- Dado que a menção a mim é de alguém que eu bloqueei, então não há faixa (BR-PSH-002), a marca "@" não aparece e não há destaque "a você" (BR-MEN-002).

**FR-MEN-004 — Editar e apagar** (BR-MEN-008) — *STEP-MEN-01 (texto e destaque) e STEP-MEN-02 (aviso e marca).*
- Dado que edito uma mensagem minha dentro dos 15 min (BR-MSG-001), quando a lista de sugestões é usada para acrescentar "@Ana" ou apago "@Bruno", então as menções da mensagem passam a ser só as que ficaram; a edição não gera faixa para ninguém (Q-MEN-5 = A).
- Dado que apago para todos uma mensagem com menção (BR-MSG-003), então o texto e as menções somem como hoje; a marca "@" de quem foi mencionado pode continuar até ele abrir o grupo (S-MEN-1).

## 7. Regras de negócio

- **BR-MEN-001 — Só em grupos e só em texto (Q-MEN-6 = A).** Menções existem só em mensagens de texto de grupo. Em conversas 1:1 e em legendas de imagem, "@" é texto comum.
- **BR-MEN-002 — Quem pode ser mencionado (Q-MEN-8 = A; Q-DM-20 = A).** Membros ativos do grupo (sem `leftAt`), menos eu e menos quem eu bloqueei; a regra do banco também recusa só quem o autor bloqueou. Quem bloqueou o autor pode ser mencionado (o bloqueio continua secreto), mas o app dessa pessoa ignora a menção: sem faixa, sem marca "@" e sem destaque "a você", conferindo o autor (`senderUid` da mensagem e o autor da marca no resumo). Quem saiu, foi removido ou excluiu a conta (BR-GRP-007) não aparece. Exemplo: grupo com Ana, Bruno, Carla (saiu) e Davi (bloqueado por mim) → lista: Ana e Bruno. Se Bruno me bloqueou, ele continua na lista; minha menção a ele não gera nada no app dele.
- **BR-MEN-003 — Como a menção nasce.** Só tocando num nome da lista de sugestões. O campo mostra "@{nome}" com o nome como o app me mostra aquela pessoa no grupo (BR-PRF-006). Se eu alterar qualquer letra desse trecho antes de enviar, a menção some e fica texto comum. "@" abre a lista só no começo do texto ou depois de espaço ou quebra de linha.
- **BR-MEN-004 — Gravação.** A mensagem guarda o texto como foi escrito e a lista dos membros mencionados (no máximo 19, um por pessoa, mesmo que o nome apareça duas vezes). A regra do banco aceita só membros ativos do grupo e nunca o autor.
- **BR-MEN-005 — Exibição (Q-MEN-4 = A).** O texto não muda depois do envio: um nome trocado depois continua como foi escrito. O destaque aparece para todos; o destaque "a você" só para o mencionado. Prévia, busca (BR-SRC-001 e 005) e exportação usam o texto como foi escrito.
- **BR-MEN-006 — Faixa (Q-MEN-1, 2 e 3 = A).** Menção a mim gera a faixa "{grupo} · {autor} mencionou você: {texto}" (prévia de até 100 caracteres, BR-PSH-001) e **fura o silêncio** (BR-MUT-006). Não fura o arquivar (BR-PSH-002) nem o bloqueio. As BR-PSH-003, 004, 006, 007 e 009 valem igual. Uma mensagem gera uma faixa só, mesmo com o meu nome duas vezes.
- **BR-MEN-007 — Marca "@".** A linha do grupo mostra "@" enquanto houver menção a mim não vista; abrir o grupo tira a marca (a marca é apagada na mesma gravação do "marcar como lida", W17). Vale também dentro de "Arquivadas" e com o grupo silenciado. Não muda o número do ícone de conversas (BR-UNR-003, BR-MUT-004). Rótulo acessível da linha: o de hoje + ", menção a você".
- **BR-MEN-008 — Edição e apagar (Q-MEN-5 = A).** Editar recalcula as menções pelo texto final, sem gerar faixa nem marca "@" nova. Apagar para todos remove texto e menções.
- **BR-MEN-009 — "@todos" (Q-MEN-7 = A).** Não existe. "@todos" é texto comum.
- **BR-MEN-010 — Área social (Q-MEN-9 = A).** Comentários, recados e depoimentos não têm menções nesta fase.
- **BR-MEN-011 — Exclusão e exportação (Q-MEN-10 = A).** Exportação (BR-DEL-014): a mensagem sai com o texto como foi escrito, sem lista de mencionados (sem uid). Exclusão de conta: as mensagens de quem excluiu ficam (Q8), com as menções; a marca "@" dos meus resumos sai junto com eles (W30). Quem excluiu a conta e foi mencionado antes continua aparecendo como o texto escrito ("@Pedro"), sem destaque "a você" para ninguém.

## 8. Dados

| Entidade | Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|---|
| Mensagem de grupo `messages/{chatId}/{id}` (texto) | `mentions` | mapa uid → nome como foi escrito (D-P6-4 do DADOS) | opcional | 1 a 19 entradas; cada uid membro ativo do grupo; nunca o autor; só em `type: 'text'` de grupo; pode mudar só na edição (prazo e autor da BR-MSG-001) e some no apagar para todos. |
| Resumo da conversa `conversations/{uid}/{chatId}` | marca de menção (`lastMentionAt` e `lastMentionBy`, autor; forma final no DADOS) | número (horário do servidor) | opcional | Gravada pelo autor no resumo de cada mencionado, junto com a mensagem (W12); "@" aparece enquanto a marca existir; é apagada ao abrir o grupo (W17). Ignorada se eu bloqueei o autor ou se o autor é alguém que bloqueei (BR-MEN-002). |

O DADOS define os nomes, as regras (inclusive o autor gravando no resumo de outro membro, como o W12 já faz com `unreadCount`), e confere W12, W13 (legenda sem `mentions`), W14 (edição), W15 (apagar para todos) e W30.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Membro sai ou é removido com a lista aberta | Some da lista em até 5 s; se já escolhido e a regra recusar no envio, a mensagem segue as regras de falha de envio de hoje. |
| Mencionado sai do grupo antes do envio chegar ao servidor | A regra recusa; mesma falha de envio de hoje (mensagem com "Tentar de novo"); no reenvio o app tira a menção de quem não é mais ativo. |
| Nomes iguais no grupo | A lista mostra foto e nome; a menção vai para a pessoa tocada (pelo uid). |
| Texto com 1000 caracteres | Limite de hoje (BR-MSG-002) inclui os "@nome". |
| Sem conexão | A mensagem entra na fila de envio de hoje com as menções. |
| Versão antiga do app | Mostra o texto sem destaque e sem faixa especial; envia sem menções. Aceito. |
| Mensagem apagada para todos com menção | S-MEN-1. |

## 10. Integrações

Nenhuma. Só app e Security Rules (Spark, Expo Go).

## 11. Requisitos não funcionais

- A lista de sugestões abre em até 300 ms depois do "@" (dados já carregados de "Dados do grupo"), sem leitura nova do servidor.
- Acessibilidade: lista navegável pelo leitor de tela; destaque com rótulo, não só cor; contraste AA nos temas claro e escuro.
- Plataformas: iOS e Android (Expo Go).

## 12. Suposições

| ID | Suposição | Situação |
|---|---|---|
| S-MEN-1 | Se a mensagem com menção é apagada para todos antes de eu abrir o grupo, a marca "@" pode continuar até eu abrir. Custo: limpar a marca exigiria escrever no resumo de cada mencionado no apagar. | Proposta pela analista. |
| S-MEN-2 | Visual do destaque, da marca "@" e da lista de sugestões ficam com o UI. | Proposta pela analista; não muda regra. |

## 13. Ordem de implementação

**Regressão em todo passo (RG):** a da §4.1 do [índice](../README.md), mais o que o passo lista.

| Passo | Título | FR / BR | Depende de | Agentes | Paralelo com |
|---|---|---|---|---|---|
| STEP-MEN-01 | Mencionar e ver menções — **concluído** (PR #99, merge `a0c9b47`) | FR-MEN-001, 002, 004 (texto); BR-MEN-001 a 005, 008 a 011 | STEP-PIN-01 | DADOS, UI, MOB | — |
| STEP-MEN-02 | Aviso de menção e marca "@" — **verificado, pronto para o PR** (2026-12-31) | FR-MEN-003, 004 (aviso); BR-MEN-006, 007, 011 | STEP-MEN-01, STEP-MUT-01 | DADOS, UI, MOB | — |

### STEP-MEN-01 — Mencionar e ver menções
- **Escopo:** DADOS: `mentions` em mensagens de texto de grupo (W12, W14, W15), testes de regras, Zod. UI: lista de sugestões, "@nome" no campo, destaque no balão. MOB: lista, gravação, destaque, edição. Sem faixa nova e sem marca "@" (as menções já gravadas ganham aviso no passo seguinte; até lá, faixa comum).
- **Depende de:** STEP-PIN-01 (merges em sequência; regras de `conversations` e `messages` publicadas uma de cada vez).
- **Agentes:** DADOS, UI, MOB.
- **O que deve continuar funcionando:** RG; enviar texto e imagem em 1:1 e grupo, fila sem conexão; editar e apagar para todos (MSG); "Dados do grupo", sair, remover, readmitir (GRP); prévias (BR-GRP-014); busca (SRC); exportação.
- **Como verificar:** critérios da FR-MEN-001, 002 e 004 (texto); testes de regras (só membros ativos; nunca o autor; não em 1:1 nem em imagem; edição só no prazo); testes unitários da detecção do "@" e da quebra da menção ao editar o trecho; teste do dono com 3 contas.
- **Riscos e rollback:** médio (mexe na regra de `messages`) → testes de abuso. Rollback: reverter o app; `mentions` gravado é ignorado.

### STEP-MEN-02 — Aviso de menção e marca "@"
- **Escopo:** DADOS: marca de menção no resumo de cada mencionado (W12), regra e testes. UI: faixa "mencionou você", marca "@" na linha. MOB: faixa que fura o silêncio (BR-MEN-006, BR-MUT-006), marca "@" (BR-MEN-007).
- **Depende de:** STEP-MEN-01 e STEP-MUT-01.
- **Agentes:** DADOS, UI, MOB.
- **O que deve continuar funcionando:** RG; STEP-MUT-01 (silenciadas sem faixa para mensagens comuns); STEP-PIN-01; arquivadas sem faixa (BR-PSH-002); número do ícone de conversas e da linha "Arquivadas"; `lastReadAt` (UNR).
- **Como verificar:** critérios da FR-MEN-003 e 004 (aviso); testes unitários do filtro de faixa (comum, silenciado, arquivado, bloqueado, chat aberto); teste de regras da marca (só o autor da mensagem com menção grava, só no resumo de mencionado ativo); teste do dono com 3 contas.
- **Riscos e rollback:** médio (escrita no resumo de outro membro). Rollback: reverter o app; a marca gravada é ignorada.

## 14. Registro de decisões

| Data | Pergunta | Resposta |
|---|---|---|
| 2026-12-31 | Aprovação da P-08 | Usuário: "pode incluir o P-08 tambem nestes requisitos." |
| 2026-12-31 | Q-MEN-1 a Q-MEN-10 | Opção recomendada aplicada, como nas Q-MUT e Q-PIN (a mostrar ao usuário junto com elas): todas = A. |
| 2026-12-31 | Confirmação das respostas recomendadas | Pergunta: "Você confirma as 21 respostas recomendadas (as 11 de silenciar e fixar e as 10 de menções), e posso começar o modelo de dados e o design da fase 6 em paralelo?" Resposta do usuário: "sim". Q-MEN-1 a 10 confirmadas; modelo de dados e design da fase 6 iniciados. |
| 2026-12-31 | Q-DM-20, Q-UI6-1 a 3 e Q-DSC-15 | Pergunta: "Quais são as suas respostas para a Q-DM-20, a Q-DSC-15 e as Q-UI6-1 a Q-UI6-3?" Resposta do usuário: "sim, as recomendadas". Q-DM-20 = A: lista e regra excluem só quem o autor bloqueou; quem bloqueou o autor ignora a menção no próprio app (BR-MEN-002, FR-MEN-001, 003). Q-UI6-1 = A: "Ninguém para mencionar" (já em FR-MEN-001). §8: `mentions` = uid → nome escrito (D-P6-4); marca "@" apagada ao abrir o grupo (W17), mesmo efeito da BR-MEN-007. |
| 2026-12-31 | STEP-MEN-01 implementado | Regras do MEN-01 revisadas pelo DADOS (aprovadas com notas, nada bloqueante; nota baixa D-P6-4 aceita: o nome gravado na menção não fica preso ao nome real do membro, mantido "nome como escrito"; `docs/data-model/rules-tests.md` §14.3 corrigido, mapa vazio) e publicadas em `teams-fc3ac` em 2026-12-31 ("Deploy complete", sem mudança depois); typecheck 0 erros, npm test 3035 ok (186 suítes), test:rules 1169 ok (0 falhas; 37 de menções), lint 0 erros (3 avisos antigos); correções no passo: edição que muda só as menções agora é gravada (BR-MEN-008); menções mantidas quando o rascunho volta (sair da edição, cancelar imagem, texto devolvido); UI corrigiu `docs/design/phase-6/README.md:82` (a lista esconde só quem eu bloqueei; BR-MEN-002, Q-DM-20 = A); teste do dono no aparelho com o plano manual de 15 itens aprovado em 2026-12-31; PR em preparação. Sem mudança de regra de negócio. |
| 2026-12-31 | STEP-MEN-01 concluído; início do STEP-MEN-02 | PR #99 mergeado (merge `a0c9b47`). STEP-MEN-02 em desenvolvimento, branch `feat/mentions-step-men-02`. |
| 2026-12-31 | STEP-MEN-02 implementado | Regras da marca (`lastMentionAt` / `lastMentionBy`) revisadas pelo DADOS (aprovadas com notas, nada bloqueante; notas baixas: app antigo não limpa a marca no W17/W19; W22 junto com menção na mesma gravação deixa marca para membro recém-removido, aceito como baixo impacto, ele limpa com o W17; depois de apagar para todos a marca fica até abrir o grupo, já coberto pela S-MEN-1; `docs/data-model/rules-tests.md`:933 corrigido) e publicadas em `teams-fc3ac` em 2026-12-31 ("Deploy complete", sem mudança depois); typecheck 0 erros, npm test 3079 ok (187 suítes), test:rules 1197 ok (0 falhas; inclui 8 casos extras do DADOS), lint 0 erros (3 avisos antigos); teste do dono no aparelho com o plano manual de 12 itens aprovado em 2026-12-31; PR em preparação. Sem mudança de regra de negócio. |

**Perguntas desta rodada (para registro):**
- **Q-MEN-1 — Texto da faixa.** A) "{grupo} · {autor} mencionou você: {texto}" (**recomendada**: diz por que avisou). B) A faixa de hoje, sem mudança.
- **Q-MEN-2 — Menção fura o silêncio?** A) Sim; só a menção, as outras mensagens continuam sem faixa (**recomendada**: é o uso principal da menção, como no WhatsApp). B) Não; silenciado é silenciado.
- **Q-MEN-3 — Menção fura o arquivar?** A) Não; arquivada continua sem faixa, só a marca "@" na linha (**recomendada**: mantém a D-MSG-1). B) Sim.
- **Q-MEN-4 — Nome trocado depois.** A) A mensagem continua com o nome como foi escrito (**recomendada**: o texto não muda depois do envio). B) Mostrar sempre o nome atual.
- **Q-MEN-5 — Menção acrescentada na edição.** A) Atualiza o destaque, sem faixa nem marca "@" (**recomendada**: edição não avisa hoje). B) Avisa quem foi acrescentado.
- **Q-MEN-6 — Legenda de imagem.** A) Sem menções (**recomendada**: legenda não é editável e a tela de prévia é outra). B) Com menções.
- **Q-MEN-7 — "@todos".** A) Não existe (**recomendada**: grupos de até 20; evita abuso com o silêncio). B) Existe, só para administradores.
- **Q-MEN-8 — Bloqueados.** A) Fora da lista nos dois sentidos (**recomendada**: igual à BR-GRP-006). B) Na lista.
- **Q-MEN-9 — Área social.** A) Sem menções em comentários, recados e depoimentos nesta fase (**recomendada**: lá só contatos comentam e o dono já é avisado; menções sociais exigiriam outra regra de aviso). B) Também nos comentários.
- **Q-MEN-10 — Exportação.** A) Texto como foi escrito, sem lista de mencionados (**recomendada**: sem uid, Q-DM-15). B) Com os nomes mencionados à parte.

## 15. Perguntas em aberto

Nenhuma (Q-MEN-1 a 10 com a opção recomendada; §14).
