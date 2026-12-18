# Seletor de emojis no chat

> Pedido do usuário em 2026-12-18: "Gostaria de envio de emojis nas mensagens" e, ao esclarecer, "quero poder selecionar os emojis como seleciono no whatsapp". Prefixo de IDs: `EMJ`. Fase: **3**.
> Status: **CANCELADO em 2026-12-18** pelo usuário: "ja é possivel enviar pelo teclado do aparelho pode cancelar esta feature". Mantido só como registro da análise. Não há passos, perguntas nem trabalho de design ou desenvolvimento. O que foi encontrado sobre emojis no código virou a limitação conhecida L-DLV-4 em [message-delivery-status](../message-delivery-status/README.md) §11.

## 1. Visão geral

**Problema.** Hoje só é possível enviar emojis pelo teclado do aparelho (§8, "Como está hoje"). O usuário quer escolher emojis dentro do app, como no WhatsApp.
**Objetivo.** Um botão de emoji no campo de mensagem que troca o teclado por um painel de emojis, com categorias e recentes, e insere o emoji no texto.
**Sucesso.**
- Inserir um emoji leva no máximo 2 toques a partir do campo (botão de emoji + emoji).
- O painel abre em até 500 ms num aparelho intermediário e rola sem travar com todas as categorias.
- Nenhuma mudança no banco: os emojis fazem parte do texto da mensagem.

## 2. Glossário

| Termo | Significado |
|---|---|
| Painel de emojis | Área que ocupa o lugar do teclado e mostra os emojis em grade, por categoria. |
| Botão de emoji | Ícone no campo de mensagem que alterna entre o teclado e o painel. |
| Categoria | Grupo de emojis padrão Unicode: Smileys e pessoas, Animais e natureza, Comidas e bebidas, Atividades, Viagens e lugares, Objetos, Símbolos, Bandeiras. |
| Recentes | Os últimos emojis inseridos por esta conta, em primeiro lugar no painel. |
| Tom de pele | Variação de cor de pele de emojis de pessoas e mãos (5 tons + o amarelo padrão). |

## 3. Usuários e permissões

Qualquer usuário com o campo de mensagem visível. Onde o composer está oculto (conversa somente leitura, bloqueio), não há painel.

## 4. Escopo

**Inclui (proposta, Q-EMJ-1):** botão de emoji no composer; painel no lugar do teclado; categorias com abas; recentes; apagar (⌫) no painel; busca por nome em português; tons de pele; o mesmo painel no campo da legenda da imagem (Q-EMJ-4).
**Fora do escopo:** reações a mensagens (toque longo com 👍 ❤️ 😂; fora do escopo em [message-and-conversation-management](../message-and-conversation-management/README.md) §4); mensagem só com emoji exibida maior; figurinhas (stickers), GIFs e avatares; emojis próprios do WhatsApp (o app usa os desenhos do sistema, S-EMJ-1); sugestão de emoji enquanto digita; emoji em outros campos (nome, busca, e-mail), onde continua só o teclado do aparelho.

**Ideias opcionais, não pedidas (para o futuro):** reações (dependem de mudança no banco e de regras para grupos; melhor depois dos grupos e da edição/exclusão da MSG, porque mexem no mesmo nó de mensagens); mensagem só com 1 a 3 emojis exibida em tamanho grande (só visual, esforço pequeno).

## 5. Fluxos

**Principal**
1. No chat, toco no botão de emoji no campo de mensagem.
2. O teclado fecha e o painel abre no lugar dele, na categoria Recentes (ou Smileys, se não houver recentes). O botão vira um ícone de teclado.
3. Toco num emoji: ele entra no texto, na posição do cursor. O painel continua aberto.
4. Toco em enviar: a mensagem vai como hoje; o painel continua aberto.
5. Toco no ícone de teclado ou no campo de texto: o painel fecha e o teclado abre.

**Alternativos**
- Toco numa aba de categoria → a grade rola até a categoria.
- Toco em ⌫ → apaga o caractere ou emoji antes do cursor.
- Busca (Q-EMJ-1): toco na lupa, digito "coração" → a grade mostra só os emojis que combinam.
- Tom de pele (Q-EMJ-2): toque longo num emoji com tons → escolho o tom.
- Voltar do Android, ou tocar na lista de mensagens → o painel fecha sem abrir o teclado.
- Saio do chat com o painel aberto → ao voltar, o chat abre sem o painel.

## 6. Requisitos funcionais

**FR-EMJ-001 — Abrir e fechar o painel** (BR-EMJ-005)
- Dado o composer visível, quando toco no botão de emoji, então o teclado fecha, o painel abre na mesma altura do teclado e o botão vira "Teclado".
- Dado o painel aberto, quando toco em "Teclado" ou no campo de texto, então o painel fecha e o teclado abre, com o cursor onde estava.
- Dado o painel aberto, quando toco em Voltar (Android) ou na lista de mensagens, então o painel fecha e o teclado não abre.
- Dado o painel aberto, quando a conversa vira somente leitura, então o painel some junto com o composer.

**FR-EMJ-002 — Inserir emoji** (BR-EMJ-001, BR-EMJ-002)
- Dado o cursor no meio de "oi tudo", quando toco em 😀 depois de "oi ", então o texto vira "oi 😀tudo" e o cursor fica logo depois do emoji.
- Dado um trecho selecionado, quando toco num emoji, então o trecho é trocado pelo emoji.
- Dado que o emoji não cabe no limite de 1000, quando toco nele, então nada é inserido e o contador mostra o limite atingido (como ao digitar).
- Dado o campo vazio, quando insiro só emojis, então o botão de enviar fica ativo e a mensagem é enviada normalmente.

**FR-EMJ-003 — Apagar no painel**
- Dado "oi 👍🏽" e o cursor no fim, quando toco em ⌫, então o texto vira "oi " (o emoji inteiro sai, com o tom de pele).
- Dado o campo vazio, quando toco em ⌫, então nada acontece.

**FR-EMJ-004 — Categorias**
- Dado o painel aberto, então vejo as abas de Recentes e das 8 categorias (§2); ao tocar numa aba, a grade vai até ela; ao rolar, a aba ativa acompanha.

**FR-EMJ-005 — Recentes** (BR-EMJ-003)
- Dado que inseri ❤️ e depois 😂, quando abro o painel, então Recentes mostra 😂, ❤️, nessa ordem.
- Dado que ainda não inseri nenhum emoji, então a aba Recentes não aparece e o painel abre em Smileys.

**FR-EMJ-006 — Busca** (*Q-EMJ-1*; BR-EMJ-008)
- Dado o painel, quando digito "gato" na busca, então vejo só os emojis cujo nome ou palavra-chave em português contém "gato" (ex.: 🐱 🐈 😺).
- Dado uma busca sem resultado, então vejo "Nenhum emoji encontrado.".

**FR-EMJ-007 — Tom de pele** (*Q-EMJ-1, Q-EMJ-2*; BR-EMJ-007)
- Dado um emoji com tons (👍), quando faço toque longo, então vejo os 6 tons; ao escolher 👍🏽, ele é inserido e passa a ser o tom mostrado para 👍 (Q-EMJ-2 = A).

**FR-EMJ-008 — Emoji na legenda da imagem** (*Q-EMJ-4*)
- Dado a prévia de uma imagem (STEP-ATT-02), então o campo de legenda tem o mesmo botão de emoji, com o mesmo comportamento.

## 7. Regras de negócio

- **BR-EMJ-001.** O emoji é inserido na posição do cursor e substitui a seleção, se houver. O texto continua sendo texto comum: nada muda no banco nem nas regras.
- **BR-EMJ-002.** O limite da mensagem continua 1000, contado como hoje (unidades UTF-16: 😀 conta 2; 👨‍👩‍👧 conta 8; *Q-EMJ-5*). Um emoji que não cabe inteiro não é inserido (nunca metade de um emoji). Exemplo: com 999 usados, 😀 (2) não entra.
- **BR-EMJ-003.** Recentes: até 30 emojis, o mais recente primeiro, sem repetição (inserir de novo traz para o início). Conta ao inserir, não ao enviar. Separados por conta. Onde ficam guardados: *Q-EMJ-3*.
- **BR-EMJ-004.** O painel mostra só emojis que o sistema do aparelho consegue desenhar (nada de quadrado vazio). Os desenhos são os do sistema (Apple no iOS, Google no Android), por isso o mesmo emoji pode parecer diferente para quem envia e para quem recebe.
- **BR-EMJ-005.** Estado do painel: enviar não fecha o painel; sair do chat fecha; abrir o chat nunca abre o painel. Só um entre teclado e painel fica aberto.
- **BR-EMJ-006.** O painel funciona sem internet (nada é baixado).
- **BR-EMJ-007.** Tom de pele (*Q-EMJ-2*): A) o último tom escolhido vale para aquele emoji; o padrão é o amarelo.
- **BR-EMJ-008.** Busca (*Q-EMJ-1*): em português, sem diferenciar maiúsculas nem acentos ("coracao" encontra ❤️), a partir de 1 letra.

## 8. Dados

**Como está hoje (conferido no código em 2026-12-18):**
- O texto é livre: `MessageTextSchema` só remove espaços nas pontas, exige 1 caractere e no máximo 1000; não há filtro de caracteres. `database.rules.json` exige `text` com 1 a 1000 caracteres. Emojis do teclado do aparelho já podem ser enviados e exibidos.
- A contagem usa `text.length` (unidades UTF-16) no campo (`maxLength`), no contador ("962/1000") e no Zod; um emoji conta 2 ou mais. O nome do perfil conta igual; a senha conta por pontos de código (um emoji = 1).
- A busca remove acentos (`NFD` e marcas); o seletor de variação de alguns emojis (U+FE0F) também é removido, nos dois lados, então a busca com emoji continua funcionando.

**Banco:** nenhuma mudança.
**Aparelho:** lista de recentes (até 30 emojis) e tom escolhido por emoji, por conta, se a Q-EMJ-3 = A ou B.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Emoji não cabe no limite | Não é inserido; contador no limite (BR-EMJ-002). |
| Limite com `maxLength` do campo ao digitar pelo teclado | Hoje o campo pode cortar um emoji no meio no caractere 1000. O MOB confere e evita deixar meio emoji (risco R-EMJ-2). |
| Emoji novo que o aparelho não desenha | Não aparece no painel (BR-EMJ-004). Se vier de outra pessoa, aparece como o sistema mostrar. |
| Falha ao ler ou gravar os recentes | O painel abre sem Recentes, sem aviso. |
| Conversa vira somente leitura com o painel aberto | O painel some com o composer. |
| Leitor de tela | Cada emoji tem o nome falado pelo sistema; as abas têm o nome da categoria; "Teclado"/"Emojis" no botão. |

## 10. Integrações

Nenhuma integração externa. A grade usa uma biblioteca **só em JavaScript** (sem código nativo, para rodar no Expo Go), com licença livre e dados de emoji com nomes em português para a busca; ou um componente próprio. A escolha é do MOB, validada pela UI. Se não houver dados em português sem custo, a busca volta para a analista (R-EMJ-3).

## 11. Requisitos não funcionais

- Expo Go, Android e iOS; tema claro e escuro; textos em pt-BR.
- Painel abre em até 500 ms; inserir um emoji atualiza o campo em até 100 ms.
- Acessibilidade: botão com 44×44 pt de área de toque; rótulos em pt-BR.

## 12. Suposições (todas a confirmar)

- S-EMJ-1: desenhos de emoji do sistema, não os do WhatsApp.
- S-EMJ-2: recentes com até 30 emojis.
- S-EMJ-3: enviar não fecha o painel (como no WhatsApp).
- S-EMJ-4: o painel só existe no composer do chat e, se a Q-EMJ-4 = A, na legenda da imagem.

## 13. Ordem de implementação (cancelada; mantida só como registro)

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-EMJ-01 | Painel de emojis no composer | FR-EMJ-001 a 005, BR-EMJ-001 a 006 | Fase 2 concluída | UI, MOB | Cancelado |
| STEP-EMJ-02 | Busca e tons de pele | FR-EMJ-006, FR-EMJ-007, BR-EMJ-007, BR-EMJ-008 | STEP-EMJ-01 | UI, MOB | Cancelado |
| (com STEP-ATT-02) | Emoji na legenda | FR-EMJ-008 | STEP-EMJ-01 e STEP-ATT-02 | UI, MOB | Cancelado |

### STEP-EMJ-01 — Painel de emojis no composer
- **Escopo:** botão de emoji, painel no lugar do teclado, abas de categoria, inserir no cursor, ⌫, recentes, limite de 1000, fechar com Voltar ou toque na lista.
- **Depende de:** fase 2 concluída. Sem mudança no banco (DADOS não participa).
- **O que deve continuar funcionando:** RG; composer (contador 900/1000, eco do Android L-DLV-1, texto devolvido do STEP-DLV-03, rascunho ao voltar ao chat); envio otimista e fila sem conexão; teclado sobre o composer (`useKeyboardHeight`); conversa somente leitura.
- **Como verificar:** testes unitários de inserção no cursor, seleção, limite (999 + 😀), ⌫ com emoji composto e tom, recentes (ordem, sem repetição, 30); teste manual no Android e no iOS, claro e escuro, leitor de tela.
- **Riscos e rollback:** troca teclado/painel com salto visual; desempenho da grade em aparelhos mais lentos; rollback = reverter o commit (só app).

### STEP-EMJ-02 — Busca e tons de pele
- **Escopo:** busca em português sem acento, toque longo com 6 tons e tom lembrado.
- **Depende de:** STEP-EMJ-01.
- **O que deve continuar funcionando:** tudo do STEP-EMJ-01.
- **Como verificar:** testes unitários da busca ("coracao" → ❤️) e do tom lembrado; teste manual nos dois sistemas.
- **Riscos e rollback:** falta de dados em português (R-EMJ-3); rollback = reverter o commit.

**Riscos gerais:**
- R-EMJ-1: o limite de 1000 nas regras do banco pode contar emojis de outro jeito que o app. O DADOS confere com um teste de regras (1000 unidades com emojis aceito; 1001 negado) no STEP-EMJ-01.
- R-EMJ-2: `maxLength` do campo pode cortar um emoji no meio ao digitar pelo teclado.
- R-EMJ-3: busca depende de nomes em português gratuitos.

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-18 | Pedido do usuário: "Gostaria de envio de emojis nas mensagens". Mostradas 3 opções (reações, emoji grande, seletor no app). Esclarecimento do usuário: "quero poder selecionar os emojis como seleciono no whatsapp" → seletor no app (opção 3). Reações e emoji grande ficam fora do escopo, como ideias opcionais. Documento criado com as perguntas Q-EMJ-1 a 6. |
| 2026-12-18 | **Cancelado.** Resposta do usuário: "ja é possivel enviar pelo teclado do aparelho pode cancelar esta feature". Perguntas retiradas; passos STEP-EMJ-01/02 cancelados; dependências do STEP-ATT-02 retiradas. Achados sobre emojis registrados como L-DLV-4 (message-delivery-status §11). |

## 15. Perguntas em aberto

Nenhuma. As perguntas Q-EMJ-1 a Q-EMJ-6 e as suposições S-EMJ-1 a S-EMJ-4 foram retiradas com o cancelamento em 2026-12-18.
