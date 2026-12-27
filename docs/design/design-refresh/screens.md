# Telas: especificação

> Parte do [design-refresh](README.md). Componentes em [components.md](components.md); tokens em [tokens/theme.ts](tokens/theme.ts). Imagens em [images/](images/).
> Os textos estão em pt-BR. Rodada 2 (2026-12-10): REQ, CON e ACS resolvidos; telas de perfil, conta, imagens, grupos e avisos acrescentadas (seções 11 a 19). Rodada 3 (2026-12-11): tela "Complete seu cadastro" (seção 20, STEP-SEC-02). 2026-12-17: bloquear e desbloquear (seção 21, STEP-CON-02) e variações do aviso de somente leitura (seção 22, STEP-CON-03); aviso "Confirme seu e-mail" revisado (seção 11, STEP-ACS-02); Trocar senha revisada (seção 14, STEP-ACS-03); Editar perfil e nome do perfil público revisados (seção 13, STEP-PRF-01); foto compacta (seção 13.11, STEP-PRF-02, 2026-12-18); Perfil do contato revisado (seção 12, STEP-PRF-03, 2026-12-18); perfil aberto a partir de um pedido (seção 12.11, STEP-PRF-04, 2026-12-18); avisos dentro do app revisados (seção 19, STEP-PSH-01, 2026-12-21); presença, digitando e leitura (seção 23, PRS) e menu da mensagem, edição, apagar e arquivadas (seção 24, MSG), 2026-12-21. Os IDs (FR-…, BR-…) apontam para `docs/requirements/`.

## 0. Navegação

```
Deslogado (stack)                Logado sem perfil (stack): só Complete seu cadastro (seção 20)
                                 Logado (stack)
  Login ──► Criar conta            Tabs (bottom)
     └───► Recuperar senha           ├─ Conversas ──► Chat
                                     ├─ Contatos  ──► Chat
                                     ├─ Pedidos   ──► Perfil (pedido, §12.11)
                                     └─ Conta ──► Editar perfil · Trocar senha
                                     │          · Usuários bloqueados · Excluir conta
                                   Adicionar contato (de Contatos, Pedidos, "Nova conversa" e estados vazios)
                                   Novo grupo (de "Nova conversa") ──► Nome do grupo ──► Chat do grupo
                                   Chat ──► Perfil do contato | Dados do grupo
                                   Visualizador de imagem, Prévia de envio (modais)
```

- **Tab bar** (`@react-navigation/bottom-tabs`):
  - fundo `surface`, borda superior de 1 px `outlineVariant`;
  - ícone ativo preenchido com uma pílula `primaryContainer` de 56 × 30 por trás; rótulo ativo em `primary` com peso 600;
  - inativos com ícone de contorno e rótulo em `onSurfaceVariant`;
  - rótulos em `typography.caption` com `maxFontSizeMultiplier = maxFontScale.fixed`.
- **Abas:**

  | Aba | Ícone (Ionicons) | Badge |
  |---|---|---|
  | Conversas | `chatbubble-outline` / `chatbubble` | conversas com não lidas (BR-UNR-003) |
  | Contatos | `people-outline` / `people` | — |
  | Pedidos | `mail-outline` / `mail` | pedidos recebidos pendentes |
  | Conta | `person-circle-outline` / `person-circle` | — |

- **Rótulo acessível de cada aba:** "Conversas, 2 não lidas" (singular "1 não lida"; detalhes em §4) ou "Pedidos, 1 pendente".
- **Cabeçalho das abas:** próprio, com título grande (`typography.headline`) à esquerda e, nas abas de lista, um `IconButton tonal` à direita (D17): "Nova conversa" (`create-outline`, abre `ActionSheet` com "Novo grupo" e "Adicionar contato") em Conversas; "Adicionar contato" (`person-add-outline`) em Contatos e Pedidos. Abaixo dele, quando houver: busca ou segmented. Fundo `surface`, com `insets.top`.
- **Cabeçalho nativo** (Criar conta, Recuperar senha, Adicionar contato, Chat): fundo `surface`, título em `typography.title` com `onSurface`, voltar em `primary`, borda inferior `outlineVariant`.
- **Transições:** o padrão da native stack.

## 1. Login

<img src="images/login-light-mobile.png" width="240"> <img src="images/login-dark-mobile.png" width="240"> <img src="images/login-light-error.png" width="240"> <img src="images/login-light-loading.png" width="240">

- **Objetivo:** entrar. **Ação principal:** "Entrar".
- **Layout** (`FormScreen isCentered`, sem header):
  - marca: logo de 72, "Prosa" (28/34, peso 800) e a frase "Converse com seus contatos em tempo real." (`bodySmall`, `onSurfaceVariant`);
  - E-mail (`EmailField`);
  - Senha (`PasswordField`, `returnKeyType="go"`, envia ao confirmar);
  - "Esqueceu a senha?" (`Button text sm`, alinhado à direita);
  - "Entrar" (`Button filled`);
  - no rodapé: "Ainda não tem conta?" + `Button text` "Criar conta".
- **Estados:**

  | Estado | Comportamento |
  |---|---|
  | Padrão | Como no layout. |
  | Carregando | O botão mostra spinner + "Entrando…"; os campos continuam editáveis. |
  | Erro de credencial | `InlineMessage error` "E-mail ou senha incorretos." acima dos campos, a senha é limpa e o foco vai para a Senha (CUR-02). |
  | Campos vazios | Erro no campo: "Digite seu e-mail." / "Digite sua senha." |
  | Sem internet | `InlineMessage error` com o texto de `toUserMessage`. |

- **Teclado:** o conteúdo rola. O e-mail usa `returnKeyType="next"` e leva o foco para a Senha.

## 2. Criar conta

<img src="images/signup-light-mobile.png" width="240"> <img src="images/signup-dark-mobile.png" width="240"> <img src="images/signup-light-error.png" width="240">

- **Ação principal:** "Criar conta".
- **Layout:** título "Crie sua conta" (`display`), "Leva menos de um minuto." (`bodySmall`), e então:
  - Nome, com a ajuda "Como seus contatos vão te ver.";
  - E-mail;
  - Senha, com a ajuda "Mínimo de 8 caracteres." (FR-ACS-001; o número vem da constante do schema);
  - botão "Criar conta".
- **Validação:** no campo, ao sair dele e ao enviar. Erros de servidor (e-mail já em uso, rede) aparecem num `InlineMessage error` acima do botão.
- **Sucesso:** o `RootNavigator` troca a pilha sozinho e a Home já mostra o aviso "Confirme seu e-mail" (seção 11; Q9 = B, sem bloqueio).

## 3. Recuperar senha

<img src="images/forgot-light-mobile.png" width="240"> <img src="images/forgot-light-success.png" width="240"> <img src="images/forgot-dark-success.png" width="240">

- O título do header muda de "Esqueceu a senha" para **"Recuperar senha"**.
- **Layout:** o texto "Informe seu e-mail. Enviaremos um link para você criar uma nova senha.", o E-mail e o botão "Enviar link".
- **Sucesso:** `InlineMessage success` com o texto neutro atual (CUR-03). O botão vira `outline` "Voltar para o login", que faz `goBack`.

## 4. Conversas (aba)

<img src="images/conversations-light-mobile.png" width="240"> <img src="images/conversations-dark-mobile.png" width="240"> <img src="images/conversations-light-loading.png" width="240"> <img src="images/conversations-light-empty.png" width="240"> <img src="images/conversations-light-error-offline.png" width="240"> <img src="images/conversations-light-search-empty.png" width="240">

- **Objetivo:** retomar conversas. **Ação principal:** tocar numa conversa.
- **Cabeçalho:** "Conversas", o botão "Adicionar contato" e o `SearchField` (SRC). A busca não aparece nos estados carregando, vazio e erro.
- **Item** (`ListItem` + `Avatar`):
  - título: o nome;
  - meta: a data (BR-UNR-004);
  - subtítulo: a prévia, com "Você: " quando a última mensagem é minha (FR-UNR-004);
  - trailing: o `Badge` de não lidas;
  - com não lidas, usa a variante `isUnread`.
- **Data e prévia (STEP-UNR-01).** Fechado para implementação; o contador e `isUnread` ficam para o STEP-UNR-02.

  | Parte | Regra |
  |---|---|
  | Posição da data | Slot `meta` do `ListItem`: canto superior direito, na linha do nome. Nunca é cortada; o nome é que corta com "…". |
  | Estilo da data | `typography.caption`, cor `onSurfaceVariant` (6,38:1 claro, 9,81:1 escuro sobre `surface`). Sem números tabulares nem ícone. |
  | Texto da data | `updatedAt` no fuso do aparelho (BR-UNR-004): hoje "14:05" (24 h); ontem "Ontem"; de 2 a 6 dias "terça" (minúsculo, sem "-feira": domingo, segunda, terça, quarta, quinta, sexta, sábado); 7 dias ou mais "05/11/2026". Os dias são de calendário, não de 24 h. `updatedAt` no futuro (relógio do aparelho atrasado) conta como hoje. |
  | Prévia | Slot `subtitle`: `typography.bodySmall`, `onSurfaceVariant`, 1 linha. Uma única string: "Você: " + o texto (`messageBodyText`), sem estilo diferente no prefixo, e o "…" corta o conjunto no fim. O prefixo só aparece quando `lastSenderUid` é o meu uid. Mensagem não suportada: "Você: Mensagem não suportada nesta versão." |
  | Ordem | `updatedAt` decrescente (a mais recente no topo); empate pelo nome. Uma mensagem nova sobe o item sem animação. |
  | Atualização | A data é recalculada ao renderizar, ao voltar o app para o primeiro plano e ao focar a aba, para "14:05" virar "Ontem" depois da meia-noite e para refletir troca de fuso (§9 dos requisitos). Não precisa de timer. |
  | Tema | Só tokens; o claro e o escuro já estão nas imagens acima. |
  | Fonte ampliada (até 200%) | Nome e prévia em 1 linha com "…" (§10). Se o nome e a data não cabem juntos, a data passa para baixo do nome (o `ListItem` já faz isso). A data nunca corta. |
  | Leitor de tela | Um único elemento, `accessibilityRole="button"`, rótulo "{nome}, {prévia}, {data falada}". Data falada: hoje "às 14:05"; "ontem"; "na terça"; antiga "em 05/11/2026". Exemplos: "Ana Souza, Você: Combinado!, às 14:05" e "Bruno Lima, Até amanhã, ontem". O STEP-UNR-02 acrescenta "{n} mensagens não lidas" depois do nome. |

  Fora deste passo: contador, `isUnread` e badge da aba (STEP-UNR-02), status de entrega, busca e prévia de grupo "{autor}: {texto}" (§18).
- **Não lidas (STEP-UNR-02).** Reusa `Badge` e a variante `isUnread` do `ListItem` (components.md §6 e §7). Sem componente nem token novo.

  | Parte | Regra |
  |---|---|
  | Contador no item | `Badge` no slot `trailing`: canto inferior direito, na linha da prévia, alinhado à direita sob a data. A prévia corta com "…" antes dele; o badge nunca corta. Valor = `unreadCount` do resumo; "99+" acima de 99 (`badgeLabel`); com 0 não aparece e a linha volta ao normal. |
  | Visual do badge | Pílula `sizes.badgeMinSize` (20) de altura e largura mínimas, padding horizontal 6, `radius.pill`, fundo `badge`, texto `onBadge` em `caption` peso 700. Contraste do texto: 5,80:1 (claro) e 7,66:1 (escuro). Pílula contra `surface`: 5,80:1 e 10,03:1 (mínimo 3:1). |
  | Negrito | Com `unreadCount > 0`, `isUnread`: nome peso 700; prévia em `onSurface` peso 600 (inclui "Você: ", se houver); data em `primary` peso 600 (6,19:1 claro, 7,60:1 escuro). Cor nunca sozinha: negrito + badge. |
  | Badge da aba Conversas | Número de **conversas** com `unreadCount > 0` (BR-UNR-003, S-UNR-2), não de mensagens. Mesmo `Badge`, no canto superior direito da pílula do ícone (sobrepõe ~8 do canto do ícone), com borda de 2 px em `surface`. "99+" acima de 99. Com 0 não aparece: nada de ponto ou "0". Aparece com a aba ativa ou inativa. |
  | Leitor de tela, item | O número entra depois do nome, mantendo a ordem do STEP-UNR-01: "{nome}, {n} mensagens não lidas, {prévia}, {data falada}". Singular "1 mensagem não lida"; acima de 99 "mais de 99 mensagens não lidas". Ex.: "Ana, 3 mensagens não lidas, Combinado!, às 14:05". Sem não lidas, o rótulo é o do STEP-UNR-01. |
  | Leitor de tela, aba | "Conversas, {n} não lidas"; singular "Conversas, 1 não lida"; acima de 99 "Conversas, mais de 99 não lidas"; com 0 só "Conversas". O badge em si não é lido (`Badge` já se esconde). |
  | Fonte ampliada (até 200%) | Os badges usam `maxFontScale.fixed` (1,5), então crescem no máximo 1,5×. Nome e prévia seguem em 1 linha com "…"; se a prévia e o badge não cabem juntos, o badge passa para baixo da prévia (comportamento atual do `ListItem`). |
  | Zerar ao abrir o chat | Sem feedback visual: sem animação, Snackbar ou som. Ao voltar, o item já está no peso normal e sem badge, e o badge da aba diminui ou some. Sem internet, zera na hora, localmente. |
  | Mensagem nova com a lista aberta | O item sobe para o topo (ordem do STEP-UNR-01), o badge aparece ou soma, sem animação nem vibração. Mensagem recebida com o chat aberto não gera badge. |
  | Tema | Só tokens; `badge`/`onBadge` já têm as variantes clara e escura. |
- **Estados:**

  | Estado | Comportamento |
  |---|---|
  | Carregando | `SkeletonList`. |
  | Vazio | Ícone `chatbubble-outline`, "Nenhuma conversa ainda", "Escolha um contato para começar a conversar." e o botão "Ver contatos" (vai para a aba Contatos). |
  | Erro | `ErrorState` + "Tentar de novo". |
  | Sem internet | `ConnectionBanner` abaixo do cabeçalho. A lista já carregada continua visível. |
  | Busca sem resultado | Ícone `search-outline` + "Nenhuma conversa encontrada para "{termo}"." (FR-SRC-002). |

## 5. Contatos (aba)

<img src="images/contacts-light-mobile.png" width="240"> <img src="images/contacts-dark-mobile.png" width="240"> <img src="images/contacts-light-empty.png" width="240">

- **Item:** avatar, nome e e-mail, em ordem alfabética. Tocar abre o Chat.
- **Vazio:** ícone `people-outline`, "Você ainda não tem contatos", "Envie um pedido pelo e-mail da pessoa. Quando ela aceitar, vocês podem conversar." e o botão "Adicionar contato" (com ícone).
- **Busca sem resultado:** "Nenhum contato encontrado para "{termo}"." (FR-SRC-001).
- **Carregando, erro e sem internet:** iguais aos de Conversas.
- **Toque longo** (CON): `ActionSheet` com o nome no título e os itens "Ver perfil", "Remover contato" (destrutivo) e "Bloquear" (destrutivo). As mesmas ações ficam em `accessibilityActions` no item, para quem usa leitor de tela. As confirmações estão na seção 8; o bloqueio completo (STEP-CON-02), na §21.

## 6. Pedidos (aba)

<img src="images/requests-received-light-mobile.png" width="240"> <img src="images/requests-received-dark-mobile.png" width="240"> <img src="images/requests-sent-light-mobile.png" width="240">

- **Cabeçalho:** "Pedidos", o botão "Adicionar contato" e o `SegmentedControl` "Recebidos (n)" / "Enviados (n)" (FR-REQ-002).
- **Item recebido:** avatar, nome, e-mail, meta "há 2 dias" (data relativa) e, na linha de ações, `Button filled sm` "Aceitar" e `Button outline sm` "Recusar". Do mais recente para o mais antigo (FR-UNR-005).
- **Item recebido, mais opções:** um `IconButton` "Mais opções" (`ellipsis-horizontal`) depois de Recusar abre um `ActionSheet` com "Bloquear {nome}" (destrutivo), confirmado pelo `Alert` de bloqueio (seção 8). Estados durante e depois do bloqueio: §21.3.
- **Abrir o perfil (STEP-PRF-04):** nos dois segmentos, a parte de cima do item (avatar, nome, e-mail e data) abre o perfil da pessoa; os botões da linha de ações não. Leitor de tela: ação "Ver perfil". Detalhes: §12.11.1.
- **Item enviado:** avatar, nome, e-mail, meta ("há 5 dias") e `Button text sm` "Cancelar". Não existe estado "recusado": quando o destinatário recusa o pedido, ou bloqueia o remetente, o item some de "Enviados" em silêncio, sem Snackbar nem aviso; só o contador "Enviados (n)" diminui (FR-REQ-004, Q-REQ-2 = B, Q-REQ-3 = A; BR-CON-007). O remetente pode enviar outro pedido na hora (depois de um bloqueio, o envio cai no erro da seção 9). **[Adiado em 2026-12-14]** Expiração: pedidos com mais de 30 dias deixariam de aparecer (BR-REQ-007, STEP-REQ-02, backlog).
- **Comportamento:**
  - "Aceitar": spinner no próprio botão, e os dois botões daquele item ficam ocupados (os outros itens continuam livres). Ao terminar, o item sai com um fade e aparece o Snackbar "Agora você e {nome} são contatos." com a ação "Conversar", que abre o Chat.
  - "Recusar": pede confirmação com `Alert` "Recusar pedido de {nome}?", botões "Cancelar" e "Recusar" (destrutivo). Depois, o Snackbar "Pedido recusado.".
  - "Cancelar" (enviado): `Alert` "Cancelar pedido para {nome}?", botões "Voltar" e "Cancelar pedido" (destrutivo). Depois, o Snackbar "Pedido cancelado.". Se o pedido já foi aceito, recusado ou removido por um bloqueio (o toque em "Cancelar" chegou junto com a mudança, ou o `Alert` estava aberto quando o item saiu da lista): Snackbar "Este pedido não está mais pendente." e a lista se atualiza (FR-REQ-003).
  - Erro numa ação: Snackbar com o texto de `toUserMessage`. O item volta ao estado normal. O `ErrorText` solto no topo deixa de existir.
- **Vazio:** ícone `mail-outline` + "Nenhum pedido recebido." / "Nenhum pedido enviado." (FR-REQ-002), mais o botão "Adicionar contato".

## 7. Conta (aba) = Minha conta

<img src="images/account-light-mobile.png" width="240"> <img src="images/account-dark-mobile.png" width="240"> <img src="images/account-light-unverified.png" width="240"> <img src="images/account-light-signout-confirm.png" width="240"> <img src="images/account-dark-signout-confirm.png" width="240">

- **Layout** (FR-ACS-005):
  - título "Conta";
  - `NoticeBanner` "Confirme seu e-mail", enquanto o e-mail não estiver confirmado (D18);
  - `ProfileHeader` (avatar `xl` com foto ou iniciais, nome, e-mail) + `Button tonal sm` "Editar perfil";
  - grupos `SettingsGroup`:
    - **CONTA:** "Editar perfil" (`person-outline`), "Trocar senha" (`key-outline`);
    - **PRIVACIDADE:** "Online e visto por último" (PRS-01) e "Confirmações de leitura" (PRS-03), com `Switch` e rodapé (§23.2); "Usuários bloqueados" (`ban-outline`, com o número de bloqueados como `value`);
    - **SESSÃO:** "Sair" (destrutivo, `log-out-outline`);
    - grupo final sem rótulo: "Excluir conta" (destrutivo, `trash-outline`). Fica separado de "Sair" para não ser tocado por engano;
  - rodapé: "Prosa {versão}".
- Cada item só aparece quando a funcionalidade dele for entregue.
- **Sair** (FR-ACS-004 / BR-DSG-004): `Alert` "Sair da conta?", com a mensagem "Você precisará entrar de novo com seu e-mail e senha." e os botões "Cancelar" e "Sair" (destrutivo).

## 8. Chat

<img src="images/chat-light-mobile.png" width="240"> <img src="images/chat-dark-mobile.png" width="240"> <img src="images/chat-light-empty.png" width="240"> <img src="images/chat-light-failed.png" width="240"> <img src="images/chat-dark-failed.png" width="240"> <img src="images/chat-light-failed-actions.png" width="240"> <img src="images/chat-light-new-messages.png" width="240"> <img src="images/chat-light-counter.png" width="240">

- **Cabeçalho nativo:**
  - `headerTitle` personalizado com `Avatar sm` + o nome (`title`, 1 linha com "…"). O nome completo vai no `accessibilityLabel` (BR-DSG, nomes longos).
  - Tocar no avatar ou no nome abre **Perfil do contato** (seção 12) ou **Dados do grupo** (seção 18).
  - À direita, `IconButton` "Mais opções" (`ellipsis-horizontal`), que abre um `ActionSheet`:
    - conversa 1:1: "Ver perfil", "Remover contato" (destrutivo), "Bloquear" (destrutivo);
    - grupo: "Dados do grupo", "Sair do grupo" (destrutivo).
    - Em conversa 1:1 somente leitura, o menu mostra "Ver perfil" (STEP-PRF-03) e "Bloquear" (Q-CON-4 = A; some se eu já bloqueei, §21.1).
  - **Remover:** `Alert` "Remover {nome} dos contatos?", com os botões "Cancelar" e "Remover" (destrutivo). Depois, o chat passa a somente leitura e aparece o Snackbar "{nome} foi removido dos contatos.".
  - **Bloquear:** `Alert` "Bloquear {nome}?", com a mensagem "Esta pessoa não poderá te enviar pedidos nem mensagens. Ela não será avisada." e os botões "Cancelar" e "Bloquear" (destrutivo). Depois, o Snackbar "Você bloqueou {nome}." e o chat fica somente leitura com "Vocês não são mais contatos." sem botão; "Você bloqueou {nome}." com "Desbloquear" chega no STEP-CON-03 (D20, D28). Estados e erros: §21.
  - Subtítulo "online" / "visto por último" / "digitando…": §23 (PRS). Último item do menu "…": "Apagar conversa" (destrutivo, §24.6, MSG-05).
- **Lista de mensagens:**
  - `FlatList` **invertida** (`inverted`), com fundo `background` e padding horizontal `spacing.ms`;
  - `DateSeparator` quando o dia muda;
  - agrupamento D13;
  - `HistoryEdge` no topo (FR-HIS-001).
  - A rolagem automática só acontece quando o usuário já está no fim (FR-HIS-002). Senão, aparece o `NewMessagesButton`.
- **Estados:**

  | Estado | Comportamento |
  |---|---|
  | Carregando | 4 balões skeleton alternados (esquerda e direita) em `surfaceVariant`. |
  | Conversa nova | Ícone de chat, "Início da conversa" e "Diga olá para {nome}!", centralizados. O composer já ganha o foco. |
  | Erro ao carregar | `ErrorState` no lugar da lista. O composer continua visível. |
  | Sem internet | `ConnectionBanner` abaixo do header. As mensagens enviadas ficam em "enviando" (BR-DLV-004). |
  | Envio | Otimista: o balão aparece na hora com o status `sending` → `sent`. Depois de 15 s sem confirmação, vira `failed` (FR-DLV-001 a 003). |

- **Composer:** conforme o [MessageComposer](components.md#messagecomposer-muda). O campo é limpo ao enviar.
- **Somente leitura** (CON, DEL, GRP; D19 e D20): o composer é trocado pelo `ReadOnlyNotice`. O histórico continua visível e rolável, e o menu "…" fica com "Ver perfil" e, em 1:1, "Bloquear" (§21.1).
  - **Conta excluída** (Q13 = A): o cabeçalho mostra "Usuário excluído" com o avatar genérico, sem subtítulo, sem "…" e não abre perfil; detalhes e mudança ao vivo no [§16.1](#161-step-del-01-conta-excluída-vista-pelos-outros).
  - **Envio rejeitado** porque o outro removeu ou bloqueou durante a conversa: o balão fica `failed` com o motivo "Não foi possível enviar. Vocês não são mais contatos." e sem "Tentar de novo" (FR-CON-002, FR-DLV-003). Em seguida, o composer vira o `ReadOnlyNotice`.

<img src="images/chat-light-menu.png" width="240"> <img src="images/chat-light-readonly.png" width="240"> <img src="images/chat-dark-readonly.png" width="240"> <img src="images/chat-light-blocked.png" width="240"> <img src="images/chat-light-deleted-user.png" width="240">
- **Teclado:**
  - iOS: `KeyboardAvoidingView behavior="padding"` com `keyboardVerticalOffset = useHeaderHeight()` (no lugar do `IOS_HEADER_HEIGHT` fixo);
  - Android: `behavior="height"`;
  - o `insets.bottom` só é aplicado com o teclado fechado.
  - **A validar no Android com edge-to-edge.**

## 9. Adicionar contato

<img src="images/add-contact-light-mobile.png" width="240"> <img src="images/add-contact-dark-mobile.png" width="240"> <img src="images/add-contact-light-error.png" width="240"> <img src="images/add-contact-light-success.png" width="240"> <img src="images/add-contact-dark-success.png" width="240">

- **Ação principal:** "Enviar pedido".
- **Layout** (`FormScreen`, header "Adicionar contato"):
  - círculo de 96 em `primaryContainer` com o ícone `person-add-outline`;
  - o texto "Digite o e-mail da pessoa. Ela recebe seu pedido e, quando aceitar, vocês podem conversar.";
  - E-mail, com `autoFocus` e `returnKeyType="send"`;
  - `Button filled` "Enviar pedido".
- **Estados:**

  | Estado | Comportamento |
  |---|---|
  | Carregando | Spinner no botão + "Enviando…". O GIF sai. |
  | Erros de regra | Erro no campo: "Não é possível enviar um pedido para si mesmo.", "Este usuário já está nos seus contatos.", "Você já enviou um pedido para esta pessoa.", "Este usuário já te enviou um pedido. Veja na aba Pedidos." e similares (FR-REQ-001). A borda fica em `error` e o foco volta ao campo. |
  | Rede ou erro genérico | `InlineMessage error` acima do botão. |
  | Não cadastrado (Q4 = B) | Erro no campo: "Este usuário não está cadastrado na plataforma." |
  | Eu bloqueei a pessoa (Q-CON-3 = A, STEP-CON-02) | Erro no campo: "Você bloqueou esta pessoa. Desbloqueie para enviar um pedido." |
  | A pessoa me bloqueou | Erro no campo: "Não é possível enviar um pedido para esta pessoa agora." (FR-REQ-001, FR-CON-002). Texto neutro: o bloqueio não é avisado (S-CON-1). |
  | **[Adiado em 2026-12-14]** Recusa há menos de 7 dias (BR-REQ-005, STEP-REQ-02) | Quando o intervalo voltar: o mesmo erro e o mesmo texto do bloqueio. Na fase 2 não existe: depois de uma recusa, o remetente pode reenviar na hora. |
  | Sucesso | O campo é limpo e o usuário continua na tela, para poder mandar outro pedido. Snackbar "Pedido enviado com sucesso! Aguarde até o usuário aceitar." (BR-REQ-006), com a ação "Ver enviados", que abre Pedidos → Enviados. |
  | Vindo do aviso de somente leitura (STEP-CON-03) | O e-mail já vem preenchido, o teclado não abre e o foco do leitor de tela vai para o botão. Detalhes e retorno ao chat: §22.3. |

## 10. Responsividade, fonte ampliada e tema

- Só retrato no celular (D6). Formulários com no máximo 480 de largura e centralizados.
- **Fonte ampliada até 200%:**
  - os textos quebram linha, exceto os títulos de lista, que ficam em 1 linha com "…";
  - as ações dos itens de Pedidos já ficam numa linha própria;
  - o cabeçalho grande quebra em 2 linhas;
  - a tab bar e os badges usam `maxFontScale.fixed` (1,5).
- **Tema escuro:** todas as telas acima têm a variante escura (imagens `*-dark-*`). Sem sombras: a separação vem das superfícies (`surface` sobre `background`) e dos divisores.

## 11. Aviso "Confirme seu e-mail" (ACS, Q9 = B; pronto para o STEP-ACS-02)

> Revisado em 2026-12-17 para o STEP-ACS-02 (FR-ACS-002, BR-ACS-002, BR-ACS-003, BR-ACS-006 e §9 de [account-security](../../requirements/account-security/README.md)). O `NoticeBanner` é novo no código; usa só tokens e componentes existentes (`Button text sm` com `isLoading`, `Snackbar`, `ConnectionBanner`). Perguntas respondidas: §11.8.

<img src="images/conversations-light-unverified.png" width="240"> <img src="images/conversations-dark-unverified.png" width="240"> <img src="images/account-light-unverified.png" width="240"> <img src="images/account-dark-unverified.png" width="240">

### 11.1 Quando e onde aparece

- Enquanto `emailVerified` for falso, em contas novas e antigas (BR-ACS-006). Não bloqueia nada e não pode ser dispensado.
- Só nas abas **Conversas** e **Conta** (D18), dentro do `header` da aba (o mesmo lugar do `ConnectionBanner` hoje, em `HomeScreen`), nesta ordem, de cima para baixo:
  1. `TabHeader` (título e botão);
  2. `ConnectionBanner` (quando sem internet);
  3. `NoticeBanner`;
  4. conteúdo da aba: em Conversas, o `SearchField` e depois a lista; em Conta, o perfil e os grupos.
- O banner é fixo (não rola) e **empurra** o conteúdo para baixo: nunca fica por cima da busca nem da lista. Ocupa toda a largura, sem raio.
- Ao sumir (e-mail confirmado), a altura anima até 0 (`motion.duration.normal`) e a busca e a lista sobem juntas. Com "Reduzir movimento", some na hora.
- O estado do aviso (texto, espera do reenvio, "Já confirmei" em andamento) é **um só** para as duas abas: o que acontece em Conversas aparece igual em Conta.

### 11.2 Conteúdo

- Fundo `primaryContainer`; ícone `mail-unread-outline` (`iconSize.md`) e textos em `onPrimaryContainer`.
- Título "Confirme seu e-mail" (`labelSmall`); texto "Enviamos um link para {e-mail}." (`bodySmall`; o e-mail quebra linha, sem "…").
- Ações: dois `Button text sm`, "Já confirmei" e "Reenviar e-mail", na cor `primary` (o `Button` atual, sem variação nova), alinhadas com o texto e com quebra de linha quando não cabem (`flexWrap`).
- Padding `spacing.ms` (topo) × `spacing.md` (lados) e `spacing.xs` embaixo (os botões já têm a própria altura de 36 + `hitSlop` até 48).

### 11.3 "Já confirmei"

<img src="images/email-notice-light-checking.png" width="240"> <img src="images/email-notice-light-not-yet.png" width="240"> <img src="images/email-notice-dark-not-yet.png" width="240">

| Momento | Comportamento |
|---|---|
| Ao tocar | O app recarrega o usuário no Firebase Auth. O botão mostra o spinner (`isLoading`, rótulo acessível "Verificando confirmação"); "Reenviar e-mail" fica desabilitado enquanto isso. |
| Confirmado | O banner some (§11.1) nas duas abas (o mesmo vale para a conferência ao voltar para a frente, §11.7). Leitor de tela: `announceForAccessibility("E-mail confirmado.")`. Sem Snackbar. |
| Ainda não confirmado | O **texto do banner** troca para "Ainda não identificamos a confirmação. Abra o link enviado para seu e-mail." (o título e as ações continuam). O texto tem `accessibilityLiveRegion="polite"` (Android) e, no iOS, é anunciado com `announceForAccessibility` (a live region não existe no iOS). Ele fica até o próximo "Já confirmei" ou até um reenvio com sucesso, quando volta a "Enviamos um link para {e-mail}.". |
| Sem internet | Snackbar "Sem conexão com a internet."; nada muda. A conexão é conferida no toque (como nos outros fluxos). |
| Muitas tentativas | Snackbar "Muitas tentativas. Tente novamente em alguns minutos." |
| Outro erro | Snackbar com `toUserMessage`. |

### 11.4 "Reenviar e-mail" e espera de 60 s

<img src="images/email-notice-light-resent.png" width="240"> <img src="images/email-notice-light-countdown.png" width="240"> <img src="images/email-notice-dark-countdown.png" width="240"> <img src="images/email-notice-light-too-many.png" width="240">

| Momento | Comportamento |
|---|---|
| Ao tocar | Spinner no botão (`isLoading`, rótulo "Reenviando e-mail"); "Já confirmei" continua livre. |
| Sucesso | Snackbar "E-mail reenviado.". O botão fica desabilitado com o rótulo **"Reenviar em {s} s"** (60 → 1), atualizado a cada segundo, com números de largura fixa (`fontVariant: ['tabular-nums']`) para o texto não pular. Visual de desabilitado do `Button` (opacidade 0,38, isento pela WCAG 1.4.3). No fim, volta a "Reenviar e-mail". |
| Leitor de tela durante a espera | O botão tem `accessibilityState={{ disabled: true }}` e o rótulo "Reenviar e-mail, disponível em {s} segundos" (lido quando o foco chega nele). A contagem **não** é anunciada a cada segundo. Anúncios: no início, o próprio Snackbar; no fim, `announceForAccessibility("Você já pode reenviar o e-mail.")`. |
| Sem resposta em 10 s (resultado desconhecido: o e-mail pode ter saído) | A espera de 60 s **começa** (como no sucesso, para não arriscar dois envios seguidos); o texto do banner não muda. Snackbar sem ação: "O envio pode não ter sido concluído. Se o e-mail não chegar, tente novamente em 1 minuto." (evita "confirmar", que no banner significa confirmar o e-mail; "tente novamente em…" repete o tom de "Muitas tentativas"). |
| Sem internet | Snackbar "Sem conexão com a internet."; a espera não começa. |
| Muitas tentativas (§9) | Snackbar "Muitas tentativas. Tente novamente em alguns minutos."; a espera não começa e o botão continua habilitado (o limite do Firebase continua valendo). |
| Outro erro | Snackbar com `toUserMessage`; a espera não começa. |

- A espera vale nas duas abas e continua correndo se o usuário troca de aba ou sai e volta da Home (ela é calculada pelo horário do último envio, não por um contador local da tela). A espera fica só na memória: fechar e reabrir o app libera o botão (§11.8, 1 = A). Ela também não começa com o e-mail automático do cadastro (2 = A).

### 11.5 Sem internet

<img src="images/email-notice-light-offline.png" width="240"> <img src="images/email-notice-dark-offline.png" width="240">

- O `ConnectionBanner` aparece **acima** do `NoticeBanner` (§11.1); os dois ficam visíveis.
- As ações continuam habilitadas (o `ConnectionBanner` já explica a situação); tocar mostra "Sem conexão com a internet." e nada muda.

### 11.6 Fonte ampliada, leitor de tela e temas

<img src="images/email-notice-light-large-font.png" width="240">

- **Fonte até 200%:** título, texto e e-mail quebram linha; as ações descem uma para cada linha quando não cabem. O ícone mantém o tamanho. O banner cresce e a lista rola abaixo dele (ele não é limitado em altura para não cortar texto).
- **Leitor de tela:** ordem de leitura: título, texto, "Já confirmei", "Reenviar e-mail". O ícone é decorativo (`importantForAccessibility="no"` / `accessibilityElementsHidden`). Título e texto ficam num grupo (`accessible`) com o rótulo "Confirme seu e-mail. {texto}"; os botões ficam fora do grupo, cada um com `accessibilityRole="button"`. O banner não rouba o foco ao aparecer.
- **Temas e contraste** (pares do README §4): `onPrimaryContainer` / `primaryContainer` 10,34 (claro) · 8,17 (escuro); ações `primary` / `primaryContainer` 4,89 · 4,59 (passam AA 4,5); `onWarningContainer` / `warningContainer` (`ConnectionBanner`) 9,22 · 10,77; Snackbar 12,46 · 14,67.

### 11.7 Verificação na abertura

- Ao abrir a Home (login ou app reaberto), o app usa o `emailVerified` atual do Auth (recarregado na abertura): se a pessoa confirmou com o app fechado, o aviso não aparece (BR-ACS-006). Enquanto esse valor não chega, o aviso não aparece (nunca piscar para quem já confirmou).
- **Ao voltar para a frente** (`AppState` passa a `active`, por exemplo depois de abrir o link no app de e-mail; §11.8, 3 = B): o app recarrega o usuário em silêncio, sem spinner no banner. Se `emailVerified` virou verdadeiro, o banner some com o mesmo comportamento de um "Já confirmei" confirmado: altura animada até 0 (instantâneo com "Reduzir movimento"), anúncio "E-mail confirmado." ao leitor de tela, sem Snackbar. Se não, nada muda (o texto não troca para "Ainda não identificamos…"). Erros e falta de internet nessa conferência são ignorados (sem Snackbar). Se um "Já confirmei" já estiver em andamento, a conferência não é repetida.

### 11.8 Perguntas (respondidas em 2026-12-17: "1A 2A 3B")

1. **Espera de 60 s com o app fechado e reaberto:** **A**, só na memória. Fechar e reabrir o app libera o botão; o limite do Firebase continua valendo.
2. **Espera depois do envio automático do cadastro:** **A**, não. A espera só começa depois de tocar em "Reenviar e-mail".
3. **Conferir ao voltar para a frente:** **B**, sim (§11.7).

## 12. Perfil do contato (PRF, FR-PRF-003)

> Revisado em 2026-12-18 para o STEP-PRF-03 (FR-PRF-003, BR-PRF-003, BR-PRF-005 de [profile](../../requirements/profile/README.md); FR-CON-001 e FR-CON-002 de [contact-management](../../requirements/contact-management/README.md)), parte do STEP-DSG-09. Sem token novo e sem mudança de dados ou de regras: só leituras que o app já faz (contatos, resumo da conversa, perfil público, bloqueios). Componentes reusados: `ProfileHeader` (com `subtitle` opcional, components.md §17), `Button tonal`, `SettingsGroup`/`SettingsRow` destrutiva, `ContactActionsSheet` (ganha "Ver perfil"), `ChatHeaderTitle` (ganha `onPress`), `LoadingView`, `ErrorState`, `ConnectionBanner`, `Snackbar`, `Alert` (`confirmDestructive`) e os hooks `useRemoveContact` e `useBlockUser` **sem mudança**. Perguntas respondidas: §12.10.

<img src="images/contact-profile-light.png" width="240"> <img src="images/contact-profile-dark.png" width="240"> <img src="images/contact-profile-light-photo.png" width="240"> <img src="images/contact-profile-dark-photo.png" width="240">

### 12.1 Entradas (as três abrem a mesma rota)

<img src="images/chat-light-header-profile-tap.png" width="240"> <img src="images/chat-light-menu-view-profile.png" width="240"> <img src="images/chat-dark-menu-view-profile.png" width="240"> <img src="images/chat-light-readonly-menu-view-profile.png" width="240"> <img src="images/chat-light-blocked-menu-view-profile.png" width="240"> <img src="images/contacts-light-sheet-view-profile.png" width="240"> <img src="images/contacts-dark-sheet-view-profile.png" width="240">

- **Rota de pilha** `ContactProfile: { contactId: string; name: string; from?: 'chat' }`. `name` é o nome exibido na origem (usado só como reserva, §12.3); `from: 'chat'` quando aberta a partir do chat (decide "Enviar mensagem", §12.4).

| Entrada | Gatilho | Detalhe |
|---|---|---|
| Cabeçalho do chat 1:1 | Toque no avatar **ou** no nome (`ChatHeaderTitle` inteiro é uma área só) | Vale para conversa aberta e somente leitura. **Não** vale para "Usuário excluído" (fase 4, §8) nem para grupo (abre Dados do grupo, §18). Pressionado: opacidade `stateOpacity.pressed`. Área de toque: largura do título × altura ≥ `sizes.touchTarget`. |
| Menu "…" do chat 1:1 | Item **"Ver perfil"** (`person-outline`, não destrutivo), **primeiro** item | Conversa aberta: "Ver perfil", "Remover contato", "Bloquear". Somente leitura: "Ver perfil", "Bloquear". Somente leitura e eu bloqueei: só "Ver perfil". |
| Contatos, toque longo | Item **"Ver perfil"**, primeiro item do `ActionSheet` (título "{nome}") | Também em `accessibilityActions` do item, antes de "Remover contato" e "Bloquear" (§21.8). |

- O toque num item do `ActionSheet` fecha a folha e então navega (mesmo padrão dos outros itens).
- **Mudança na §21.1/§21.5:** como "Ver perfil" está sempre no menu de um chat 1:1, o "…" **não some mais** quando eu bloqueio ou quando "Bloquear" não se aplica; ele só não aparece na conversa de conta excluída. O `ContactActionsSheet` ganha `onViewProfile` (components.md §17).

### 12.2 Layout

- **Objetivo:** ver quem é a pessoa e agir sobre o contato. **Ação principal:** "Enviar mensagem".
- Header nativo **sem título visível** (`headerTitle: ''`, `title: 'Perfil do contato'` para o histórico e o botão voltar do iOS), voltar padrão.
- Conteúdo num `ScrollView` com fundo `background`; no tablet, largura máxima `sizes.formMaxWidth`, centralizado (§10). De cima para baixo:
  1. `ProfileHeader` (padding `spacing.lg`): `Avatar xl` (96) com foto ou iniciais; nome em `headline`, **sem limite de linhas** (quebra; 60 caracteres cabem em até 2 linhas a 100%); e-mail em `bodySmall` `onSurfaceVariant`, que também quebra (sem "…").
  2. Slot `action` do `ProfileHeader`: `Button tonal` (tamanho `md`, 48 de altura) "Enviar mensagem" com ícone `chatbubble-outline`, `fullWidth={false}`, centralizado, com a margem do slot já existente (`spacing.md` acima).
  3. `SettingsGroup` sem rótulo, com os espaços já existentes (padding inferior `spacing.lg` do `ProfileHeader` + `paddingTop` `spacing.lg` do grupo, como na aba Conta; decidido em 2026-12-18: a separação maior afasta a ação principal das destrutivas), margem horizontal `spacing.md`: `SettingsRow isDestructive` "Remover contato" (`person-remove-outline`, `hasDivider`) e `SettingsRow isDestructive` "Bloquear {nome}" (`ban-outline`). Sem chevron. O título da linha quebra linha com nome longo.
- Sem item "Bloquear {nome}" quando eu já bloqueei a pessoa (só acontece se o bloqueio chegou e o contato ainda não sumiu; na prática o bloqueio já remove o contato e a tela vai para §12.5).

<img src="images/contact-profile-light-long-name.png" width="240">

### 12.3 Nome, foto e e-mail (BR-PRF-003, BR-PRF-005)

A tela usa o mesmo critério de "contato" do chat: `useChatAccess(contactId)` (`open` = contato; `readOnly` = não é mais contato; `unknown` = carregando).

| Estado | Nome | Avatar | E-mail |
|---|---|---|---|
| Contato (`open`) | `publicProfiles/{uid}/name`; reserva: `name` do contato; depois `route.params.name` | foto do perfil público, ou iniciais com a cor do uid | `contacts/{eu}/{uid}/email` |
| Não é mais contato (`readOnly`) | `name` do resumo da conversa (`chatDisplayName` com `isReadOnly`, §13.9); reserva: `route.params.name` | **sempre iniciais**, sem foto (Q17 = A) | `email` do resumo da conversa; sem resumo ou sem `email`: a linha não aparece |

- Troca de nome ou de foto chega ao vivo, sem animação e sem anúncio (§13.9). O perfil público só é assinado no estado `open` (como no chat), para não mostrar a foto a quem não é mais contato.
- Consequência aceita da BR-PRF-005: ao remover ou bloquear pela tela, o nome pode trocar do nome atual para o nome do resumo e a foto vira iniciais.

### 12.4 "Enviar mensagem"

- `from: 'chat'` → volta para o mesmo chat (`goBack()`), sem empilhar outro Chat.
- Vindo de Contatos → abre o Chat (`contactId`, nome exibido) **no lugar** do perfil (`popTo`/`replace`): voltar do chat leva a Contatos, sem ciclo Perfil ↔ Chat. Sem conversa ainda, o chat abre em "Início da conversa" (§8).
- Funciona sem internet (é só navegação).

### 12.5 Estados

<img src="images/contact-profile-light-not-contact.png" width="240"> <img src="images/contact-profile-dark-not-contact.png" width="240"> <img src="images/contact-profile-light-not-contact-no-email.png" width="240">

| Estado | Comportamento |
|---|---|
| Carregando (`unknown`: contatos ainda não chegaram) | `LoadingView` na tela toda (spinner só depois de 150 ms, D15). Normalmente não aparece: os contatos já estão no cache. |
| Erro ao ler os contatos | `ErrorState` padrão ("Não foi possível carregar", texto de `toUserMessage`) com "Tentar de novo" (`retry` da assinatura). Não mostra ações sem saber se é contato. |
| Contato | Layout completo (§12.2). |
| **Não é mais contato** | Sem "Enviar mensagem", sem "Remover contato", sem "Bloquear". No lugar do botão, uma linha centralizada: ícone `person-remove-outline` (`iconSize.sm`) + "Vocês não são mais contatos." em `bodySmall` `onSurfaceVariant`. Nome e avatar conforme §12.3. Vale também com pedido pendente e quando eu bloqueei (§12.10, perguntas 23 e 24). |
| Sem internet | `ConnectionBanner` logo abaixo do header; a tela mostra o último estado do cache. Ações continuam tocáveis; a falta de conexão é tratada no toque de confirmação (§12.6). |
| Muda ao vivo | Contato → não contato (o outro removeu ou bloqueou, ou eu agi em outro aparelho): a tela troca para "Não é mais contato" sem animação; um `Alert` de remover/bloquear aberto continua e segue §21.4 / BR-CON-005. Não contato → contato (pedido aceito): ações, nome atual e foto aparecem. |

<img src="images/contact-profile-light-loading.png" width="240"> <img src="images/contact-profile-light-error.png" width="240"> <img src="images/contact-profile-dark-error.png" width="240"> <img src="images/contact-profile-light-offline.png" width="240"> <img src="images/contact-profile-dark-offline-snackbar.png" width="240">

### 12.6 Remover e bloquear pela tela

<img src="images/contact-profile-light-remove-confirm.png" width="240"> <img src="images/contact-profile-dark-remove-confirm.png" width="240"> <img src="images/contact-profile-light-block-confirm.png" width="240"> <img src="images/contact-profile-dark-block-confirm.png" width="240">

- **Mesmas confirmações e mesmo código** dos STEP-CON-01/02, sem texto novo: `useRemoveContact()` → `Alert` "Remover {nome} dos contatos?" ("Cancelar" / "Remover" destrutivo); `useBlockUser().confirmBlock(target, nome)` → `Alert` "Bloquear {nome}?" com "Esta pessoa não poderá te enviar pedidos nem mensagens. Ela não será avisada." ("Cancelar" / "Bloquear" destrutivo). `{nome}` = nome exibido na tela.
- **Cópia do bloqueio (W9):** o `target` leva `name`/`email` como no chat (`useChatBlockCopy`: resumo da conversa, senão o contato). Nenhum dado novo.
- **Durante a gravação:** nada visível (gravação única e rápida, como em Contatos e no chat, §21.3).

<img src="images/contact-profile-light-removed.png" width="240"> <img src="images/contact-profile-dark-removed.png" width="240"> <img src="images/contact-profile-light-blocked.png" width="240"> <img src="images/contact-profile-dark-blocked.png" width="240">

| Resultado | Tela | Snackbar (acima do indicador de início, sem tab bar) |
|---|---|---|
| Removido | **Continua no perfil** (§12.10, pergunta 22), que passa a "Não é mais contato" (§12.5). Ao voltar: o chat já está somente leitura; em Contatos o item já saiu. | "{nome} foi removido dos contatos." |
| Bloqueado | Igual: continua no perfil, em "Não é mais contato". O chat de origem já mostra "Você bloqueou {nome}." (§22). | "Você bloqueou {nome}." |
| Sem internet no toque de confirmação | Nada muda. | "Sem conexão com a internet." (`cloud-offline-outline`) |
| Tempo esgotado | A tela já mostra o resultado (gravação local). | "{texto de sucesso} A mudança será enviada quando a conexão voltar." (`changeFailureMessage`, igual §21.4) |
| Erro do servidor ou da regra | Nada muda. | `toUserMessage` |
| Já estava bloqueado (BR-CON-005) | Como sucesso. | "Você bloqueou {nome}." |

- O Snackbar é o global (`SnackbarProvider`), então continua visível se a pessoa voltar logo em seguida.

### 12.7 Fonte ampliada e telas maiores

<img src="images/contact-profile-light-large-font.png" width="240">

- Até 200%: nome, e-mail, a linha "Vocês não são mais contatos." e as linhas de ação quebram; o botão cresce em altura; a tela rola. Avatar com 96 fixos; ícones com tamanho fixo.
- Tablet: coluna centralizada com `sizes.formMaxWidth` (§10). Só retrato no celular (D6).

### 12.8 Leitor de tela

- Ordem: voltar → bloco "{nome}, {e-mail}" (um elemento; só "{nome}" sem e-mail) → "Enviar mensagem" (rótulo "Enviar mensagem para {nome}") → "Remover contato" → "Bloquear {nome}". Não contato: bloco → "Vocês não são mais contatos." (`accessibilityRole="text"`).
- A foto é decorativa (não é lida).
- A troca ao vivo para "Não é mais contato" é anunciada uma vez (`accessibilityLiveRegion="polite"` no Android; `announceForAccessibility("Vocês não são mais contatos.")` no iOS). A primeira exibição não é anunciada (§22.2). Snackbars são anunciados como hoje.
- Cabeçalho do chat: o `ChatHeaderTitle` tocável vira `accessibilityRole="button"`, rótulo "{nome}", dica "Abre o perfil." (deixa de ser `header`). "Ver perfil" no menu: `accessibilityRole="button"` como os outros itens.
- Destrutivos identificados pelo texto ("Remover", "Bloquear"), não só pela cor. Áreas de toque: linhas 56, botão 48, "…" 48.
- "Reduzir movimento": nada muda (sem animação própria).

### 12.9 Contraste (pares do README §4, sem par novo)

| Par | Onde | Claro | Escuro |
|---|---|---|---|
| `onSurface` / `background` | nome | 15,87 | 16,00 |
| `onSurfaceVariant` / `background` | e-mail, "Vocês não são mais contatos." | 5,92 | 10,69 |
| `onPrimaryContainer` / `primaryContainer` | "Enviar mensagem" | 10,34 | 8,17 |
| `error` / `surface` | "Remover contato", "Bloquear {nome}" (texto e ícone) | 5,80 | 10,03 |
| `onSurface` / `surface` | nome no cabeçalho do chat, itens do `ActionSheet` | 17,12 | 14,67 |
| `inverseOnSurface` / `inverseSurface` | Snackbar | 12,46 | 14,67 |
| `onWarningContainer` / `warningContainer` | `ConnectionBanner` | 9,22 | 10,77 |
| `avatarText` / paleta de avatar | iniciais | ≥ 5,1 | ≥ 5,1 |

Todos passam WCAG 2.2 AA. Estado nunca só por cor: "não é mais contato" tem ícone + texto; destrutivos têm texto.

### 12.10 Perguntas (respondidas em 2026-12-18: "22A 23A 24A")

22. **Depois de remover ou bloquear pela tela, onde a pessoa fica?** **Resposta: A.** A) Continua no perfil, que passa a "Vocês não são mais contatos.", com o Snackbar (**recomendado**: igual ao chat, que também fica aberto e muda de estado; a pessoa vê o resultado onde agiu). B) Volta para a tela anterior (chat ou Contatos) e o Snackbar aparece lá.
23. **Quem não é mais contato: "Bloquear {nome}" continua na tela?** **Resposta: A.** A FR-PRF-003/STEP-PRF-03 diz que "as ações somem", mas no chat somente leitura o "…" ainda oferece "Bloquear" (Q-CON-4 = A). A) Some, como diz o requisito (**recomendado**: o bloqueio continua a um toque no "…" do chat, e a tela fica simples). B) Continua só "Bloquear {nome}" enquanto eu não bloqueei.
24. **Texto quando eu bloqueei a pessoa.** **Resposta: A.** A) Sempre "Vocês não são mais contatos." (**recomendado**: texto do requisito; desbloquear continua no aviso do chat e em Usuários bloqueados). B) "Você bloqueou {nome}." (como o aviso do chat, §22.1, caso 1), sem botão.

### 12.11 Perfil a partir de um pedido (STEP-PRF-04, FR-PRF-004)

> 2026-12-18. FR-PRF-004, BR-PRF-015 e BR-PRF-016 de [profile](../../requirements/profile/README.md) (respostas "2B 3B 4A 5A 6A 7A 8A 9A 10B"). Estende a mesma tela e a mesma rota do §12, **sem mudar o que já vale para o chat e Contatos** (§12.1 a §12.10). Sem token novo, sem texto visível novo e sem dado novo: só as leituras que Pedidos já faz (`contactRequests/{eu}/{x}`, `sentRequests/{eu}/{x}`, `publicProfiles/{x}`) e as ações W4, W5, W6 e W9. Componentes reusados: `ListItem` (`onPress` e `accessibilityActions`, que já existem), `ProfileHeader`, `Button filled`/`outline`, `SettingsGroup`/`SettingsRow` destrutiva, `Alert` (`confirmDestructive`), `Snackbar`, `ConnectionBanner`, `LoadingView`, `ErrorState`. Perguntas respondidas: §12.11.9.

<img src="images/request-profile-light.png" width="240"> <img src="images/request-profile-dark.png" width="240"> <img src="images/request-profile-sent-light.png" width="240"> <img src="images/request-profile-sent-dark.png" width="240">

#### 12.11.1 Entrada pela aba Pedidos (Recebidos e Enviados)

<img src="images/requests-light-profile-tap.png" width="240"> <img src="images/requests-dark-profile-tap.png" width="240"> <img src="images/requests-sent-light-profile-tap.png" width="240"> <img src="images/requests-sent-dark-profile-tap.png" width="240"> <img src="images/requests-light-view-profile-action.png" width="240">

- **Área de toque:** a parte de cima do item, que já é o `Pressable` do `ListItem` (avatar, nome, e-mail e a data "há 2 dias"; pergunta 25). Recebe `onPress` = abrir o perfil. A linha de ações ("Aceitar", "Recusar", "Mais opções", "Cancelar") fica **fora** dessa área, como hoje, e mantém a própria ação. Layout, tamanhos e divisores do item não mudam.
- **Pressionado:** `pressedOverlay` só na parte de cima (a linha de ações não escurece). Foco (teclado/leitor): anel `primary` interno na mesma área.
- **Item ocupado** (aceitando, recusando, cancelando, bloqueando): a parte de cima continua tocável (é só navegação); o perfil abre no estado atual e segue §12.11.4.
- **Leitor de tela:** o item vira `accessibilityRole="button"`, rótulo de hoje ("Pedido de {nome}, {e-mail}, há 2 dias" / "Pedido para {nome}, {e-mail}, há 1 hora"), dica "Abre o perfil." e `accessibilityActions` = ["Ver perfil"] (`VIEW_PROFILE_LABEL`, como em Contatos). Ativar o item ou a ação "Ver perfil" abre a mesma tela. Ordem de foco: item → "Aceitar" → "Recusar" → "Mais opções para {nome}" (enviado: item → "Cancelar").
- **Navegação:** empilha `ContactProfile` sobre as abas (sem tab bar), com `from: 'requests'` (§12.11.3). Voltar (botão, gesto, voltar do Android) leva a Pedidos no mesmo segmento e na mesma posição da lista.

#### 12.11.2 Layout por estado

Header, fundo, `ProfileHeader` (`Avatar xl`, nome `headline`, e-mail `bodySmall`), largura máxima no tablet e espaçamentos são os do §12.2. Só muda o slot `action` e o `SettingsGroup`:

| Estado (BR-PRF-015) | Slot `action` do `ProfileHeader` | `SettingsGroup` (mesmo espaçamento do §12.2) |
|---|---|---|
| **Pedido recebido pendente** | Linha centralizada com `spacing.ms` entre os botões e `flexWrap`: `Button filled md` "Aceitar" (**ação principal**) e `Button outline md` "Recusar", sem ícone (como no item), sem `fullWidth`, largura mínima igual nos dois (o maior dos dois). | `SettingsRow isDestructive` "Bloquear {nome}" (`ban-outline`), sem chevron. |
| **Pedido enviado pendente** | Vazio (sem botão). | `SettingsRow isDestructive` "Cancelar pedido" (`close-outline`), sem chevron. |
| **Pedido não está mais pendente** (aberta de Pedidos) | Linha centralizada: ícone `mail-outline` (`iconSize.sm`) + "Este pedido não está mais pendente." em `bodySmall` `onSurfaceVariant` (mesmo estilo de "Vocês não são mais contatos.", §12.5). | Nenhum. |
| **Contato** | Igual ao §12.2 ("Enviar mensagem"). | Igual ao §12.2. |

<img src="images/request-profile-light-initials.png" width="240"> <img src="images/request-profile-dark-initials.png" width="240"> <img src="images/request-profile-sent-light-email-only.png" width="240">

- **Por que assim:** a ação principal ("Aceitar") fica no mesmo lugar de "Enviar mensagem" no perfil de contato, e as ações destrutivas ficam no cartão de baixo, como no §12.2; "Aceitar" e "Recusar" ficam lado a lado, como no item da lista, para a decisão ter o mesmo peso visual que já tem em Pedidos. "Cancelar pedido" vai para o cartão (e não para um botão no topo) porque é uma ação destrutiva e a única da tela.

#### 12.11.3 Rota, estado e conteúdo

- **Rota:** `ContactProfile: { contactId: string; name: string; from?: 'chat' | 'requests'; email?: string }`. Vindo de Pedidos: `name` = nome **copiado no pedido** (enviado antigo sem nome: o e-mail, FR-REQ-002) e `email` = e-mail copiado. As outras entradas (§12.1) não mudam.
- **Escolha do estado** (BR-PRF-015, nesta prioridade, reavaliada ao vivo): 1) contato (`contacts/{eu}/{x}`) → Contato; 2) `contactRequests/{eu}/{x}` → recebido; 3) `sentRequests/{eu}/{x}` → enviado; 4) nenhum → "não está mais pendente" se `from === 'requests'`; para `from` chat ou Contatos, continua "Vocês não são mais contatos." (§12.5). Exceção da pergunta 26: aberta de Pedidos, depois de a tela já ter sido Contato, o estado 4 usa "Vocês não são mais contatos.".
- **Carregando:** até as três leituras (contatos, recebidos, enviados) terem o primeiro valor. Normalmente já estão no cache (Pedidos acabou de mostrá-las).

| Estado | Nome | Avatar | E-mail |
|---|---|---|---|
| Recebido / enviado | `publicProfiles/{x}/name`; reserva: `name` copiado no pedido (o mais recente); depois `route.params.name` | foto do perfil público (válida), senão iniciais com a cor do uid | `email` copiado no pedido; quando o nome exibido **é** o e-mail (enviado antigo sem nome e sem perfil público), a linha do e-mail não aparece |
| Não está mais pendente | último `name` copiado visto na tela (ou `route.params.name`) | **sempre iniciais** (o perfil público deixa de ser lido) | último `email` copiado visto (ou `route.params.email`) |
| Contato | como no §12.3 | como no §12.3 | como no §12.3 |

- O perfil público é assinado só nos estados recebido, enviado e contato. Fora deles a assinatura é desligada **antes** de qualquer leitura falhar: uma recusa de permissão do `publicProfiles` nunca aparece como erro; a tela fica com nome copiado e iniciais (BR-PRF-015, risco do STEP-PRF-04).
- Troca de nome ou foto chega ao vivo, sem animação (§12.3).

#### 12.11.4 Ações (mesmos hooks, confirmações e textos de Pedidos, BR-PRF-016)

<img src="images/request-profile-light-decline-confirm.png" width="240"> <img src="images/request-profile-dark-decline-confirm.png" width="240"> <img src="images/request-profile-light-block-confirm.png" width="240"> <img src="images/request-profile-sent-light-cancel-confirm.png" width="240"> <img src="images/request-profile-sent-dark-cancel-confirm.png" width="240">

| Ação | Confirmação (já existe) | Durante a gravação | Sucesso |
|---|---|---|---|
| "Aceitar" | nenhuma | spinner no próprio botão; "Recusar" e a linha "Bloquear" desabilitados (`opacity` de desabilitado, `accessibilityState.disabled`) | **Fica na tela**, que passa a Contato (§12.2) sem animação, e Snackbar "Agora você e {nome} são contatos." **sem** "Conversar" (Q-PRF-7 = A). |
| "Recusar" | `Alert` "Recusar pedido de {nome}?" ("Cancelar" / "Recusar" destrutivo) | spinner em "Recusar"; os outros desabilitados | **Volta para Pedidos** (`goBack()`), Snackbar "Pedido recusado." acima da tab bar; o item já saiu (Q-PRF-8 = A). |
| "Bloquear {nome}" | `Alert` de bloqueio do §21.2 | nada visível na linha (como §12.6); "Aceitar" e "Recusar" desabilitados | Volta para Pedidos, Snackbar "Você bloqueou {nome}." |
| "Cancelar pedido" | `Alert` "Cancelar pedido para {nome}?" ("Voltar" / "Cancelar pedido" destrutivo) | nada visível na linha; a linha fica desabilitada | Volta para Pedidos (Enviados), Snackbar "Pedido cancelado." |

<img src="images/request-profile-light-accepting.png" width="240"> <img src="images/request-profile-light-accepted.png" width="240"> <img src="images/request-profile-dark-accepted.png" width="240"> <img src="images/request-profile-light-declining.png" width="240"> <img src="images/requests-light-declined.png" width="240"> <img src="images/requests-dark-declined.png" width="240"> <img src="images/requests-sent-light-cancelled.png" width="240">

- `{nome}` nas confirmações e nos Snackbars = nome exibido na tela (o mesmo da lista). A cópia gravada no bloqueio (W9) é a do pedido, como em Pedidos.
- **Cancelar a confirmação:** nada muda (sem Snackbar, mesmos botões habilitados, foco volta ao botão tocado).
- **Sem estado intermediário:** durante a gravação e até a navegação (recusar, cancelar, bloquear) ou até o contato chegar (aceitar), a tela **mantém** o conteúdo e o estado em que estava, mesmo que o pedido já tenha sumido da leitura; não pisca "Este pedido não está mais pendente." nem troca foto por iniciais antes de sair.
- **Sem internet / tempo esgotado / erro:** os mesmos retornos de Pedidos (`useRequestActions`, `useBlockUser`): Snackbar com `toUserMessage` ("Sem conexão com a internet.", ícone `cloud-offline-outline`) e a tela não muda; no bloqueio com tempo esgotado, "Você bloqueou {nome}. A mudança será enviada quando a conexão voltar." e volta para Pedidos (a gravação local já tirou o item).
- **O pedido já mudou** (toque ou confirmação chegou depois da mudança): Snackbar "Este pedido não está mais pendente." e a tela segue o estado atual (contato, ou "não está mais pendente"). Bloquear com o `Alert` aberto e o pedido já sumido: bloqueia mesmo assim e volta para Pedidos com "Você bloqueou {nome}." (Q-CON-5 = A).
- **"Enviar mensagem" depois de aceitar:** abre o Chat **no lugar** do perfil (como vindo de Contatos, §12.4): voltar do chat leva a Pedidos.
- **Remover/bloquear depois de aceitar:** exatamente §12.6 (continua na tela, Snackbar do §12.6).

#### 12.11.5 Mudanças ao vivo e casos-limite

<img src="images/request-profile-light-not-pending.png" width="240"> <img src="images/request-profile-dark-not-pending.png" width="240"> <img src="images/request-profile-sent-light-not-pending.png" width="240"> <img src="images/request-profile-light-not-pending-snackbar.png" width="240">

| Situação com a tela aberta | Resultado |
|---|---|
| O pedido vira contato (aceitei em outro aparelho; a pessoa aceitou o meu enviado) | Passa a Contato (§12.2), sem Snackbar e sem animação. |
| O pedido some sem virar contato (cancelou, recusou, me bloqueou, ou agi em outro aparelho) | "Este pedido não está mais pendente.", sem ações, nome copiado e iniciais. O texto não diz o motivo (Q-REQ-3 = A). Um `Alert` aberto continua; ao confirmar, segue §12.11.4 ("O pedido já mudou"). |
| Aberta quando o pedido já tinha sumido (corrida entre o toque e a mudança) | Abre direto em "não está mais pendente" (sem anúncio). |
| O perfil público não carrega ou não existe | Nome copiado e iniciais (sem erro). |
| Erro ao ler contatos, recebidos ou enviados | `ErrorState` padrão com "Tentar de novo" (como §12.5); sem ações enquanto não se sabe o estado. |
| Carregando | `LoadingView` (spinner só depois de 150 ms), como §12.5. |
| Sem internet | `ConnectionBanner` abaixo do header; último estado conhecido; ações tocáveis, falta de conexão tratada no toque (§12.11.4). |

<img src="images/request-profile-light-offline.png" width="240"> <img src="images/request-profile-dark-offline-snackbar.png" width="240"> <img src="images/contact-profile-light-loading.png" width="240"> <img src="images/contact-profile-light-error.png" width="240">

(Carregando e erro são idênticos aos do §12.5; as imagens são as mesmas.)

#### 12.11.6 Fonte ampliada e telas maiores

<img src="images/request-profile-light-large-font.png" width="240">

- Até 200%: nome, e-mail e o texto de estado quebram linha; "Aceitar" e "Recusar" passam a um embaixo do outro, cada um com a largura da coluna (`flexWrap`), "Aceitar" primeiro; botões crescem em altura (mínimo 48); "Bloquear {nome}" quebra linha; a tela rola. Avatar e ícones com tamanho fixo.
- Tablet: coluna centralizada com `sizes.formMaxWidth` (§12.7). Só retrato no celular (D6).

#### 12.11.7 Leitor de tela

- Ordem: voltar → bloco "{nome}, {e-mail}" (um elemento) → **recebido:** "Aceitar" (rótulo "Aceitar pedido de {nome}") → "Recusar" ("Recusar pedido de {nome}") → "Bloquear {nome}"; **enviado:** "Cancelar pedido" ("Cancelar pedido para {nome}"); **não pendente:** "Este pedido não está mais pendente." (`accessibilityRole="text"`).
- Botões ocupados: `accessibilityState={{ busy: true }}`; os desabilitados com `disabled: true`.
- A troca ao vivo para "Este pedido não está mais pendente." é anunciada uma vez (`accessibilityLiveRegion="polite"` no Android; `announceForAccessibility` no iOS), como a do §12.8; a primeira exibição não é anunciada. A troca para Contato depois de "Aceitar" é informada pelo Snackbar; a troca para Contato por mudança remota não é anunciada (como §12.5).
- Depois de voltar para Pedidos, o foco vai para o segmento ativo (padrão da navegação) e o Snackbar é anunciado.
- Áreas de toque: botões 48, linhas 56, item da lista ≥ `sizes.listItemMinHeight`. Destrutivos identificados pelo texto. "Reduzir movimento": nada muda.

#### 12.11.8 Contraste (pares do README §4, sem par novo)

| Par | Onde | Claro | Escuro |
|---|---|---|---|
| `onPrimary` / `primary` | "Aceitar" | 6,19 | 7,34 |
| `primary` / `background` | texto de "Recusar" | 5,74 | 8,29 |
| `outline` / `background` (componente) | borda de "Recusar" | 4,15 | 5,63 |
| `error` / `surface` | "Bloquear {nome}", "Cancelar pedido" | 5,80 | 10,03 |
| `onSurface` / `background` | nome | 15,87 | 16,00 |
| `onSurfaceVariant` / `background` | e-mail, "Este pedido não está mais pendente." | 5,92 | 10,69 |
| `onSurface` / `surface` + `pressedOverlay` | nome no item pressionado de Pedidos | 14,63 | 10,58 |
| `onSurfaceVariant` / `surface` + `pressedOverlay` | e-mail e data no item pressionado | 5,45 | 7,07 |
| `primary` / `surface` | anel de foco do item | 6,19 | 7,60 |
| `inverseOnSurface` / `inverseSurface` | Snackbars | 12,46 | 14,67 |
| `onWarningContainer` / `warningContainer` | `ConnectionBanner` | 9,22 | 10,77 |

Todos passam WCAG 2.2 AA. Estado nunca só por cor: "não está mais pendente" tem ícone + texto; destrutivos têm texto; desabilitado também tem `accessibilityState`.

#### 12.11.9 Perguntas (respondidas em 2026-12-18: "25A 26A")

25. **A data "há 2 dias" também abre o perfil?** **Resposta: A.** A FR-PRF-004 cita avatar, nome e e-mail. A) Sim: a parte de cima inteira do item é uma área só, como já é o `Pressable` do `ListItem` (**recomendado**: área grande e previsível, sem buraco no meio do item, e sem mudar o componente). B) Não: só avatar, nome e e-mail; a data fica fora (exige dividir o `ListItem` e cria uma faixa morta no item).
26. **Aberta de Pedidos, aceitei e depois a pessoa deixou de ser contato (eu removi/bloqueei pela tela, ou ela removeu): qual texto?** **Resposta: A.** A BR-PRF-015 diz que o estado 4 aberto de Pedidos é "Este pedido não está mais pendente.", mas a tela já virou Perfil do contato e o §12.6 (Q22 = A) mostra "Vocês não são mais contatos.". A) "Vocês não são mais contatos.", como no STEP-PRF-03 (**recomendado**: é o que aconteceu; o pedido deixou de existir quando foi aceito). B) "Este pedido não está mais pendente.", literal da BR-PRF-015. Pode precisar de ajuste no texto da BR-PRF-015 pelo `business-analyst-senior`.

## 13. Editar perfil (PRF)

> Revisado em 2026-12-17 para o STEP-PRF-01 (FR-PRF-001, BR-PRF-001, BR-PRF-003, BR-PRF-005, §9 e §13 de [profile](../../requirements/profile/README.md)). No STEP-PRF-01 a tela tem **só o nome**; a foto (§13.11) entra no STEP-PRF-02. Sem componente nem token novo: `SettingsRow`, `ProfileHeader` (com um slot de ação, components.md §17), `FormScreen`, `Avatar`, `TextField`, `AccountEmail` (o mesmo bloco do Complete seu cadastro), `InlineMessage`, `Button` (`isLoading`, `disabled`), `Snackbar` e `Alert`. Perguntas respondidas: §13.10.

<img src="images/edit-profile-light-unchanged.png" width="240"> <img src="images/edit-profile-dark-unchanged.png" width="240"> <img src="images/edit-profile-light-changed.png" width="240"> <img src="images/edit-profile-dark-changed.png" width="240">

### 13.1 Entrada pela aba Conta

<img src="images/account-light-edit-profile-row.png" width="240"> <img src="images/account-dark-edit-profile-row.png" width="240">

- **Linha:** no `SettingsGroup` "Conta", **antes** de "Trocar senha" (ordem da §7): `SettingsRow` com ícone `person-outline`, título "Editar perfil", `isNavigation`, sem `value`. Leitor de tela: "Editar perfil, botão".
- **Botão no cabeçalho:** `Button tonal sm` "Editar perfil" (sem ícone, largura do conteúdo, centralizado) logo abaixo do e-mail no `ProfileHeader` da aba Conta. Fica **fora** do bloco acessível nome + e-mail (que é lido como um elemento só), para ser focável. Só aparece com o perfil carregado; enquanto carrega ou com erro, o cabeçalho mostra o spinner ou o `ErrorState` atuais e a linha continua disponível.
- As duas entradas abrem a mesma rota de pilha `EditProfile` (header nativo "Editar perfil", voltar para Conta). Funcionam sem internet (a conexão só é conferida ao salvar, §13.5).

### 13.2 Layout (STEP-PRF-01, só o nome)

- **Objetivo:** mudar o nome que os contatos veem. **Ação principal:** "Salvar".
- `FormScreen` (sem `isCentered`), de cima para baixo:
  1. `Avatar xl` (96) centralizado, **decorativo** (sem botão de câmera, não é tocável, `accessible={false}`). Mostra as iniciais do nome **digitado**, como prévia (cor fixa pelo uid, BR-DSG-002); com o campo vazio, o ícone de pessoa. No STEP-PRF-02 ele vira o `ProfileHeader editable` com o botão "Alterar foto" (§13.11).
  2. `TextField` "Nome", ajuda "Como seus contatos vão te ver." (mesmo texto do cadastro).
  3. `AccountEmail` (e-mail só leitura: rótulo "E-mail", o e-mail e "É o e-mail da sua conta e não pode ser alterado."), igual ao Complete seu cadastro (§20). Substitui o antigo texto "E-mail: {e-mail} (não pode ser alterado)".
  4. `InlineMessage error` (só quando houver erro de gravação, §13.5).
  5. `Button filled` "Salvar", `loadingTitle` "Salvando…".
  6. Enquanto "Salvar" estiver desabilitado: o texto "Altere o nome para salvar." (`bodySmall`, `onSurfaceVariant`, centralizado), logo abaixo do botão (D26). Some quando há alteração. No STEP-PRF-02 vira "Altere o nome ou a foto para salvar.".
- **Valor inicial:** o nome atual do usuário (o mesmo exibido no cabeçalho da aba Conta). Se o perfil ainda não chegou, `LoadingView`; se a leitura falhar, `ErrorState` com "Tentar de novo" (padrão das outras telas). Depois que a pessoa começa a digitar, o campo nunca é sobrescrito por uma atualização vinda do banco.

### 13.3 "Salvar" desabilitado e campo

- **Há alteração** quando o valor **sem os espaços das pontas** é diferente do nome atual. Exemplos: "Ana Souza " → sem alteração (desabilitado); "ana souza" → alteração; campo vazio → alteração (habilita, e o toque mostra o erro de vazio, §13.4).
- Desabilitado: `disabled` + `accessibilityState={{ disabled: true }}` e `accessibilityHint` "Altere o nome para salvar.", para o leitor de tela explicar o motivo (D26). Visual: opacidade `stateOpacity.disabled` (WCAG não exige contraste de controles desabilitados; o texto de ajuda passa AA, §13.8).
- **Campo:** `autoComplete="name"`, `textContentType="name"`, `autoCapitalize="words"`, `returnKeyType="done"`. Confirmar no teclado = tocar em "Salvar" quando ele está habilitado; sem alteração, só fecha o teclado. Sem `autoFocus` (a tela abre mostrando o perfil; o teclado não cobre nada). Sem `maxLength`: o limite é mostrado pelo erro, como no cadastro.

### 13.4 Validação (BR-PRF-001, mesmas mensagens do cadastro)

<img src="images/edit-profile-light-empty.png" width="240"> <img src="images/edit-profile-dark-empty.png" width="240"> <img src="images/edit-profile-light-too-long.png" width="240">

- `useField(NameSchema)`: valida ao sair do campo (depois do primeiro foco) e ao tocar em "Salvar"; o erro some assim que o valor fica válido (D12).

| Condição (depois de tirar os espaços das pontas) | Mensagem no campo |
|---|---|
| vazio ou só espaços | "Informe seu nome." |
| mais de 60 caracteres (`NAME_MAX_LENGTH`) | "O nome pode ter no máximo 60 caracteres." |
| 1 a 60 | sem erro; grava o valor **sem** os espaços das pontas (o campo não é reescrito antes de salvar) |

- Com erro, nada é gravado e a conexão não é conferida; o foco vai para o campo e o erro é anunciado. Nome igual ao de outro usuário é permitido (§9 dos requisitos): sem aviso.

### 13.5 Salvar, erros e sucesso

<img src="images/edit-profile-light-saving.png" width="240"> <img src="images/edit-profile-light-offline.png" width="240"> <img src="images/edit-profile-dark-offline.png" width="240">

- Sequência: validação local → conexão conferida no toque → gravação única de `users/{uid}/name` e `publicProfiles/{uid}` (W2 do modelo de dados). O `InlineMessage` anterior some a cada novo toque.

| Estado | Comportamento |
|---|---|
| Salvando | Botão com spinner + "Salvando…" (`isLoading`; leitor de tela "Salvando…", `busy`). Novo toque é ignorado (guarda síncrona, como em Trocar senha). O campo continua visível e sem aparência de desabilitado; grava o valor do momento do toque. Voltar (header, gesto, botão do Android) fica bloqueado até a resposta (`usePreventRemove`, sem diálogo). |
| Sem internet no toque | `InlineMessage error` "Sem conexão com a internet." (mesmo texto de Trocar senha e Complete seu cadastro). Nada é enviado; o nome digitado fica. |
| Sem resposta em 10 s (§13.10, 1 = B) | O `update()` do Realtime Database não falha offline (fica na fila e pode ser aplicado quando a conexão voltar). Depois de 10 s o botão volta ao normal e aparece o `InlineMessage error` "Não foi possível confirmar a alteração. Se a conexão voltar, o novo nome será salvo." A pessoa continua na tela, com o nome digitado; pode tocar em "Salvar" de novo. Sair depois disso segue a §13.6. |

<img src="images/edit-profile-light-unconfirmed.png" width="240"> <img src="images/edit-profile-dark-unconfirmed.png" width="240">

| Recusado pelas regras ou outro erro | `InlineMessage error` com `toUserMessage` ("Ocorreu um erro inesperado. Tente novamente."). Nome digitado mantido. |
| Sucesso | Volta para Conta (como Trocar senha: rota com o parâmetro `profileUpdated`) e mostra o Snackbar "Perfil atualizado." (ícone `checkmark-circle-outline`, acima da tab bar). O cabeçalho de Conta já mostra o novo nome e as novas iniciais. |

<img src="images/account-light-profile-updated.png" width="240"> <img src="images/account-dark-profile-updated.png" width="240">

### 13.6 Sair sem salvar

<img src="images/edit-profile-light-discard.png" width="240"> <img src="images/edit-profile-dark-discard.png" width="240">

- Com alteração (regra da §13.3) e fora do "Salvando", qualquer saída (voltar no header, gesto do iOS, botão voltar do Android) é interceptada (`usePreventRemove`) e abre o `Alert` (`confirmDestructive`): título "Descartar alterações?", mensagem "O novo nome não será salvo.", botões "Continuar editando" (cancela) e "Descartar" (destrutivo, sai sem gravar).
- Sem alteração, sai direto. Depois de um sucesso, sai sem perguntar. Depois de um erro (§13.5), a alteração continua pendente e o `Alert` aparece.

### 13.7 Fonte ampliada, teclado e leitor de tela

<img src="images/edit-profile-light-large-font.png" width="240">

- Até 200%: rótulo, ajuda, erro, e-mail e o texto sob o botão quebram linha; o campo cresce em altura; o conteúdo rola dentro do `FormScreen`; o avatar mantém 96 (círculo fixo). Nome longo no campo rola na horizontal (1 linha). Tablet: largura máxima `sizes.formMaxWidth`, centralizado (§10).
- Com o teclado aberto, o `FormScreen` sobe o conteúdo e "Salvar" fica visível no iPhone SE.
- Leitor de tela, ordem: título do header → campo "Nome" (rótulo; ajuda ou erro no `accessibilityHint`) → "E-mail da conta: {e-mail}. Não pode ser alterado." → mensagem de erro → "Salvar" (com estado e dica) → texto de ajuda. O avatar é ignorado. O erro de campo usa `accessibilityLiveRegion="polite"` e, no iOS, `announceForAccessibility` ao mover o foco (como §14.7). Sucesso: o Snackbar "Perfil atualizado." é anunciado na aba Conta.

### 13.8 Temas e contraste (pares do README §4)

- Campo e rótulo `onSurface` / `surface` 17,12 (claro) · 14,67 (escuro); e-mail `onSurface` / `background` 15,87 · 16,00.
- Ajuda, texto sob o botão e ajuda do e-mail `onSurfaceVariant` / `background` 5,92 · 10,69.
- Borda do campo `outline` / `surface` 4,47 · 5,16; foco `primary` / `background` 5,74 · 8,29.
- Erro do campo `error` / `background` 5,37 · 10,94; `InlineMessage` `onErrorContainer` / `errorContainer` 7,74 · 10,23.
- "Salvar" `onPrimary` / `primary` 6,19 · 7,34; "Editar perfil" tonal `onPrimaryContainer` / `primaryContainer` 10,34 · 8,17; linha "Editar perfil" `onSurface` / `surface` 17,12 · 14,67. Iniciais do avatar `avatarText` sobre a paleta de avatar ≥ 5,1:1 (D9). Snackbar 12,46 · 14,67.
- Todos passam WCAG 2.2 AA. Erro nunca só por cor: ícone + texto + borda de 2 px. "Salvar" desabilitado: o motivo está em texto, não na cor.

### 13.9 Nome nas outras telas (BR-PRF-003 e BR-PRF-005; sem mudança visual)

Contatos (§5), Conversas (§4), Pedidos (§6) e o cabeçalho do chat (§8) **não mudam de layout**: só a fonte do nome. As regras de exibição:

| Situação | Nome exibido | Avatar |
|---|---|---|
| Perfil público disponível (contato, ou pedido pendente nos dois sentidos) | `publicProfiles/{uid}/name` | iniciais desse nome, cor pelo uid |
| Perfil público ainda carregando | a cópia antiga (`name` do contato, pedido ou resumo), **sem skeleton e sem spinner**; troca quando o perfil chega, sem animação | iniciais da cópia |
| Perfil público não carrega ou não pode ser lido (§9 dos requisitos) | a cópia antiga, em silêncio (sem erro na tela) | iniciais da cópia |
| Conversa somente leitura (não são mais contatos, BR-PRF-005; também com pedido pendente, §13.10, 2 = A) | o nome do resumo da conversa, no cabeçalho e no aviso ("Você bloqueou {nome}.") | iniciais do resumo, sem foto. Exemplo: Ana remove Bruno → "Bruno" com "B" |
| Conta excluída | "Usuário excluído" (sem mudança, D22) | ícone genérico |

- **Ao vivo:** quando um contato muda o nome, a lista e o cabeçalho do chat aberto atualizam sozinhos (meta: até 5 s), sem animação e sem anúncio ao leitor de tela. Em Contatos, o item muda de posição na ordem alfabética; a busca (SRC) usa o nome exibido.
- **Textos com {nome}:** `Alert`s, Snackbars, `ActionSheet`s e rótulos acessíveis usam o nome exibido naquele momento.
- **Usuários bloqueados (§21.6):** continua com o nome copiado no bloqueio (quem eu bloqueei não é mais contato, então não leio o perfil dele). Sem mudança.
- Nenhum nome novo é truncado de outro jeito: os nomes seguem as regras de 1 linha com "…" de cada lista.

### 13.10 Perguntas (respondidas em 2026-12-17: "1B 2A")

1. **Sem resposta em 10 s ao salvar:** **B**, "Não foi possível confirmar a alteração. Se a conexão voltar, o novo nome será salvo." no `InlineMessage`, continuando na tela (§13.5). Sem internet no toque continua "Sem conexão com a internet.".
2. **Conversa somente leitura com pedido pendente:** **A**, sempre o nome do resumo com iniciais (BR-PRF-005), também com "Ver pedido" ou "Pedido enviado" (§13.9).
- As demais suposições desta §13 (avatar decorativo com prévia das iniciais, `AccountEmail`, regra de alteração sem espaços nas pontas, textos "Altere o nome para salvar." e "O novo nome não será salvo.", sem `autoFocus`, cópia do nome enquanto o perfil público carrega) foram aceitas pelo usuário.

### 13.11 Foto (STEP-PRF-02)

> Revisado em 2026-12-18 para o STEP-PRF-02 (FR-PRF-002, BR-PRF-002, BR-PRF-003, BR-PRF-005, §9 e §11 de [profile](../../requirements/profile/README.md)). Sem token novo. Componentes: `Avatar` com `photo` (components.md §5), `ProfileHeader editable` (§17), `ActionSheet`, `InlineMessage` com `icon` e `action` (§4, mudança pequena). Perguntas respondidas: §13.11.8.

<img src="images/edit-profile-photo-light.png" width="240"> <img src="images/edit-profile-photo-dark.png" width="240"> <img src="images/edit-profile-photo-light-new.png" width="240"> <img src="images/edit-profile-photo-dark-new.png" width="240">

#### 13.11.1 Avatar editável e menu

<img src="images/edit-profile-photo-light-sheet.png" width="240"> <img src="images/edit-profile-photo-dark-sheet.png" width="240"> <img src="images/edit-profile-photo-light-sheet-no-photo.png" width="240">

- O `Avatar xl` decorativo da §13.2 vira o `ProfileHeader editable` (só o avatar, sem nome e e-mail, que já estão no formulário): foto ou iniciais + `IconButton filled` de 36 (toque de 48) com `camera-outline`, rótulo "Alterar foto", no canto inferior direito, com anel de 3 px em `background`. Tocar no avatar faz o mesmo (o avatar em si não é focável, para o leitor de tela não ouvir dois botões iguais).
- Abre o `ActionSheet` com o título "Foto do perfil": "Tirar foto" (`camera-outline`), "Escolher da galeria" (`images-outline`), "Remover foto" (`trash-outline`, destrutivo) e "Cancelar". "Remover foto" só aparece quando o avatar da tela mostra uma foto (salva ou recém-escolhida).
- A foto escolhida ou a remoção é uma **alteração pendente**, como o nome: só vai para o perfil ao tocar em "Salvar" (fluxo §5 e FR-PRF-002 dos requisitos: "quando salvo"), em gravações separadas do nome (§13.11.4). Por isso "Remover foto" não pede confirmação (§13.11.8, 4 = A).
- O avatar da tela mostra sempre o estado pendente: a nova foto, ou as iniciais do nome digitado depois de "Remover foto".

#### 13.11.2 Escolher, recortar e preparar

<img src="images/edit-profile-photo-light-processing.png" width="240"> <img src="images/edit-profile-photo-light-removed.png" width="240">

- "Tirar foto" / "Escolher da galeria" abrem o seletor nativo do `expo-image-picker` com recorte quadrado (`allowsEditing`, `aspect: [1, 1]`). Cancelar o seletor ou o recorte não muda nada e não mostra mensagem.
- **Preparando:** o app reduz para 128 × 128 e comprime em JPEG até 15 KB, com novas tentativas de qualidade menor (BR-PRF-002). Durante isso, sobre o avatar: camada `scrim` circular com spinner branco (aparece só depois de 150 ms, D15); o botão de câmera e "Salvar" ficam desabilitados; leitor de tela: "Preparando foto…". Voltar continua possível (descarta o preparo).
- **Pronto:** o avatar mostra a nova foto, "Salvar" habilita e o leitor anuncia "Foto escolhida. Toque em Salvar para aplicar.". Depois de "Remover foto": "Foto removida. Toque em Salvar para aplicar.".
- **Não cabe em 15 KB** (ou o arquivo não pode ser lido/convertido): `InlineMessage error` "Não foi possível usar esta imagem. Escolha outra." **logo abaixo do avatar** (perto da causa); o avatar continua como estava antes da escolha.

<img src="images/edit-profile-photo-light-too-big.png" width="240"> <img src="images/edit-profile-photo-dark-too-big.png" width="240">

#### 13.11.3 Permissões (câmera e fotos, separadas)

<img src="images/edit-profile-photo-light-no-camera.png" width="240"> <img src="images/edit-profile-photo-dark-no-camera.png" width="240"> <img src="images/edit-profile-photo-light-no-gallery.png" width="240">

- Ao tocar na opção: permissão ainda não pedida → janela do sistema (no Expo Go, com o texto do Expo Go, Q-PRF-1 = A). Concedida → abre o seletor. Negada (agora ou antes) → sem nova janela, `InlineMessage warning` abaixo do avatar, ícone `lock-closed-outline`, com o `action` "Abrir ajustes" (`Linking.openSettings()`):
  - câmera: "Permita o acesso à câmera para tirar uma foto.";
  - fotos: "Permita o acesso às fotos para escolher uma imagem.".
- Cada permissão é independente: sem câmera, "Escolher da galeria" continua funcionando. Acesso limitado às fotos (iOS) conta como permitido. Se o seletor de fotos do sistema não exigir permissão (iOS 14+, Android 13+), a mensagem de fotos simplesmente nunca aparece.
- A mensagem some ao tentar de novo, ao escolher uma foto, ou quando o app volta para a frente com a permissão concedida (conferência silenciosa).
- Só uma mensagem de foto por vez (a mais recente). Ela não afeta "Salvar".

#### 13.11.4 Salvar, sair sem salvar e sucesso

<img src="images/edit-profile-photo-light-saving.png" width="240"> <img src="images/edit-profile-photo-light-save-failed.png" width="240"> <img src="images/edit-profile-photo-dark-save-failed.png" width="240"> <img src="images/edit-profile-photo-light-discard.png" width="240">

- **Há alteração** = nome alterado (§13.3) **ou** foto pendente (nova ou removida). Texto sob o botão desabilitado: "Altere o nome ou a foto para salvar." (também no `accessibilityHint`).
- **Duas gravações separadas** (§13.11.8, 1 = B). Ao tocar em "Salvar": validação do nome (se mudou) → conexão conferida no toque (sem internet: "Sem conexão com a internet.", nada é enviado) → as gravações das partes **pendentes** começam juntas, no mesmo toque: primeiro é disparada a do **nome** (W2), em seguida a da **foto** (gravar ou remover `photo`), sem uma esperar a outra. Cada uma tem o próprio limite de 10 s, então a espera máxima continua 10 s. Spinner "Salvando…", câmera desabilitada e voltar bloqueado até as duas terminarem.
- **Resultado de cada parte:** *salva*, *falhou* (erro) ou *não confirmada* (10 s sem resposta; pode ser aplicada depois, como na Q16 = B).
- **Depois de uma resposta parcial**, a pessoa continua na tela com um único `InlineMessage error` acima do botão:
  - a parte **salva** deixa de ser pendente: vira o novo valor salvo (o campo e o avatar ficam como estão, a aba Conta e os contatos já a veem) e não é enviada de novo;
  - a parte que **falhou** ou **não foi confirmada** continua pendente (2 = A: a nova foto continua na tela; o perfil mantém a anterior);
  - "Salvar" fica habilitado enquanto houver parte pendente e reenvia **só** ela; quando tudo estiver salvo, volta para Conta com "Perfil atualizado.";
  - "Descartar alterações?" considera só o que ainda está pendente (mensagens abaixo) e não desfaz a parte salva. Sem nada pendente, sai sem perguntar e sem Snackbar (a mensagem já disse o que foi salvo).
- **Snackbar de sucesso:** sempre "Perfil atualizado." (nome, foto ou os dois), ao voltar para Conta.

**Só uma parte mudou**

| Mudou | Falhou | Não confirmada (10 s) |
|---|---|---|
| Nome | `toUserMessage` (como §13.5) | "Não foi possível confirmar a alteração. Se a conexão voltar, o novo nome será salvo." (texto aprovado, Q16 = B) |
| Nova foto | "Não foi possível salvar a foto. Tente novamente." (FR-PRF-002) | "Não foi possível confirmar a alteração. Se a conexão voltar, a nova foto será salva." |
| Remoção da foto | "Não foi possível remover a foto. Tente novamente." | "Não foi possível confirmar a alteração. Se a conexão voltar, a foto será removida." |

**Nome e nova foto mudaram**

| Nome | Foto | Resultado |
|---|---|---|
| salvo | salva | Volta para Conta, "Perfil atualizado." |
| salvo | falhou | "Nome salvo. Não foi possível salvar a foto. Tente novamente." |
| salvo | não confirmada | "Nome salvo. Não foi possível confirmar a foto. Se a conexão voltar, a nova foto será salva." |
| falhou | salva | "Foto salva. Não foi possível salvar o nome. Tente novamente." |
| não confirmado | salva | "Foto salva. Não foi possível confirmar o nome. Se a conexão voltar, o novo nome será salvo." |
| falhou | falhou | "Não foi possível salvar o nome nem a foto. Tente novamente." |
| não confirmado | não confirmada | "Não foi possível confirmar as alterações. Se a conexão voltar, elas serão salvas." |
| falhou | não confirmada | "Não foi possível salvar o nome. Se a conexão voltar, a nova foto será salva. Tente novamente." |
| não confirmado | falhou | "Não foi possível salvar a foto. Se a conexão voltar, o novo nome será salvo. Tente novamente." |

- **Nome e remoção da foto:** os mesmos textos, trocando "Foto salva." → "Foto removida."; "salvar a foto" → "remover a foto"; "nem a foto" → "nem remover a foto"; "confirmar a foto" → "confirmar a remoção da foto"; "a nova foto será salva" → "a foto será removida".
- Depois de reenviar, a nova mensagem substitui a anterior (o `InlineMessage` some a cada toque, §13.5).

<img src="images/edit-profile-photo-light-name-saved-photo-failed.png" width="240"> <img src="images/edit-profile-photo-dark-name-saved-photo-failed.png" width="240"> <img src="images/edit-profile-photo-light-photo-saved-name-failed.png" width="240"> <img src="images/edit-profile-photo-light-both-failed.png" width="240">

<img src="images/edit-profile-photo-light-timeout.png" width="240"> <img src="images/edit-profile-photo-dark-timeout.png" width="240"> <img src="images/edit-profile-photo-light-timeout-removal.png" width="240"> <img src="images/edit-profile-photo-light-timeout-both.png" width="240"> <img src="images/edit-profile-photo-light-name-saved-photo-timeout.png" width="240">

- **"Descartar alterações?"** (§13.6) pelo que **ainda** está pendente: só nome → "O novo nome não será salvo."; só nova foto → "A nova foto não será salva."; só remoção → "A foto não será removida."; nome e foto → "As alterações não serão salvas.". Uma parte "não confirmada" que for descartada ainda pode ser aplicada se a conexão voltar (mesmo risco aceito na Q16 = B).

<img src="images/account-light-photo.png" width="240"> <img src="images/account-dark-photo.png" width="240">

#### 13.11.5 Foto nas outras telas (BR-PRF-003, BR-PRF-005)

<img src="images/contacts-light-photos.png" width="240"> <img src="images/contacts-dark-photos.png" width="240"> <img src="images/conversations-light-photos.png" width="240"> <img src="images/requests-light-photos.png" width="240"> <img src="images/chat-light-photo-header.png" width="240"> <img src="images/chat-dark-photo-header.png" width="240">

- O `Avatar` recebe `photo` do perfil público em todas as telas que já mostram avatar e podem ler o perfil: Contatos, Conversas (1:1), Pedidos (recebidos e enviados), cabeçalho do chat, cabeçalho da aba Conta (a minha foto), Editar perfil e, no STEP-PRF-03, Perfil do contato. Layout, tamanhos e divisores não mudam.
- **Sem foto** (nunca teve, removida, perfil público ainda carregando, sem acesso, texto fora do formato `data:image/jpeg;base64,` ou imagem que não decodifica): iniciais com a cor fixa (BR-DSG-001/002). Sem spinner, sem skeleton e sem fade: a foto cobre as iniciais quando decodifica (é um texto já baixado com o perfil).
- **Sempre iniciais:** conversa somente leitura (BR-PRF-005, inclusive com pedido pendente), Usuários bloqueados (não leio o perfil), "Usuário excluído" (ícone genérico, D22). Grupos e avisos dentro do app seguem as regras da fase 3 (foto só para contatos, BR-PRF-006).
- **Ao vivo:** troca ou remoção da foto de um contato aparece sozinha, sem animação nem anúncio.
- A foto tem 128 px: nítida até o `xl` (96) em telas 1x/2x; em 3x fica levemente suavizada no `xl` (risco aceito, BR-PRF-002).

#### 13.11.6 Fonte ampliada, leitor de tela e movimento

<img src="images/edit-profile-photo-light-large-font.png" width="240">

- Fonte em 200%: avatar e botão de câmera com tamanho fixo; mensagens, itens do `ActionSheet` e o texto sob o botão quebram linha; a ação "Abrir ajustes" desce para a linha de baixo do texto.
- Leitor de tela: "Alterar foto, botão" (dica "Abre as opções de foto.") → campo Nome → … A foto nunca é lida (decorativa); nas listas, o rótulo do item continua só com o nome. Anúncios: "Preparando foto…", "Foto escolhida…", "Foto removida…"; as mensagens de erro (`alert`) e de permissão (`polite`) são anunciadas sem mover o foco.
- "Reduzir movimento": nada muda (não há animação de foto).

#### 13.11.7 Contraste (pares do README §4)

- Botão de câmera: ícone `onPrimary` / `primary` 6,19 · 7,34; anel `background` separa o botão da foto.
- Permissão: `onWarningContainer` / `warningContainer` 9,22 · 10,77; o "Abrir ajustes" usa a mesma cor do texto em peso 700 (não `primary`, cujo par com `warningContainer` não está na tabela).
- Erros: `onErrorContainer` / `errorContainer` 7,74 · 10,23. Itens do `ActionSheet`: `onSurface` / `surface` 17,12 · 14,67; "Remover foto" `error` / `surface` 5,80 · 10,03.
- Spinner branco sobre `scrim` em cima da foto: indicador auxiliar (o estado também é anunciado e o botão fica desabilitado).
- Todos passam WCAG 2.2 AA. Nenhum estado só por cor: ícone + texto em todas as mensagens.

#### 13.11.8 Perguntas (respondidas em 2026-12-18: "1B 2A 3B 4A")

1. **Nome e foto juntos:** **B**, duas gravações separadas, cada uma com sua mensagem; o nome pode ficar salvo e a foto não. Ordem, textos de cada resultado e comportamento de "Salvar" e "Descartar": §13.11.4.
2. **Depois da falha da foto:** **A**, o perfil mantém a foto anterior e a tela mantém a nova escolha para tentar de novo com um toque.
3. **Tempo esgotado com foto:** **B**, texto pelo que mudou; o texto do nome continua o aprovado (§13.11.4).
4. **"Remover foto":** **A**, sem `Alert`.
- Limite da foto no banco (resposta do modelo de dados, 5 = B): 20.503 caracteres (JPEG de 15 KiB em base64). Não muda nada na tela: o app continua mirando 15 KB (BR-PRF-002).
- As demais suposições da §13.11 foram aceitas pelo usuário.

## 14. Trocar senha (ACS, FR-ACS-003; pronto para o STEP-ACS-03)

> Revisado em 2026-12-17 para o STEP-ACS-03 (FR-ACS-001, FR-ACS-003, BR-ACS-001, BR-ACS-004, §9 e §11 de [account-security](../../requirements/account-security/README.md)). Sem componente nem token novo: `SettingsGroup`/`SettingsRow`, `FormScreen`, `PasswordField` (com uma prop nova de rótulo, components.md §3), `InlineMessage`, `Button` (`isLoading`) e `Snackbar`. Perguntas respondidas: §14.9.

<img src="images/change-password-light.png" width="240"> <img src="images/change-password-dark.png" width="240"> <img src="images/change-password-light-visible.png" width="240">

### 14.1 Entrada pela aba Conta

<img src="images/account-light-change-password-row.png" width="240"> <img src="images/account-dark-change-password-row.png" width="240">

- Novo `SettingsGroup` **"Conta"** entre o `ProfileHeader` e o grupo "Privacidade" (ordem da §7). No STEP-ACS-03 ele tem só a linha "Trocar senha"; "Editar perfil" entra antes dela no STEP-PRF-01.
- `SettingsRow`: ícone `key-outline`, título "Trocar senha", `isNavigation` (chevron), sem `value`. Toque → tela de pilha `ChangePassword` (header nativo "Trocar senha", voltar para Conta).
- A linha funciona sem internet (a conexão só é conferida ao enviar, §14.5). Leitor de tela: "Trocar senha, botão".

### 14.2 Layout

- **Objetivo:** trocar a senha sem sair da conta. **Ação principal:** "Alterar senha".
- `FormScreen` (sem `isCentered`), de cima para baixo:
  1. texto de introdução (`bodySmall`, `onSurfaceVariant`): "Por segurança, confirme sua senha atual antes de criar a nova." (BR-ACS-004);
  2. `PasswordField` "Senha atual", sem ajuda;
  3. `PasswordField` "Nova senha", ajuda "Mínimo de 8 caracteres." (o número vem de `PASSWORD_MIN_LENGTH`, como no cadastro);
  4. `PasswordField` "Confirmar nova senha", sem ajuda;
  5. `InlineMessage error` (só quando houver erro que não é de campo, §14.5);
  6. `Button filled` "Alterar senha", `loadingTitle` "Alterando senha…".
- O botão nunca fica desabilitado por validação (D12). Sem "Descartar alterações?" ao voltar: nada fica salvo pela metade.

### 14.3 Campos, teclado e foco

| Campo | `textContentType` (iOS) | `autoComplete` (Android) | `returnKeyType` | Ao confirmar no teclado |
|---|---|---|---|---|
| Senha atual | `password` | `current-password` | `next` (`submitBehavior="submit"`) | foco em Nova senha |
| Nova senha | `newPassword` | `new-password` | `next` (`submitBehavior="submit"`) | foco em Confirmar |
| Confirmar nova senha | `newPassword` | `new-password` | `go` | envia (= tocar em "Alterar senha") |

- `autoFocus` em "Senha atual": o teclado abre com a tela (a única tarefa é digitar).
- Nos dois campos de senha nova, `passwordRules="minlength: 8; maxlength: 128;"` (iOS), para a senha forte sugerida pelo iOS respeitar a BR-ACS-001. Os três campos têm `autoCapitalize="none"` e `autoCorrect={false}` (já no `PasswordField`). As senhas nunca vão para log (§11).
- Ordem de foco e de leitura: introdução → Senha atual → mostrar/ocultar → Nova senha → mostrar/ocultar → Confirmar → mostrar/ocultar → mensagem de erro → "Alterar senha".
- **Mostrar/ocultar:** cada campo tem o seu (`IconButton` do `PasswordField`, independente dos outros, começa oculto e volta a oculto ao sair da tela). Ícone `eye-outline` (oculto) / `eye-off-outline` (visível). Rótulos distintos por campo (`visibilityLabel`, components.md §3): "Mostrar senha atual" / "Ocultar senha atual", "Mostrar nova senha" / "Ocultar nova senha", "Mostrar confirmação da senha" / "Ocultar confirmação da senha". Tocar não tira o foco do campo nem fecha o teclado.

### 14.4 Validação no campo (antes de chamar o servidor)

<img src="images/change-password-light-errors.png" width="240"> <img src="images/change-password-dark-errors.png" width="240"> <img src="images/change-password-light-same.png" width="240">

- Quando: ao sair do campo (depois do primeiro foco) e ao enviar; o erro some assim que o valor fica válido (D12, components.md §3). Ao enviar, os três campos são validados juntos, todos os erros aparecem e o foco vai para o **primeiro** campo com erro.
- Um erro por campo, nesta ordem de prioridade:

| Campo | Condição | Mensagem |
|---|---|---|
| Senha atual | vazia | "Digite sua senha atual." |
| Senha atual | qualquer valor preenchido | sem erro local: **não** aplica o mínimo de 8 (contas antigas com 6 ou 7 caracteres, S-ACS-2) |
| Nova senha | menos de 8 caracteres (inclui vazia) | "A senha precisa ter pelo menos 8 caracteres." (FR-ACS-001) |
| Nova senha | mais de 128 caracteres | "A senha pode ter no máximo 128 caracteres." (`NewPasswordSchema`) |
| Nova senha | igual ao texto de "Senha atual" (comparação exata) | "A nova senha deve ser diferente da atual." (FR-ACS-003). Só conferido com "Senha atual" preenchida. |
| Confirmar | vazia | "Confirme a nova senha." |
| Confirmar | diferente de "Nova senha" | "As senhas não conferem." (FR-ACS-003) |

- Contagem de caracteres como no cadastro (pontos de código; um emoji = 1). Nenhum espaço é removido.
- Se "Nova senha" mudar depois que "Confirmar" já mostrou erro ou já foi validado, "Confirmar" é revalidado na hora (o erro aparece ou some sem precisar sair do campo). O mesmo para "Nova senha" quando "Senha atual" muda (regra "diferente da atual").
- Com algum erro local, nada é enviado e a conexão não é conferida.

### 14.5 Envio, erros do servidor e sucesso

<img src="images/change-password-light-submitting.png" width="240"> <img src="images/change-password-light-wrong-current.png" width="240"> <img src="images/change-password-dark-wrong-current.png" width="240">

<img src="images/change-password-light-offline.png" width="240"> <img src="images/change-password-dark-offline.png" width="240"> <img src="images/change-password-light-too-many.png" width="240"> <img src="images/change-password-light-unconfirmed.png" width="240">

- Sequência: validação local → conexão conferida no toque → reautenticação com a senha atual (BR-ACS-004) → troca da senha. O `InlineMessage` anterior some a cada novo envio.

| Estado | Comportamento |
|---|---|
| Enviando | Botão com spinner + "Alterando senha…" (`isLoading`; leitor de tela: "Alterando senha…", `busy`). Novo toque é ignorado. Os campos continuam visíveis e sem aparência de desabilitado. Voltar (header, gesto, botão do Android) fica bloqueado até a resposta (`usePreventRemove`, sem diálogo), para o resultado não se perder. |
| Senha atual errada (`auth/invalid-credential` ou `auth/wrong-password` **na reautenticação**) | Erro no campo "Senha atual": "Senha atual incorreta." (mapeamento só desta tela; o login continua com "E-mail ou senha incorretos.", PR #38). "Senha atual" é limpa e recebe o foco (como o CUR-02 do login); "Nova senha" e "Confirmar" ficam como estão. O erro some quando a pessoa digita. |
| Nova senha recusada pelo servidor (`auth/weak-password`) | Erro no campo "Nova senha": "A senha precisa ter pelo menos 8 caracteres." e foco nele. |
| Sem internet (conferido no toque, `auth/network-request-failed` ou tempo esgotado) | `InlineMessage error` "Sem conexão com a internet." (§9). Campos mantidos. |
| Tempo esgotado **depois** da reautenticação (a troca pode ter acontecido ou não; §14.9, 1 = B) | `InlineMessage error` "Não foi possível confirmar a troca. Se a senha atual não funcionar mais, use a nova.". Campos mantidos; o botão continua habilitado. Sem internet antes disso (conexão conferida no toque, erro na reautenticação) continua "Sem conexão com a internet.". |
| Muitas tentativas (`auth/too-many-requests`) | `InlineMessage error` "Muitas tentativas. Tente novamente em alguns minutos." (§9). Campos mantidos; o botão continua habilitado (o limite é do Firebase). |
| Outro erro | `InlineMessage error` com `toUserMessage` ("Ocorreu um erro inesperado. Tente novamente."). |
| Sucesso | Volta para Conta (`goBack`) e mostra o Snackbar "Senha alterada." (ícone `checkmark-circle-outline`, acima da tab bar). A sessão continua (FR-ACS-003); os campos são descartados com a tela. |

<img src="images/account-light-password-changed.png" width="240"> <img src="images/account-dark-password-changed.png" width="240">

- O `InlineMessage` fica entre "Confirmar nova senha" e o botão (mesmo lugar do cadastro), com `accessibilityRole="alert"`: é anunciado sem mover o foco.

### 14.6 Fonte ampliada e telas maiores

<img src="images/change-password-light-large-font.png" width="240">

- Até 200%: introdução, rótulos, ajuda e erros quebram linha; os campos crescem em altura (`minHeight`); o conteúdo rola dentro do `FormScreen` e o botão fica no fim do formulário (não é fixo). O título do header fica em 1 linha (padrão do header nativo).
- Com o teclado aberto, o `FormScreen` sobe o conteúdo; o campo com foco e o erro dele ficam visíveis.
- Tablet: formulário com no máximo `sizes.formMaxWidth` (480), centralizado (§10).

### 14.7 Leitor de tela

- Cada campo: rótulo visível = `accessibilityLabel`; ajuda ou erro no `accessibilityHint` (já no `TextField`); o erro também tem `accessibilityLiveRegion="polite"` (Android). Ao mover o foco para um campo com erro (§14.4, §14.5), o leitor lê rótulo + erro; no iOS, anunciar o erro com `announceForAccessibility` depois de mover o foco.
- Botões de mostrar/ocultar com rótulos distintos (§14.3) e `accessibilityRole="button"`.
- Sucesso: o Snackbar já é anunciado ("Senha alterada."), já na aba Conta.

### 14.8 Temas e contraste (pares do README §4)

- Texto do campo e rótulo `onSurface` / `surface` 17,12 (claro) · 14,67 (escuro); rótulo sobre `background` 15,87 · 16,00.
- Introdução e ajuda `onSurfaceVariant` / `background` 5,92 · 10,69; ícone de olho `onSurfaceVariant` / `surface` 6,38 · 9,81.
- Borda do campo `outline` / `surface` 4,47 · 5,16 (≥ 3:1); foco `primary` / `background` 5,74 · 8,29.
- Erro do campo `error` / `background` 5,37 · 10,94; `InlineMessage` `onErrorContainer` / `errorContainer` 7,74 · 10,23.
- Botão `onPrimary` / `primary` 6,19 · 7,34. Snackbar 12,46 · 14,67. Linha "Trocar senha" `onSurface` / `surface` 17,12 · 14,67.
- Todos passam WCAG 2.2 AA. Erro nunca só por cor: ícone `alert-circle-outline` + texto + borda de 2 px.

### 14.9 Perguntas (respondidas em 2026-12-17: "1B 2A")

1. **Tempo esgotado depois da reautenticação:** **B**, mensagem própria no `InlineMessage`: "Não foi possível confirmar a troca. Se a senha atual não funcionar mais, use a nova." (§14.5). Sem internet antes disso continua "Sem conexão com a internet.".
2. **Outros aparelhos perdem a sessão (o Firebase revoga os tokens):** **A**, não avisar. O Snackbar continua "Senha alterada.".
- As suposições de texto e comportamento deste §14 (por exemplo "Digite sua senha atual.", "Confirme a nova senha.", a introdução, "Alterando senha…", senha atual sem mínimo de 8, sem "Descartar alterações?") foram aceitas pelo usuário.

## 15. Usuários bloqueados (CON, FR-CON-003)

<img src="images/blocked-users-light.png" width="240">

- **Item:** avatar, nome, e-mail e a meta "Bloqueado em 05/11/2026", com `Button text sm` "Desbloquear". Do mais recente para o mais antigo.
- **Desbloquear:** `Alert` "Desbloquear {nome}?", com a mensagem "Esta pessoa não volta para seus contatos. Para conversar, envie um novo pedido." e os botões "Cancelar" e "Desbloquear". Depois, o Snackbar "Você desbloqueou {nome}." (D27).
- **Vazio:** ícone `ban-outline` + "Você não bloqueou ninguém.".
- **Carregando e erro:** como nas outras listas.
- **Especificação completa do STEP-CON-02** (estados, erros, acessibilidade, entrada pela aba Conta): §21.6.

## 16. Exclusão de conta (DEL, fase 4: STEP-DSG-11 em STEP-DEL-01 a 03)

> 2026-12-27. Fecha o passo 11 do design (README §9). Requisitos: FR-DEL-001 a 004, BR-DEL-001 a 014, S-DEL-3 a 11 e §5, §9, §13 de [account-deletion](../../requirements/account-deletion/README.md); BR-GRP-007 (reescrita) de [group-chats](../../requirements/group-chats/README.md); FR-CON-004 (conta excluída). Decisões do usuário: Q-DEL-1 = A, Q-DEL-3 = A, Q-DEL-4 = A, Q-DEL-7 = A; S-DEL-3, S-DEL-4, S-DEL-10, S-DEL-11 confirmadas. Decisões de design: D22, D58 a D63. **Nenhum token novo.** Componentes: components.md §22. Perguntas: §16.5 (P-DEL-D1 a D4 respondidas em 2026-12-27, todas A).
> Cada subseção é um passo: o desenvolvedor constrói o 16.1 no STEP-DEL-01, o 16.2 no STEP-DEL-02 e o 16.3 no STEP-DEL-03. Protótipo: `?s=del01`, `?s=del02&v=…`, `?s=del03`.

### 16.1 STEP-DEL-01: conta excluída vista pelos outros

<img src="images/del01-chat-light.png" width="200"> <img src="images/del01-chat-dark.png" width="200"> <img src="images/del01-live-light.png" width="200"> <img src="images/del01-menu-light.png" width="200">

<img src="images/del01-list-light.png" width="200"> <img src="images/del01-list-dark.png" width="200"> <img src="images/del01-group-light.png" width="200"> <img src="images/del01-group-dark.png" width="200">

<img src="images/del01-group-info-light.png" width="200"> <img src="images/del01-profile-light.png" width="200"> <img src="images/del01-profile-dark.png" width="200"> <img src="images/del01-large-light.png" width="200">

**Regra única (S-DEL-4, D58):** se existe `deletedUsers/{uid}`, o nome exibido é **"Usuário excluído"** e o avatar é o `Avatar isDeleted` (ícone `person` branco sobre `avatarDeleted`, D22), sem foto e sem e-mail, em **toda** tela. O marcador vence o perfil público, a cópia do resumo, `chatMembers/{g}/{uid}/name` e "Membro do grupo". Enquanto o marcador de um uid ainda não foi lido, vale o nome atual (sem skeleton); a troca acontece sem animação.

**Conversa 1:1 com conta excluída**

| Parte | Como fica |
|---|---|
| Cabeçalho | `ChatHeaderTitle` com `Avatar sm isDeleted` + "Usuário excluído"; **sem subtítulo** (presença, "digitando"), **sem toque** (não abre perfil) e **sem "…"** (`headerRight` vazio; o título não se desloca: mesmo espaço de 48 à direita). Rótulo: "Usuário excluído", sem dica. |
| Histórico | Todo visível e rolável, igual a hoje: balões dele à esquerda, imagens (visualizador com autor "Usuário excluído", §17.7), "Mensagem apagada", `HistoryEdge`. |
| Minhas mensagens | Só ✓ (BR-PRS-011, §31.4). |
| Lugar do composer | `ReadOnlyNotice` "Esta conta foi excluída." (`person-outline`, **sem ação nem status**). Vem **antes** de todas as variações do §22.1 (S-DEL-3): eu bloqueei → não aparece "Desbloquear"; contato removido → não aparece "Enviar pedido"; pedido pendente → não aparece "Ver pedido" nem "Pedido enviado". |
| Menu da mensagem (toque longo) | Dele: "Copiar" e "Apagar" (abre a confirmação "só para mim", §24.1). Minhas: "Copiar" e "Apagar" (só para mim; sem "Editar" nem "Apagar para todos", BR-MSG-006, P-MSG-D2). Sistema não existe em 1:1. |
| Arquivar e apagar a conversa | Pelo toque longo no item de Conversas (§24.5, §24.6), como em qualquer conversa. No chat não há "…", então "Apagar conversa" fica só lá. |

**Ao vivo, com o chat aberto quando a conta é excluída** (§9 dos requisitos):
- o composer vira o aviso, anunciado uma vez (`announcesChanges`, como D46); o teclado fecha; o cabeçalho perde subtítulo, toque e "…" sem animação;
- se eu estava editando uma mensagem, a edição termina sem gravar (D51); `ImageSendPreview` aberta: o envio é recusado como abaixo;
- mensagem minha em "enviando" ou enviada no instante: balão `failed` com a linha "Não foi possível enviar. Esta conta foi excluída." e **sem "Tentar de novo"** (mesmo padrão do contato removido, §8). O menu do balão com falha fica só com "Apagar".
- `ActionSheet` ou `Alert` aberto sobre o chat ("…", Bloquear, Remover): fecham sozinhos quando o aviso entra; se a ação já tiver sido tocada, vale a falha que ela já tem (S-DEL-9).

**Aba Conversas e busca**
- Item 1:1: `Avatar md isDeleted`, nome "Usuário excluído" (estilo normal, não itálico), prévia, hora e não lidas **como hoje** (a última mensagem continua). Rótulo: "Usuário excluído, {prévia}, {hora}…" (o mesmo formato atual).
- Item de grupo cuja última mensagem é dele: prévia "Usuário excluído: {texto}" (nome inteiro, não o primeiro nome, S-DEL-4). Prévia de sistema: "Você adicionou Usuário excluído".
- Busca (SRC): procura pelo **nome exibido** (regra do STEP-PRF-01). "excluído" encontra a conversa; o nome antigo não encontra (S-DEL-4).
- Aviso dentro do app (PSH): sem caso novo (o excluído não grava nada). Se um aviso de grupo citar o uid (mensagem de sistema antiga lida agora), usa o mesmo `memberDisplayName`.

**Grupos** (BR-GRP-007, Q-DEL-1 = A)
- Chat do grupo: `SenderLabel` "Usuário excluído" e `Avatar xs isDeleted` nas sequências dele; rótulo do balão "Usuário excluído, 10:16: …". Mensagens de sistema com o nome trocado: "Você adicionou **Usuário excluído**", "**Usuário excluído** saiu", "Ana Souza tornou **Usuário excluído** administrador" (mesmo negrito do `SystemMessage`).
- A saída dele **não gera** mensagem de sistema; o subtítulo do cabeçalho passa de "4 membros" para "3 membros" ao vivo.
- Dados do grupo: ele **some** da lista de membros e da contagem, como quem saiu (nada novo, §26.5). Se era o único administrador e eu sou o membro ativo mais antigo, passo a ver as opções de administrador (§29.1) sem aviso e sem mensagem de sistema (S-DEL-5).
- Novo grupo / Adicionar membros: ele já não aparece (saiu dos contatos). Ação feita numa tela antiga: falha existente, ex. "Não foi possível adicionar os membros. Tente de novo." (S-DEL-9).

**Listas que perdem a pessoa** (sem tela nova)
- Contatos, Pedidos (Recebidos e Enviados): a linha some ao vivo, sem Snackbar (os dados são apagados pela exclusão). Contagem de Pedidos e badge da aba atualizam sozinhos.
- **Usuários bloqueados** (limpeza tardia, BR-DEL-007): ao abrir a tela, as linhas com marcador **não são mostradas** e o app apaga a entrada. O skeleton fica até a lista e os marcadores chegarem (leitura pequena, com cache da sessão); se a leitura do marcador falhar, a linha aparece como hoje (BR-DEL-007 aceita). Lista que fica vazia: `EmptyState` atual. O número na linha da aba Conta pode contar o excluído até a tela ser aberta (aceito).
- **Perfil do contato já aberto** quando a conta é excluída (P-DEL-D1 = A): a tela troca para `Avatar xl isDeleted`, "Usuário excluído" e a linha `person-outline` + "Esta conta foi excluída." (`bodySmall`, `onSurfaceVariant`), **sem e-mail e sem ações** (sem "Enviar mensagem", "Remover", "Bloquear"). Ação já tocada: falha existente (S-DEL-9).

### 16.2 STEP-DEL-02: excluir a própria conta

<img src="images/del02-account-light.png" width="200"> <img src="images/del02-account-dark.png" width="200"> <img src="images/del02-info-light.png" width="200"> <img src="images/del02-info-dark.png" width="200">

<img src="images/del02-confirm-light.png" width="200"> <img src="images/del02-confirm-dark.png" width="200"> <img src="images/del02-deleting-light.png" width="200"> <img src="images/del02-deleting-dark.png" width="200">

<img src="images/del02-confirm-empty-light.png" width="200"> <img src="images/del02-confirm-wrong-light.png" width="200"> <img src="images/del02-confirm-wrong-dark.png" width="200"> <img src="images/del02-confirm-offline-light.png" width="200">

<img src="images/del02-confirm-failed-light.png" width="200"> <img src="images/del02-confirm-toomany-light.png" width="200"> <img src="images/del02-uncertain-light.png" width="200"> <img src="images/del02-uncertain-dark.png" width="200">

<img src="images/del02-uncertain-checking-light.png" width="200"> <img src="images/del02-incomplete-light.png" width="200"> <img src="images/del02-incomplete-dark.png" width="200"> <img src="images/del02-incomplete-busy-light.png" width="200">

<img src="images/del02-login-light.png" width="200"> <img src="images/del02-login-dark.png" width="200"> <img src="images/del02-info-large-light.png" width="200"> <img src="images/del02-confirm-large-light.png" width="200"> <img src="images/del02-uncertain-large-light.png" width="200">

```
Conta ─► [Excluir conta] ─► Excluir conta (informação) ─► Continuar ─► Confirmar exclusão ─► Excluir minha conta definitivamente
                                   │ Cancelar / voltar                     │ Cancelar: volta para a aba Conta; voltar: informação
                                   ▼                                       ▼ (senha aceita)
                                 Conta                       ┌── resposta ok ──► Login + "Sua conta foi excluída."
                                                             ├── falha no passo 4c ──► Exclusão incompleta ─► Concluir exclusão ─► Login + aviso
                                                             └── 10 s sem resposta ──► Resultado incerto ──(confere ao reconectar ou ao abrir o app)──►
                                                                    marcador + login apagado → Login + aviso · marcador + login ativo → Exclusão incompleta
                                                                    sem marcador → Confirmar exclusão + "Não foi possível excluir sua conta. Tente novamente."
Outro aparelho logado (BR-DEL-012) ──(marcador aparece, até 10 s com conexão)──► Login + "Sua conta foi excluída."
```

**Entrada: aba Conta** (S-DEL-7)
- `SettingsGroup` final, **sem rótulo e separado de "Sessão"**: `SettingsRow` destrutiva "Excluir conta" (`trash-outline`, ícone e texto `error`, sem chevron, como "Sair"). Toque → rota de pilha "Excluir conta". Não pede conexão. Rótulo: "Excluir conta, botão", dica "Abre as informações sobre a exclusão.".
- Não existe em "Complete seu cadastro" nem nas telas de erro de perfil (só "Sair", S-DEL-7).

**Passo 1: Excluir conta (informação)**, rota de pilha, cabeçalho "Excluir conta", conteúdo num `ScrollView` (`FormScreen`):
- círculo de 96 `errorContainer` com `trash-outline` (`iconSize.hero`, `onErrorContainer`), decorativo;
- título "Excluir sua conta" (`headline`, centralizado, `accessibilityRole="header"`);
- três blocos (ícone `iconSize.md` alinhado ao topo + `bodySmall`, gap `spacing.ms`):
  - `trash-outline` **"Será apagado:"** seu perfil, contatos, pedidos, bloqueios, sua lista de conversas e sua participação nos grupos. (P-DEL-D3 = A)
  - `chatbubble-outline` **"Continua visível:"** suas mensagens e imagens, para quem conversou com você. (S-DEL-10)
  - `alert-circle-outline` **"Não dá para desfazer."** em `error` (ícone + negrito, não só a cor);
- no STEP-DEL-02 **sem** "Baixar meus dados" (S-DEL-11; entra no §16.3);
- `Button filled isDestructive` "Continuar" → "Confirmar exclusão";
- `Button text` "Cancelar" → volta para a aba Conta (como o voltar).

**Passo 2: Confirmar exclusão**, rota de pilha, cabeçalho "Confirmar exclusão", `FormScreen`:
- texto "Digite sua senha para excluir sua conta definitivamente." (`body`);
- `PasswordField` "Senha" (`visibilityLabel` padrão, `autoFocus`, `returnKeyType="done"` dispara o botão, `textContentType="password"`);
- `InlineMessage` (erros que não são do campo), acima do botão;
- `Button filled isDestructive` **"Excluir minha conta definitivamente"** (`isLoading`, rótulo de progresso "Excluindo conta…");
- `Button text` "Cancelar" → volta para a aba Conta (sai do fluxo; nada muda); o voltar do cabeçalho volta para o passo 1.

| Estado | Como fica |
|---|---|
| Campo vazio ao tocar | Erro no campo "Digite sua senha." (`PasswordSchema`, D12: o botão não fica desabilitado). |
| Senha errada | Erro no campo "Senha incorreta." (mapeamento só desta tela, como no Trocar senha); campo mantém o valor e ganha foco. |
| Sem internet (conferido no toque) ou tempo esgotado **antes** de a senha ser aceita | `InlineMessage error` "Sem conexão com a internet." |
| Muitas tentativas (S-DEL-8) | `InlineMessage error` "Muitas tentativas. Tente novamente em alguns minutos." |
| A operação de dados falhou (4b recusado) | `InlineMessage error` "Não foi possível excluir sua conta. Tente novamente." Campo limpo. |
| Excluindo (do toque até a resposta) | Botão com spinner `onError` e "Excluindo conta…"; campo e "Cancelar" desabilitados (`stateOpacity.disabled`); voltar e gesto de voltar bloqueados sem diálogo (`usePreventRemove`); toque duplo ignorado. Leitor: "Excluindo conta…" (estado `busy`). |
| Senha aceita e 10 s sem resposta do 4b (BR-DEL-013) | Vai para a tela **Resultado incerto** (abaixo), trocando a pilha inteira. |
| Falha no 4c (login não excluído) | Vai para **Exclusão incompleta** (BR-DEL-005), trocando a pilha. |
| Sucesso | Sai da conta, limpa o aparelho (S-DEL-6) e mostra o **Login com o aviso** (abaixo). |
| Volta do Resultado incerto sem marcador | A pilha é refeita como Conta → Excluir conta → Confirmar exclusão, com "Não foi possível excluir sua conta. Tente novamente." e o campo vazio. |

**Tela nova: Resultado incerto** (BR-DEL-013, Q-DEL-4 = A, D60)
- Tela raiz, **sem cabeçalho, sem abas, sem botões**: o app fica só nela (o voltar do Android fecha o app, como em qualquer tela raiz).
- `StateView` com `tone="warning"` (components.md §22): círculo de 96 `warningContainer` com `cloud-offline-outline` (`onWarningContainer`); título **"Não foi possível confirmar a exclusão da sua conta."** (`title`, centralizado); descrição **"Conecte-se à internet e abra o app de novo."** (`bodySmall`, `onSurfaceVariant`). O texto da BR-DEL-013 fica inteiro, dividido em título + descrição.
- **Verificando:** quando a conexão volta (ou ao abrir o app com a tela pendente), aparece abaixo da descrição a linha de status spinner + "Verificando…" (`labelSmall`, `onSurfaceVariant`, `accessibilityLiveRegion="polite"`). O resultado leva direto ao destino do diagrama. Se a conferência não conseguir ler (erro do servidor), a linha some e a tela continua, tentando de novo na próxima volta da conexão ou abertura do app (P-DEL-D4 = A).
- Fundo `background`; conteúdo centralizado com `spacing.lg` lateral; a 200% o texto quebra e a tela rola.
- Leitor de tela: ao entrar, o foco vai para o título e ele é anunciado (`accessibilityRole="alert"` no título); "Verificando…" anunciado uma vez.
- O estado "incerto" sobrevive ao fechamento do app (nota para desenvolvedores, README §9).

**Exclusão incompleta** (BR-DEL-005; fecha o desenho anterior, D61)
- Tela raiz, sem cabeçalho e sem abas, mostrada sempre que o usuário logado tem marcador (no login, ao abrir o app ou depois da falha do 4c). **Único botão: "Concluir exclusão"**; não há "Sair" nem outra navegação.
- Layout `FormScreen`: círculo de 96 `errorContainer` com `trash-outline`; título "A exclusão da sua conta não foi concluída." (`headline`, centralizado); texto "Digite sua senha para concluir." e, na linha de baixo, "Conta: {e-mail}" (`bodySmall`, `onSurfaceVariant`; e-mail do login, `AccountEmail`); `PasswordField` "Senha"; `InlineMessage`; `Button filled isDestructive` **"Concluir exclusão"** (`isLoading` "Concluindo exclusão…").
- Erros e estados: os mesmos do passo 2 ("Digite sua senha.", "Senha incorreta.", "Sem conexão com a internet.", "Muitas tentativas…"; falha da exclusão do login → "Não foi possível excluir sua conta. Tente novamente."). Sucesso → Login com o aviso.

**Login com "Sua conta foi excluída."** (passo 5 do fluxo e BR-DEL-012)
- Tela de Login normal com `InlineMessage info` "Sua conta foi excluída." acima do campo de e-mail; campos vazios (S-DEL-6 limpou tudo). Anunciado ao aparecer (`polite`).
- O aviso some quando a pessoa toca em "Entrar" (é trocado pelo erro, se houver) ou sai do Login (Criar conta, Esqueceu a senha); não some ao digitar.
- **Outro aparelho** (Q-DEL-3 = A): ao perceber o próprio marcador, fecha qualquer `Alert`, `ActionSheet`, visualizador, teclado e aviso dentro do app, descarta envios pendentes e vai para este mesmo Login com o aviso, sem animação de transição especial. Sem conexão, acontece quando ela voltar.

### 16.3 STEP-DEL-03: Baixar meus dados

<img src="images/del03-info-light.png" width="200"> <img src="images/del03-info-dark.png" width="200"> <img src="images/del03-generating-light.png" width="200"> <img src="images/del03-generating-dark.png" width="200"> <img src="images/del03-error-light.png" width="200"> <img src="images/del03-large-light.png" width="200">

- Só na tela informativa (Q-DEL-7 = A): `Button outline` "Baixar meus dados" (`download-outline`) **entre os blocos e "Continuar"**. Nada mais muda no passo 1 nem nos passos seguintes.
- **Gerando:** o botão mostra spinner + "Gerando arquivo…" (`isLoading`) e "Continuar" fica desabilitado (D62); "Cancelar" e o voltar continuam ativos e **cancelam a geração em silêncio**. Leitor: "Gerando arquivo…" (`busy`). Pode levar até 30 s.
- **Pronto:** abre o menu de compartilhamento do sistema com o arquivo `.json`. Fechar o menu sem escolher nada não mostra mensagem; o botão volta ao normal.
- **Falha** (inclui sem internet no toque): Snackbar "Não foi possível gerar o arquivo. Tente novamente." (ícone `alert-circle-outline`), botão volta ao normal.
- Rótulo: "Baixar meus dados", dica "Gera um arquivo com seus dados para guardar.".

### 16.4 Fonte a 200%, temas e leitor de tela (todas as telas da fase 4)

- **200%:** informação, confirmação, incompleta e incerto ficam em `ScrollView`; textos quebram, botões crescem em altura (rótulo em até 2 linhas), nada é cortado; os botões **não** ficam presos no rodapé. Cabeçalho do chat: nome limitado como hoje (`maxFontScale.header`). `ReadOnlyNotice` quebra linha. Avatares e o círculo de 96 têm tamanho fixo.
- **Temas:** só pares existentes (§16.6); "Usuário excluído" usa o mesmo `avatarDeleted` nos dois temas.
- **Destrutivo identificado** (BR-DSG-004): "Excluir conta" (linha), "Continuar", "Excluir minha conta definitivamente" e "Concluir exclusão" usam `error`; a irreversibilidade é dita em texto ("Não dá para desfazer.", "definitivamente"), não só pela cor.
- **Leitor de tela:** rótulos acima; erros com `role="alert"`; aviso do Login e "Verificando…" com `liveRegion`; mudanças ao vivo do chat anunciadas uma vez; "Usuário excluído" é lido como qualquer nome.

### 16.5 Perguntas (respondidas em 2026-12-27: "todas recomendadas")

1. **P-DEL-D1. Perfil do contato aberto quando a conta é excluída.** **Resposta: A.** A tela passa a "Usuário excluído" + "Esta conta foi excluída.", sem e-mail e sem ações (§16.1). Alternativa não escolhida: fechar a tela.
2. **P-DEL-D2. Subtítulo do cabeçalho.** **Resposta: A.** Sem subtítulo; "Esta conta foi excluída." aparece só no aviso no lugar do composer (a presence §9 deve ser alinhada pelo `business-analyst-senior`). Alternativa não escolhida: subtítulo com o texto.
3. **P-DEL-D3. Grupos na tela informativa.** **Resposta: A.** "Será apagado: seu perfil, contatos, pedidos, bloqueios, sua lista de conversas e sua participação nos grupos." (§16.2; protótipo e imagens atualizados).
4. **P-DEL-D4. Conferência do resultado incerto que falha com internet.** **Resposta: A.** Continua na tela e tenta de novo na próxima volta da conexão ou abertura do app, sem botão (§16.2).

### 16.6 Contraste (WCAG 2.2 AA; só pares do README §4, nenhum novo)

| Par | Claro | Escuro |
|---|---|---|
| Botão destrutivo `onError` / `error` | 5,80 | 7,66 |
| Linha "Excluir conta" e "Não dá para desfazer." `error` / `surface` · `background` | 5,80 · 5,37 | 10,03 · 10,94 |
| Ícone do círculo `onErrorContainer` / `errorContainer` | 7,74 | 10,23 |
| Ícone do incerto `onWarningContainer` / `warningContainer` | 9,22 | 10,77 |
| Títulos e blocos `onSurface` / `background` | 15,87 | 16,00 |
| Descrição, "Verificando…", aviso do chat `onSurfaceVariant` / `background` · `surface` | 5,92 · 6,38 | 10,69 · 9,81 |
| Aviso do Login `onPrimaryContainer` / `primaryContainer` | 10,34 | 8,17 |
| Erros `onErrorContainer` / `errorContainer`; erro no campo `error` / `background` | 7,74 · 5,37 | 10,23 · 10,94 |
| "Baixar meus dados" `primary` / `background`; borda `outline` / `background` (3:1) | 5,74 · 4,15 | 8,29 · 5,63 |
| Ícone de "Usuário excluído" branco / `avatarDeleted` | 6,38 | 6,38 |
| Snackbar `inverseOnSurface` / `inverseSurface` | 12,46 | 14,67 |

Todos passam AA.

## 17. Imagens no chat (ATT)

Passos: **STEP-ATT-01** receber e ver (§17.1 a §17.9), **STEP-ATT-02** enviar (§17.10), **STEP-ATT-03** salvar no aparelho (§17.11). Componentes: [ImageBubble e ImageViewer](components.md#imagebubble-novo-step-att-01-envio-no-step-att-02) e `ListItem` com `subtitleIcon` (components.md §7). Sem token novo: `media.*`, `sizes.chatImageMax` e os pares de contraste já estão no README §4.

### 17.1 Escopo do STEP-ATT-01

- Mostrar mensagens de imagem recebidas (e as minhas gravadas por outro aparelho ou por script de teste), baixar a imagem completa ao tocar e abrir em tela cheia com zoom.
- Prévia em Conversas, busca pela legenda, cache da sessão (BR-ATT-010), conversa somente leitura e bloqueada, leitor de tela, fonte ampliada, temas e sem conexão.
- **Fica de fora:** o clipe no composer (o composer não muda), a prévia de envio e o "Salvar no aparelho".

### 17.2 Chat: balões de imagem

<img src="images/chat-light-images.png" width="240"> <img src="images/chat-dark-images.png" width="240"> <img src="images/chat-light-image-mine.png" width="240"> <img src="images/chat-dark-image-mine.png" width="240">

- **Objetivo:** ver que chegou uma foto e abri-la. **Ação principal:** tocar no balão.
- `ImageBubble` na mesma lista do texto: mesmo lado, cores, `DateSeparator`, agrupamento D13 (imagem e texto do mesmo autor formam um grupo) e cantos agrupados. Visual completo em components.md.
- Moldura na proporção gravada (BR-ATT-006), lado maior 240, proporção limitada a 0,5–2 (o excesso é cortado só no balão). Ex.: 1024×768 → 240×180; 768×1024 → 180×240.
- **Sem legenda:** hora (e status, nas minhas) numa pílula sobre a foto. **Com legenda:** legenda abaixo da foto, dentro do balão, depois a hora.
- **Minhas** (gravadas fora desta sessão): mesmo fluxo de miniatura e download, fundo `bubbleMine`, status `sent` (✓). Imagem enviada nesta sessão já aparece carregada: só no STEP-ATT-02.
- **Imagem inválida** (miniatura ou dimensões fora da regra, Zod rejeita): balão de texto "Mensagem não suportada nesta versão." como hoje, sem travar a lista. **Miniatura que não decodifica** (passa no Zod, `onError` da `Image`): moldura neutra `outlineVariant` com o selo; tocar baixa normalmente.

<img src="images/chat-light-image-placeholder.png" width="240">

### 17.3 Baixar e abrir (FR-ATT-002, BR-ATT-010)

<img src="images/chat-light-image-downloading.png" width="240"> <img src="images/chat-dark-image-downloading.png" width="240"> <img src="images/chat-light-image-error.png" width="240"> <img src="images/chat-dark-image-error.png" width="240">

| Situação | Comportamento |
|---|---|
| Toque em `thumbnail` | Sem conexão (`useConnection` falso): vai direto a `error`, sem pedido. Com conexão: `loading` na hora e lê `attachments/{chatId}/{messageId}` uma vez (`get`, sem assinatura). |
| Download concluído | O balão passa a `loaded` (mesmo tamanho) e o `ImageViewer` abre sozinho, **só se** esta foi a última imagem tocada **e** o chat ainda está em foco. Senão, só o balão atualiza. |
| Mais de um toque | Cada balão baixa o seu, em paralelo; tocar de novo num balão em `loading` não faz nada. Só a última tocada abre o visualizador. |
| Falha, anexo ausente, valor inválido (fora do formato da BR-ATT-002) ou sem resposta em **15 s** (pergunta 28 = A, 2026-12-18) | `error`: selo `refresh` + linha "Não foi possível carregar a imagem. Tocar para tentar de novo." e anúncio ao leitor de tela. Sem Snackbar. |
| Toque em `error` | Tenta de novo (mesma regra do primeiro toque). Não há nova tentativa automática quando a conexão volta. |
| Toque em `loaded` | Abre o `ImageViewer` na hora, sem download (BR-ATT-010). |
| Cache | Mapa só na memória `messageId → data URL` por conta, compartilhado entre chats; limpo ao sair da conta e perdido ao fechar o app. Ao reabrir o chat na mesma sessão, os balões já baixados aparecem `loaded`. |
| Saiu do chat durante o download | O download termina e entra no cache; o visualizador não abre. |

### 17.4 Visualizador em tela cheia (sem "Salvar" no STEP-ATT-01)

<img src="images/image-viewer.png" width="240"> <img src="images/image-viewer-controls-hidden.png" width="240"> <img src="images/image-viewer-zoom.png" width="240"> <img src="images/image-viewer-no-caption.png" width="240"> <img src="images/image-viewer-mine.png" width="240"> <img src="images/image-viewer-error.png" width="240">

- **Objetivo:** ver a foto inteira e ampliar. **Ação principal:** pinça / toque duplo; **sair:** "Fechar".
- Fundo preto, imagem em `contain`, "Fechar" no canto superior esquerdo; o canto direito fica **vazio** até o STEP-ATT-03, que coloca ali "Salvar no aparelho" (§17.11). Nada mais muda nesse passo.
- Barra de baixo: legenda (até 4 linhas) e "{autor} · {dia}, {hora}" (ex.: "Ana Souza · Hoje, 13:41"; "Você · Hoje, 10:03").
- Um toque esconde ou mostra as barras e a barra de status; com leitor de tela, ficam sempre visíveis.
- Zoom de 1× a 4× (pinça), toque duplo 1× ↔ 2,5×, arrastar com zoom. Fecha por "Fechar", Voltar do Android, escape do VoiceOver ou deslizar para baixo em 1×.
- O visualizador é igual nos dois temas (mídia). Detalhes: components.md.

### 17.5 Conversas: prévia (FR-ATT-003, pergunta 27)

<img src="images/conversations-light-images.png" width="240"> <img src="images/conversations-dark-images.png" width="240">

| Última mensagem | Subtítulo (`ListItem.subtitle`) | `subtitleIcon` |
|---|---|---|
| Imagem sem legenda, do contato | "Foto" | `image-outline` |
| Imagem com legenda, do contato | "{legenda}" | `image-outline` |
| Imagem sem legenda, minha | "Você: Foto" | `image-outline` |
| Imagem com legenda, minha | "Você: {legenda}" | `image-outline` |
| Texto | sem mudança | — |

- Pergunta 27 = A (2026-12-18): o ícone aparece também com a legenda.
- Dado: `lastMessageType === 'image'`; `lastMessage` = legenda ou `''` (`''` → "Foto"). O ícone vai antes do texto inteiro (inclusive antes de "Você: "), 16, mesma cor do subtítulo, e não corta.
- Não lidas: mesma variante `isUnread` (ícone também em `onSurface`).
- Leitor de tela: a prévia falada é "Foto" ou "Foto, {legenda}", com "Você: " antes quando é minha. Ex.: "Fernanda Alves, 1 mensagem não lida, Foto, às 14:12"; "Ana Souza, Foto, Vista do escritório novo, às 13:47"; "Bruno Lima, Você: Foto, às 13:22".
- Uma única função pura dá o texto exibido, o texto falado e o ícone (substitui o `messageBodyText` para o resumo), com testes.

### 17.6 Busca (BR-ATT-011)

<img src="images/conversations-light-image-search.png" width="240">

- **Lista de Conversas:** os campos pesquisados passam a ser o nome e o texto **exibido** na prévia, sem "Você: ": "Foto" para imagem sem legenda, ou a legenda. Ex.: "praia" encontra "Praia de domingo com a família"; "foto" encontra as conversas cuja última mensagem é imagem sem legenda.
- **Mensagens carregadas (STEP-SRC-03):** a legenda de uma imagem entra como um texto (`isSearchable` passa a aceitar `type: 'image'` com legenda); imagem sem legenda não entra.
- O resultado é o item normal de Conversas (com a prévia atual da conversa); sem destaque do termo e sem visual novo. "Nenhuma conversa encontrada" continua igual.

### 17.7 Conversa somente leitura, bloqueada e conta excluída (FR-ATT-006)

<img src="images/chat-light-image-readonly.png" width="240"> <img src="images/chat-dark-image-blocked.png" width="240">

- O `ReadOnlyNotice` continua no lugar do composer (sem clipe também no STEP-ATT-02). As imagens antigas continuam visíveis, baixáveis e abrem no visualizador, iguais à conversa normal.
- Conta excluída: autor "Usuário excluído" no rótulo e no visualizador.
- Se a conversa muda para somente leitura com o visualizador aberto, ele continua aberto; o chat atrás atualiza.

### 17.8 Sem conexão

<img src="images/chat-light-image-offline.png" width="240">

- `ConnectionBanner` como hoje. Miniaturas já carregadas com as mensagens continuam visíveis; imagens do cache abrem normalmente.
- Tocar numa imagem não baixada vai direto a `error` (sem esperar os 15 s). Ao voltar a conexão, nada é refeito sozinho: o usuário toca de novo.

### 17.9 Acessibilidade e fonte ampliada

<img src="images/chat-light-image-a11y.png" width="240"> <img src="images/image-viewer-a11y.png" width="240"> <img src="images/conversations-light-image-a11y.png" width="240"> <img src="images/chat-light-image-large-font.png" width="240"> <img src="images/image-viewer-large-font.png" width="240">

- **Balão:** um elemento, botão. "Foto enviada por {autor}, {hora}[: {legenda}][. {status}]" (§11 dos requisitos: legenda ou "Foto enviada por {nome}"). Dica "Abre a imagem." / "Tenta carregar de novo."; em `loading`, ". Carregando." e `busy`. Erro anunciado uma vez.
- **Visualizador:** modal para o leitor de tela, foco inicial em "Fechar", imagem com o mesmo rótulo, controles sempre visíveis, escape fecha.
- **Conversas:** prévia falada "Foto" / "Foto, {legenda}" (§17.5).
- **Fonte até 200%:** moldura, selo e ícones com tamanho fixo; pílula da hora até 1,5×; legenda, linha de erro e textos do visualizador quebram linha.
- **Cor nunca sozinha:** erro = ícone `refresh` no selo + ícone de alerta + texto; foto na prévia = ícone + "Foto".
- **Contraste** (README §4, sem par novo de token): legenda e hora = pares dos balões (≥ 4,89:1); linha de erro `error` sobre `background` 5,37:1 (claro) e 10,94:1 (escuro); ícone da prévia `onSurfaceVariant` / `surface` 6,38:1 e 9,81:1; branco sobre `media.controlScrim` ≥ 4,74:1 no pior caso (foto branca); branco sobre `media.background` 21:1. Na moldura neutra (`outlineVariant`), o ícone branco sobre o selo tem 5,32:1 (claro) e 18,21:1 (escuro).

### 17.10 Enviar (STEP-ATT-02, revisar no passo)

<img src="images/image-send-preview.png" width="240">

1. O clipe (`image-outline`) no composer abre um `ActionSheet` com "Câmera" e "Galeria".
2. Abre o `ImageSendPreview` com o campo de legenda (o texto do campo vira a legenda inicial, BR-ATT-012).
3. Enviar fecha a prévia e mostra o `ImageBubble` já `loaded` com a imagem local e o status `sending`.
- Erros: "Não foi possível enviar esta imagem. Escolha outra." (`Alert`, na prévia); falha de envio como o texto (`ActionSheet` com "Tentar de novo" e "Apagar").

### 17.11 Salvar no aparelho (STEP-ATT-03, revisar no passo)

- `IconButton` "Salvar no aparelho" (`download-outline`) no canto superior direito do `ImageViewer`, o lugar deixado vazio no STEP-ATT-01. Sucesso → Snackbar "Imagem salva."; permissão negada → explicação + "Abrir ajustes"; outro erro → "Não foi possível salvar a imagem. Tente novamente.".

### 17.12 Perguntas do STEP-ATT-01

Respondidas em 2026-12-18 ("27A 28A"): 27 = A, ícone de foto na prévia também com legenda (§17.5); 28 = A, limite de 15 s para baixar (§17.3). Ver README §10.

## 18. Grupos (GRP, fase 3)

> **2026-12-26:** criar grupo, Dados do grupo e sair revistos para o STEP-GRP-04 no [§26](#26-criar-grupo-dados-do-grupo-e-sair-grp-step-grp-04); administrar (adicionar, remover, renomear, promover) revisto para o STEP-GRP-05 no [§29](#29-administrar-o-grupo-grp-step-grp-05), que prevalece sobre o item "Dados do grupo" abaixo.
>
> **2026-12-25:** chat do grupo, mensagens de sistema, grupos em Conversas, somente leitura de quem saiu e avisos revistos para o STEP-GRP-03 no [§25](#25-chat-do-grupo-e-grupos-em-conversas-grp-step-grp-03), que prevalece sobre este resumo. Novo grupo, Dados do grupo e sair (STEP-GRP-04) e administrar (STEP-GRP-05) serão revistos nos seus passos.

<img src="images/new-group-select-light.png" width="240"> <img src="images/new-group-name-light.png" width="240"> <img src="images/group-chat-light.png" width="240"> <img src="images/group-chat-dark.png" width="240"> <img src="images/group-info-light.png" width="240">

- **Novo grupo, passo 1** (header "Novo grupo", com "Avançar" à direita):
  - `SearchField`, `SelectedChips` e a lista de contatos com `SelectableListItem`;
  - a ajuda abaixo da busca: "Escolha pelo menos 2 contatos." / "{n} de 19 selecionados";
  - "Avançar" fica desabilitado com menos de 2 (D26);
  - ao tentar marcar além do limite: o item não marca e aparece o Snackbar "Um grupo pode ter no máximo 20 membros." (FR-GRP-001).
- **Novo grupo, passo 2** (header "Nome do grupo"):
  - `Avatar xl` com as iniciais do nome digitado (atualiza ao digitar);
  - `TextField` "Nome do grupo" (de 1 a 60 caracteres);
  - a linha "Membros: {n}" com os avatares `xs` empilhados;
  - `Button filled` "Criar grupo";
  - ao criar, abre o chat do grupo com a mensagem de sistema "{você} criou o grupo".
- **Na lista de Conversas:** avatar de iniciais do grupo, o nome do grupo e a prévia "{autor}: {texto}" (ou "Você: …").
- **Chat do grupo:**
  - cabeçalho com o avatar do grupo, o nome e o subtítulo "{n} membros" (`caption`);
  - `SenderLabel` e avatar do autor nas mensagens de outras pessoas (D24);
  - `SystemMessage` para entradas, saídas e criação;
  - o novo membro vê só as mensagens a partir da entrada: o topo mostra "Você entrou no grupo" no lugar de "Início da conversa".
- **Dados do grupo:**
  - `ProfileHeader` (avatar e nome do grupo, "{n} membros");
  - grupo "MEMBROS": `ListItem` com o nome e o rótulo "Administrador" (`caption`, `primary`) como meta. Tocar num membro abre um `ActionSheet` com "Ver perfil" e, para administradores, "Tornar administrador" e "Remover do grupo" (destrutivo, com `Alert` "Remover {nome} do grupo?");
  - "Adicionar membros" (`person-add-outline`, só para administradores): reaproveita o passo 1, sem quem já é membro;
  - no fim, "Sair do grupo" (destrutivo): `Alert` "Sair do grupo {nome}?", com os botões "Cancelar" e "Sair". Depois, o chat fica somente leitura (D19).

## 19. Avisos dentro do app (PSH, STEP-PSH-01)

> Revisado em 2026-12-21 para o STEP-PSH-01 (D35, D36; FR-PSH-004, BR-PSH-006 a BR-PSH-008). **Neste passo:** só conversas 1:1 e pedidos. Linhas marcadas **[GRP-03]** ficam especificadas, mas entram no STEP-GRP-03; a exclusão das arquivadas entra no STEP-MSG-04.

<img src="images/in-app-notice-light.png" width="200"> <img src="images/in-app-notice-dark.png" width="200"> <img src="images/in-app-notice-light-long.png" width="200"> <img src="images/in-app-notice-light-photo.png" width="200">

<img src="images/in-app-notice-dark-caption.png" width="200"> <img src="images/in-app-notice-light-request.png" width="200"> <img src="images/in-app-notice-dark-request.png" width="200"> <img src="images/in-app-notice-light-accepted.png" width="200">

<img src="images/in-app-notice-light-large-font.png" width="200"> <img src="images/in-app-notice-dark-large-font.png" width="200"> <img src="images/in-app-notice-light-keyboard.png" width="200"> <img src="images/in-app-notice-dark-keyboard.png" width="200">

<img src="images/in-app-notice-light-snackbar.png" width="200"> <img src="images/in-app-notice-light-pressed.png" width="200"> <img src="images/in-app-notice-light-swipe.png" width="200"> <img src="images/in-app-notice-light-offline.png" width="200">

<img src="images/in-app-notice-light-a11y.png" width="200"> <img src="images/in-app-notice-light-group.png" width="200">

- **Objetivo:** avisar, com o app aberto, de algo novo fora da tela atual. **Ação principal:** tocar para abrir o destino. Não é uma tela: é a camada `InAppNotice` (components.md), montada uma vez no topo do app.
- **Textos e destinos:**

  | Evento | À esquerda | Título (1 linha) | Texto | Destino do toque | Anúncio e rótulo (leitor de tela) |
  |---|---|---|---|---|---|
  | Mensagem 1:1, texto | `Avatar sm` do contato (foto ou iniciais) | "{nome}" | "{texto}" | Chat com a pessoa | "Nova mensagem de {nome}: {texto}" |
  | Mensagem 1:1, imagem sem legenda | idem | "{nome}" | ícone `image-outline` + "Foto" | Chat | "Nova mensagem de {nome}: Foto" |
  | Mensagem 1:1, imagem com legenda | idem | "{nome}" | ícone `image-outline` + "{legenda}" | Chat | "Nova mensagem de {nome}: Foto, {legenda}" |
  | Pedido recebido | círculo 32 `primaryContainer` com `person-add-outline` (`onPrimaryContainer`) | "Novo pedido" | "{nome} quer adicionar você." | Pedidos → Recebidos | "Novo pedido. {nome} quer adicionar você." |
  | Pedido aceito | círculo 32 `primaryContainer` com `people-outline` | "Pedido aceito" | "{nome} aceitou seu pedido." | Chat com a pessoa | "Pedido aceito. {nome} aceitou seu pedido." |
  | **[GRP-03]** Mensagem de grupo | `Avatar sm` do grupo | "{grupo} · {autor}" | "{texto}" / "Foto" / legenda | Chat do grupo | "Nova mensagem no grupo {grupo}, de {autor}: {texto}" |
  | **[GRP-03]** Me adicionaram / criaram o grupo comigo | `Avatar sm` do grupo | "{grupo}" | "{ator} adicionou você." / "{ator} criou o grupo." | Chat do grupo | "{grupo}: {ator} adicionou você." / "…criou o grupo." |

  - `{nome}`: o mesmo nome exibido nas listas (perfil público, com a cópia do resumo como reserva, D33; nos pedidos, o nome do item de Recebidos/Enviados, ou o e-mail quando não há nome).
  - Texto e legenda: a prévia da lista de conversas (`messagePreview` em `src/lib/format.ts`) com quebras de linha trocadas por espaço e cortada em 100 caracteres + "…" (BR-PSH-001), contando caracteres visíveis (não corta emoji ao meio). O mesmo texto cortado vai para o anúncio. Na tela, o corte visual por linha (abaixo) pode acontecer antes; nunca aparecem dois "…".
  - Foto do contato só para contatos (BR-PRF-006): nos pedidos, sempre o ícone.
- **Layout:** cartão flutuante, sem empurrar o conteúdo. Topo em `insets.top + spacing.sm` (nunca cobre barra de status, entalhe ou Dynamic Island; no Android edge-to-edge, `insets.top` já é a barra de status). Laterais `spacing.sm` + `insets.left/right`, largura máxima `sizes.formMaxWidth`, centralizado. Conteúdo em linha: elemento à esquerda (32, centralizado na vertical), gap `spacing.ms`, coluna com título e texto. Altura mínima 62 (sempre ≥ 48 de toque). Cobre o cabeçalho da tela de baixo enquanto visível (inclusive o "voltar" do chat); quem precisar dele desliza o aviso para cima.
- **Linhas e fonte grande:** título sempre 1 linha. Texto em 1 linha; com `fontScale ≥ 1,3`, até 2 linhas. Corte com "…" no fim (`ellipsizeMode="tail"`). Fonte acompanha o sistema até 200% (`maxFontSizeMultiplier = maxFontScale.default`). Altura máxima resultante ≈ 140 (200%: 36 + 2 × 40 + 24).
- **Temas:** fundo `surfaceRaised` (claro: branco; escuro: `neutral-800`, mais claro que as barras `surface`, porque no escuro a sombra não aparece), borda de 1 `outlineVariant`, `elevation.level2`. Título `onSurface`, texto e ícone `onSurfaceVariant`.
- **Estados:**

  | Estado | Aparência / comportamento |
  |---|---|
  | Oculto | Nada na tela; o resto do app recebe toques normalmente (`pointerEvents="box-none"` na camada). |
  | Entrando | Desce de cima, partindo de fora da tela (`translateY` de −(altura + `insets.top` + `spacing.sm`) a 0), com opacidade 0 → 1, `motion.duration.normal`, curva `standard`. |
  | Visível | Fica `motion.inAppNoticeMs` (4 s); **8 s** com leitor de tela ativo. |
  | Pressionado | Sobreposição `pressedOverlay` no cartão inteiro. O tempo pausa enquanto o dedo está no cartão e volta a contar (o que faltava) ao soltar. |
  | Arrastando | Segue o dedo para cima 1:1; para baixo, no máximo 8 (resistência). Tempo pausado. |
  | Substituído | Novo evento com o aviso na tela: o cartão fica parado, o conteúdo troca com fade `motion.duration.fast`, o tempo reinicia e o novo conteúdo é anunciado. Se estava saindo, volta para 0. Nunca empilha. |
  | Saindo | Por tempo: sobe para fora com opacidade 1 → 0, `motion.duration.fast`. Por toque: some com fade `fast` enquanto o destino abre. |
  | Reduzir movimento | Sem deslizar na entrada e na saída: só opacidade, `fast`. O arraste continua seguindo o dedo; ao soltar, só fade. |
- **Gestos:** tocar (movimento < 8 nos dois eixos) abre o destino e fecha o aviso. Deslizar para cima dispensa ao soltar com deslocamento ≤ −24 ou velocidade para cima ≥ 0,5 px/ms; abaixo disso, volta à posição com `normal`. Arraste horizontal não faz nada. Usa `PanResponder` + `Animated` (sem biblioteca nova; Expo Go).
- **Abrir o destino:** chat pelo mesmo caminho da lista (`useOpenChat`); com outro chat aberto, troca para o novo. Pedidos: aba Pedidos com o seletor em Recebidos (o aviso aparece mesmo com essa aba na tela, BR-PSH-008). O rascunho do chat de onde saiu continua salvo (`useComposerDraft`).
- **Convivência (regra: os três nunca se sobrepõem):**
  - **Teclado:** o aviso fica no topo e não muda de posição com o teclado; não pega o foco nem chama `Keyboard.dismiss` (o texto digitado continua). Só a navegação do toque fecha o teclado.
  - **Snackbar:** sempre embaixo (acima da tab bar ou do teclado); o aviso, sempre em cima. Podem aparecer juntos; cada um tem o seu tempo e a sua fila (um por vez cada). Não se tocam nem no pior caso (iPhone SE, 200%, teclado aberto: aviso termina em ≈ 170, Snackbar começa em ≈ 250).
  - **Faixa "Sem conexão" (`ConnectionBanner`):** fica logo abaixo do cabeçalho, na área que o aviso pode cobrir. Quando ela aparece, o aviso visível sai na hora (saída por tempo) e nenhum aviso novo aparece enquanto ela estiver visível. O evento continua nos contadores.
  - **Modais** (`ActionSheet`, prévia de envio de imagem, visualizador de imagem, `Alert` nativo): ficam acima da camada do aviso. Enquanto um deles estiver aberto, nenhum evento gera aviso, nem depois de fechar; o evento fica só nos contadores (BR-PSH-007). Se um aviso já estiver na tela quando um deles abre, ele continua o seu tempo por baixo, sem ação extra.
- **Quando não aparece:** com o chat daquela conversa em foco (a tela Chat dela está no topo da navegação); eventos anteriores à abertura do app (BR-PSH-004) ou ocorridos em segundo plano (FR-PSH-003); mensagens minhas de outro aparelho ou de bloqueados (BR-PSH-002); edições e mensagens apagadas; sem internet (§9 dos requisitos) e eventos recebidos na volta da conexão (BR-PSH-006); com `ActionSheet`, prévia de imagem, visualizador ou `Alert` aberto (BR-PSH-007). **[MSG-04]** conversas arquivadas.
- **Acessibilidade:**
  - Ao aparecer ou ser substituído: `AccessibilityInfo.announceForAccessibility(anúncio)` (coluna "Anúncio" acima). Sem `accessibilityLiveRegion` no cartão, para não ler duas vezes. O foco do leitor **não** é movido para o aviso.
  - Cartão: `accessible`, `accessibilityRole="button"`, `accessibilityLabel` = o anúncio, `accessibilityHint` = "Abre a conversa." (mensagens e pedido aceito) ou "Abre os pedidos recebidos." (pedido recebido). Avatar e ícones decorativos.
  - Alternativa ao deslizar: `accessibilityActions` = `activate` (abre) e `dismiss` com rótulo "Dispensar aviso"; no iOS, também o gesto de escape (`onAccessibilityEscape`). Sem leitor, o próprio tempo dispensa o aviso.
  - Tempo de 8 s com leitor de tela ativo (`useScreenReaderEnabled`).
- **Contraste:** título `onSurface`/`surfaceRaised` 17,12:1 (claro) e 11,52:1 (escuro); texto e ícone `onSurfaceVariant`/`surfaceRaised` 6,38:1 e 7,70:1; ícone de pedido `onPrimaryContainer`/`primaryContainer` 10,34:1 e 8,17:1. Todos AA.

## 20. Complete seu cadastro (SEC, STEP-SEC-02)

<img src="images/complete-profile-light-mobile.png" width="240"> <img src="images/complete-profile-dark-mobile.png" width="240"> <img src="images/complete-profile-light-error.png" width="240"> <img src="images/complete-profile-light-saving.png" width="240">

<img src="images/complete-profile-light-taken.png" width="240"> <img src="images/complete-profile-dark-taken.png" width="240"> <img src="images/complete-profile-light-offline.png" width="240"> <img src="images/complete-profile-light-loadfail.png" width="240">

- **Quando aparece:** logo após o login, se a leitura de `users/{uid}` deu certo e o perfil não existe ou é inválido (BR-SEC-004: falta `name`/`email`/`createdAt` ou tipos errados; o `NameSchema` vale só na gravação). Se a leitura falhar, mostra o estado "Falha ao ler o perfil" (BR-SEC-004a). É a **única** tela da pilha logada nesse caso: sem abas, sem "voltar". O `RootNavigator` troca a pilha sozinho depois de salvar ou de sair (AGENTS.md §6). Enquanto o perfil é verificado, mostrar o `LoadingView` (não piscar esta tela).
- **Objetivo:** dar um nome à conta para usar o app sem criar outra. **Ação principal:** "Continuar".
- **Rota sugerida:** `CompleteProfile`, `headerShown: false` (como o Login).
- **Layout** (`FormScreen`, não centralizado, sem header; o próprio `FormScreen` aplica `insets.top`), de cima para baixo:
  1. Título "Complete seu cadastro" (`typography.display`, `onSurface`, `accessibilityRole="header"`) e o subtítulo "Falta só o seu nome para começar a conversar." (`bodySmall`, `onSurfaceVariant`). Mesmo bloco `intro` do Criar conta.
  2. **E-mail da conta, só leitura** (não é um campo, para não parecer editável): rótulo "E-mail" (`labelSmall`, `onSurface`), o e-mail (`body`, `onSurface`) e a ajuda "É o e-mail da sua conta e não pode ser alterado." (`bodySmall`, `onSurfaceVariant`). Gap `spacing.xs`. O e-mail vem do Auth (`currentUser.email`), nunca do formulário.
  3. `TextField` "Nome": ajuda "Como seus contatos vão te ver.", `autoComplete="name"`, `textContentType="name"`, `autoCapitalize="words"`, `returnKeyType="go"` (envia), `autoFocus`, validação com `useField(NameSchema)` (mesmas mensagens do cadastro).
  4. `InlineMessage tone="error"` (só quando há erro de gravação), acima do botão, como no Criar conta.
  5. `Button filled` "Continuar", `loadingTitle="Salvando…"`.
  6. Espaço flexível e o rodapé do Login: "Quer usar outra conta?" (`bodySmall`, `onSurfaceVariant`) + `Button text sm` "Sair".
- **Componentes:** todos existentes (`FormScreen`, `TextField`, `InlineMessage`, `Button`, `LoadingView`, `ErrorState`). Nenhum componente novo; nenhum token novo.
- **Estados:**

  | Estado | Comportamento |
  |---|---|
  | Padrão | Nome vazio e com foco; teclado aberto. A imagem mostra o nome já digitado. |
  | Nome inválido | Erro no campo, igual ao cadastro: "Informe seu nome." (vazio ou só espaços) / "O nome pode ter no máximo 60 caracteres." (número de `NAME_MAX_LENGTH`). Nada é gravado. Valida ao sair do campo e ao enviar. |
  | Salvando | Spinner + "Salvando…" no botão (`isLoading`). "Sair" **continua habilitado**, para o usuário nunca ficar preso se a gravação travar. O campo continua visível. A gravação desiste após 10 s e mostra "Sem conexão com a internet.". (A imagem `complete-profile-light-saving.png` ainda mostra "Sair" esmaecido: vale este texto.) |
  | E-mail já vinculado a outra conta | (índice `userEmails` aponta para outro uid, §9) `InlineMessage error`: "Não foi possível concluir o cadastro. Fale com o suporte." Nada é gravado; o usuário continua na tela e pode tocar em "Sair". Não dizer que o e-mail pertence a outra pessoa. |
  | Sem internet | `InlineMessage error`: "Sem conexão com a internet." (FR-SEC-004), também quando a gravação passa de 10 s sem resposta. Continua na tela, com o nome preservado; tocar de novo em "Continuar" tenta outra vez. |
  | Outro erro | `InlineMessage error` com `toUserMessage(error)`. |
  | Sucesso | Sem mensagem: a pilha troca sozinha para a Home (com o aviso "Confirme seu e-mail", se for o caso). |
  | Falha ao ler o perfil (BR-SEC-004a) | Tela cheia com `ErrorState`: "Não foi possível carregar seu perfil" / "Verifique sua conexão e tente de novo.", `Button tonal` "Tentar de novo" e, abaixo, `Button text` "Sair". Não mostrar "Complete seu cadastro" quando a leitura falhou: o perfil pode existir. |

- **"Sair":** chama `signOut()` direto, **sem confirmação**, inclusive durante a gravação. Fica `disabled` (com spinner) só enquanto a própria saída está em andamento (nada se perde além do nome digitado; a conta continua existindo). Se falhar, `InlineMessage error` com `toUserMessage`. A pilha volta ao Login sozinha.
- **Sem internet, nota para o dev:** o `update()` do Realtime Database não falha offline (fica na fila e a promise não resolve). Por isso a gravação desiste após 10 s e mostra "Sem conexão com a internet."; o botão nunca fica girando para sempre, e "Sair" continua disponível nesse tempo.
- **Teclado:** o `FormScreen` rola; "Continuar" fica visível acima do teclado no iPhone SE. O rodapé "Sair" pode ficar abaixo do teclado (rola até ele).
- **Acessibilidade:**
  - título com `accessibilityRole="header"`; o bloco do e-mail é `accessible` com o rótulo "E-mail da conta: {e-mail}. Não pode ser alterado.";
  - campo Nome com rótulo visível e `accessibilityLabel` "Nome"; o erro do campo é anunciado (`TextField` já faz);
  - `InlineMessage error` com `accessibilityRole="alert"` (já faz);
  - "Continuar" e "Sair" com `accessibilityRole="button"`; durante o carregamento o leitor lê "Salvando…"; "Sair" só é lido como indisponível enquanto a saída está em andamento;
  - fonte em 200%: título, ajuda e rodapé quebram linha; o rodapé usa `flexWrap` (como no Login).
- **Contraste:** só pares já aprovados (seção 4 do README): `onSurface`/`background` 15,87 · 16,00; `onSurfaceVariant`/`background` 5,92 · 10,69; `onErrorContainer`/`errorContainer` 7,74 · 10,23; `onPrimary`/`primary` 6,19 · 7,34; `primary`/`background` (Sair) 5,74 · 8,29; `error`/`background` (erro no campo) 5,37 · 10,94. Todos passam AA.

## 21. Bloquear e desbloquear (CON, STEP-CON-02)

> Desenho pronto para o STEP-CON-02 (2026-12-17). Requisitos: FR-CON-002, FR-CON-003, BR-CON-002 a 005, BR-CON-007, §9 de [contact-management](../../requirements/contact-management/README.md) e FR-REQ-001 (mensagem neutra). Reusa só componentes e tokens que já existem: `ActionSheet`, `Alert` nativo (`confirmDestructive`), `ReadOnlyNotice`, `Snackbar`, `ListItem`, `SettingsGroup`/`SettingsRow`, `SubscriptionList` (`SkeletonList`, `ErrorState`, `EmptyState`), `ConnectionBanner`, `Button` com `isLoading`. Nenhum componente nem token novo. Decisões do usuário (2026-12-17): Q-CON-3 = A, Q-CON-4 = A, Q-CON-5 = A e "Você bloqueou {nome}." no chat só no STEP-CON-03 (§21.10).

### 21.1 Onde bloquear

<img src="images/contacts-light-actions.png" width="240"> <img src="images/contacts-dark-actions.png" width="240"> <img src="images/chat-light-menu-block.png" width="240"> <img src="images/chat-light-readonly-menu-block.png" width="240"> <img src="images/chat-dark-readonly-menu-block.png" width="240"> <img src="images/requests-light-block-sheet.png" width="240">

| Lugar | Gatilho | Itens do `ActionSheet` neste passo |
|---|---|---|
| Contatos (§5) | Toque longo no item; ou `accessibilityActions` | Título "{nome}". "Remover contato" (`person-remove-outline`, destrutivo) e "Bloquear" (`ban-outline`, destrutivo). A partir do STEP-PRF-03, "Ver perfil" vem antes (§12.1). |
| Chat 1:1 (§8), contato | `IconButton` "Mais opções" do cabeçalho | Os mesmos dois itens. |
| Chat 1:1 somente leitura (ex-contato; Q-CON-4 = A) | `IconButton` "Mais opções" do cabeçalho, que passa a aparecer também em somente leitura | Título "{nome}". Só "Bloquear" (`ban-outline`, destrutivo). |
| Pedidos → Recebidos (§6) | `IconButton` "Mais opções" (`ellipsis-horizontal`) depois de "Recusar", rótulo "Mais opções para {nome}" | Título "{nome}". "Bloquear {nome}" (`ban-outline`, destrutivo). |

- "Ver perfil" e o Perfil do contato (§12) chegam no STEP-PRF-03 e reusam este mesmo fluxo.
- "Bloquear" some quando eu já bloqueei a pessoa (`blocks/{eu}/{outro}` existe). Se o menu ficar sem itens, o "…" não aparece. **A partir do STEP-PRF-03** o menu 1:1 tem sempre "Ver perfil" (primeiro item), então o "…" só some na conversa de conta excluída (§12.1). Também não aparece na conversa de conta excluída ("Usuário excluído", fase 4).
- Não existe "Bloquear" em Enviados nem por e-mail (§4 dos requisitos).

### 21.2 Confirmação

<img src="images/block-confirm-light.png" width="240"> <img src="images/block-confirm-dark.png" width="240"> <img src="images/block-confirm-light-request.png" width="240">

- `Alert` nativo, igual nos três lugares:
  - título: "Bloquear {nome}?";
  - mensagem: "Esta pessoa não poderá te enviar pedidos nem mensagens. Ela não será avisada.";
  - botões: "Cancelar" (`style: 'cancel'`) e "Bloquear" (`style: 'destructive'`).
- `{nome}` é o nome mostrado no item que originou a ação.
- Antes de gravar, o app confere a conexão **no momento do toque em "Bloquear"** (mesmo padrão do `useRemoveContact`).

### 21.3 Depois de confirmar

<img src="images/requests-light-blocking.png" width="240"> <img src="images/requests-light-blocked-snackbar.png" width="240"> <img src="images/chat-light-after-block.png" width="240"> <img src="images/chat-dark-after-block.png" width="240">

| Origem | Durante a gravação | Sucesso |
|---|---|---|
| Contatos | Nada visível (gravação única e rápida, igual ao "Remover"). | O item sai da lista. Snackbar "Você bloqueou {nome}.". A conversa continua na aba Conversas, somente leitura. |
| Chat | Nada visível. | Snackbar "Você bloqueou {nome}.". O composer (se ainda era contato) vira o `ReadOnlyNotice` "Vocês não são mais contatos." **sem botão** (STEP-CON-01). O "…" some, porque o menu fica sem itens (a partir do STEP-PRF-03 fica, só com "Ver perfil", §12.1). Neste passo o chat não mostra "Você bloqueou {nome}." (isso é do STEP-CON-03, §21.5). |
| Pedido recebido | O item fica ocupado: "Aceitar" e "Recusar" desabilitados e o "…" vira um spinner (`accessibilityState={{ busy: true }}`). Os outros itens continuam livres. | O item sai, "Recebidos (n)" e o badge da aba diminuem. Snackbar "Você bloqueou {nome}.". |

- O Snackbar usa "Você bloqueou {nome}." / "Você desbloqueou {nome}." em vez de "{nome} foi bloqueado." / "foi desbloqueado.": a frase fica certa para qualquer nome, sem gênero (decisão D27).
- A saída do item usa um fade de `motion.duration.fast`; com "Reduzir movimento", o item só some.

### 21.4 Erros e casos-limite do bloqueio

| Caso | Comportamento |
|---|---|
| Sem internet no toque em "Bloquear" | Snackbar "Sem conexão com a internet." (ícone `cloud-offline-outline`). Nada muda (§9). |
| A conexão cai no meio (tempo esgotado) | Snackbar "Você bloqueou {nome}. A mudança será enviada quando a conexão voltar." (mesmo padrão do STEP-CON-01). A tela já mostra o resultado. |
| Erro do servidor ou da regra | Snackbar com o texto de `toUserMessage`. O item ou o composer volta ao estado anterior. |
| Já estava bloqueado (outro aparelho, toque repetido; BR-CON-005) | Tratado como sucesso: o mesmo retorno da tabela acima, sem erro. |
| O pedido sumiu com o `Alert` aberto (o autor cancelou) | Bloqueia mesmo assim e mostra o Snackbar normal "Você bloqueou {nome}." (Q-CON-5 = A). |
| Os dois se bloqueiam (§9) | Cada um vê o outro na própria lista. No chat, "Vocês não são mais contatos." (a partir do STEP-CON-03, "Você bloqueou {nome}.", que tem prioridade). |

### 21.5 Conversa de quem bloqueou: aviso "Você bloqueou {nome}." (**STEP-CON-03**)

> Ordem de prioridade com as outras variações e estados de carregamento: §22.

> **Não entra no STEP-CON-02** (decisão do usuário, 2026-12-17; FR-CON-004 e §13 dos requisitos). No STEP-CON-02, o chat com quem eu bloqueei mostra só "Vocês não são mais contatos.", sem botão, e o desbloqueio é feito só em Conta → Privacidade → Usuários bloqueados (§21.6). O desenho abaixo fica guardado para o STEP-CON-03.

<img src="images/chat-light-blocked.png" width="240"> <img src="images/chat-light-unblock-confirm.png" width="240"> <img src="images/chat-light-unblocking.png" width="240"> <img src="images/chat-light-unblocked.png" width="240"> <img src="images/chat-light-blocked-offline.png" width="240">

- **Aviso:** `ReadOnlyNotice` variante "Eu bloqueei" (components.md §17): ícone `ban-outline`, texto "Você bloqueou {nome}.", `Button text sm` "Desbloquear". Entra no STEP-CON-03.
- **Qual aviso mostrar:** existe `blocks/{eu}/{outro}` → "Você bloqueou {nome}."; senão, se a conversa é somente leitura → "Vocês não são mais contatos." (STEP-CON-01). O aviso escuta o bloqueio em tempo real, então muda sozinho se eu desbloquear em outra tela ou aparelho.
- **Cabeçalho:** nome e avatar continuam; o "…" não aparece (somente leitura; a partir do STEP-PRF-03 aparece só com "Ver perfil", §12.1). O histórico continua rolável (BR-CON-002).
- **Desbloquear pelo chat:** o mesmo `Alert` da §15 ("Desbloquear {nome}?"). Durante a gravação, o botão mostra o spinner (`isLoading`), fica desabilitado e o rótulo acessível vira "Desbloqueando {nome}". No sucesso, o aviso vira "Vocês não são mais contatos." com "Enviar pedido" (STEP-CON-03) e aparece o Snackbar "Você desbloqueou {nome}.".
- **Erros:** os mesmos da §21.4 (sem internet: "Sem conexão com a internet." e o aviso não muda; tempo esgotado: "Você desbloqueou {nome}. A mudança será enviada quando a conexão voltar."; erro: `toUserMessage`).

### 21.6 Usuários bloqueados (Conta → Privacidade)

<img src="images/account-light-blocked-row.png" width="240"> <img src="images/account-dark-blocked-row.png" width="240"> <img src="images/blocked-users-light.png" width="240"> <img src="images/blocked-users-dark.png" width="240">

- **Entrada (aba Conta, §7):** neste passo entra o grupo `SettingsGroup` "Privacidade", entre o cabeçalho do perfil e "Sessão", com a `SettingsRow` "Usuários bloqueados" (`ban-outline`, chevron).
  - `value` = número de bloqueados. Fica vazio enquanto carrega e quando é 0.
  - Rótulo acessível: "Usuários bloqueados, 2" (só "Usuários bloqueados" quando 0).
  - Abre a tela de pilha `BlockedUsers`, com o cabeçalho nativo "Usuários bloqueados" e voltar.
- **Lista:** `SubscriptionList` sobre `blocks/{eu}`, do mais recente para o mais antigo (`createdAt`).
- **Item** (`ListItem`, não é tocável):
  - `Avatar md` com as iniciais e a cor do uid bloqueado (BR-DSG-001/002);
  - título: nome (1 linha com "…"); subtítulo: e-mail (1 linha com "…");
  - meta `caption` `onSurfaceVariant`: "Bloqueado em 05/11/2026" (dd/mm/aaaa);
  - `trailing`: `Button text sm` "Desbloquear" (área de toque 48).
  - Com fonte ≥ 1,3×, o botão desce para o slot `actions`, numa linha própria (como nos pedidos).
- **Leitor de tela:** o item é um grupo com o rótulo "{nome}, {e-mail}, bloqueado em 5 de novembro de 2026"; o botão tem o rótulo "Desbloquear {nome}".

<img src="images/blocked-users-light-loading.png" width="240"> <img src="images/blocked-users-light-empty.png" width="240"> <img src="images/blocked-users-dark-empty.png" width="240"> <img src="images/blocked-users-light-error.png" width="240"> <img src="images/blocked-users-light-offline.png" width="240">

| Estado | Comportamento |
|---|---|
| Carregando | `SkeletonList` com 4 linhas. |
| Vazio | `EmptyState` com o ícone `ban-outline` e "Você não bloqueou ninguém." (sem botão). |
| Erro ao carregar | `ErrorState` "Não foi possível carregar" / "Verifique sua conexão e tente de novo." com "Tentar de novo". |
| Sem internet | `ConnectionBanner` abaixo do cabeçalho; a lista do cache continua visível. Tocar em "Desbloquear" → `Alert` → Snackbar "Sem conexão com a internet." e nada muda. |

<img src="images/blocked-users-light-unblock-confirm.png" width="240"> <img src="images/blocked-users-dark-unblock-confirm.png" width="240"> <img src="images/blocked-users-light-unblocking.png" width="240"> <img src="images/blocked-users-light-unblocked.png" width="240">

- **No STEP-CON-02, este é o único lugar para desbloquear.**
- **Desbloquear:** `Alert` "Desbloquear {nome}?", mensagem "Esta pessoa não volta para seus contatos. Para conversar, envie um novo pedido.", botões "Cancelar" e "Desbloquear" (estilo padrão, **não** destrutivo: desfazer um bloqueio não é perigoso e não apaga nada).
- **Durante:** spinner no botão daquele item (`isLoading`, rótulo "Desbloqueando {nome}"); os outros itens continuam livres.
- **Sucesso:** o item sai (fade `motion.duration.fast`), o número na aba Conta diminui e aparece o Snackbar "Você desbloqueou {nome}.". Se a lista ficar vazia, aparece o `EmptyState`. A pessoa **não** volta para Contatos e nenhum pedido é recriado (BR-CON-004).
- **Erros:** iguais à §21.4 (tempo esgotado: "Você desbloqueou {nome}. A mudança será enviada quando a conexão voltar."). Já desbloqueado em outro aparelho: o item some pela escuta em tempo real; um toque que chegue junto é tratado como sucesso.

### 21.7 Quem foi bloqueado (nunca é avisado, S-CON-1)

<img src="images/add-contact-light-blocked.png" width="240"> <img src="images/add-contact-dark-blocked.png" width="240"> <img src="images/chat-light-readonly.png" width="240">

- Nenhum banner, Snackbar, badge ou texto com a palavra "bloqueio" aparece para ele, em nenhuma tela.
- **Contatos:** quem bloqueou some da lista, como numa remoção.
- **Enviados:** o pedido dele some em silêncio; só "Enviados (n)" diminui (§6, BR-CON-007).
- **Conversa:** "Vocês não são mais contatos." (STEP-CON-01), sem botão neste passo. Com o chat aberto, a mensagem enviada fica `failed` com "Não foi possível enviar. Vocês não são mais contatos." e sem "Tentar de novo" (STEP-CON-01).
- **Adicionar contato (criado neste passo):** ao enviar para quem o bloqueou, erro no campo "Não é possível enviar um pedido para esta pessoa agora." Mesmo visual dos outros erros de regra (§9): borda `error`, ícone `alert-circle` + texto, foco volta ao campo, anunciado pelo leitor de tela. Nada é gravado. O texto é o mesmo em qualquer caminho (inclusive o atalho do STEP-CON-03).

### 21.7a Quem bloqueou tenta enviar pedido (Q-CON-3 = A)

<img src="images/add-contact-light-blocker.png" width="240"> <img src="images/add-contact-dark-blocker.png" width="240">

- Em Adicionar contato, para alguém que **eu** bloqueei: erro no campo "Você bloqueou esta pessoa. Desbloqueie para enviar um pedido." Mesmo visual dos outros erros de regra (§9). Nada é gravado.
- Sem botão nem link dentro do erro: o caminho para desbloquear é Conta → Privacidade → Usuários bloqueados (§21.6).
- Quem foi bloqueado continua vendo só a mensagem neutra (§21.7).

### 21.8 Acessibilidade

- Confirmações pelo `Alert` nativo (foco e leitura do sistema). O botão destrutivo é identificado pelo texto ("Bloquear"), não só pela cor.
- `accessibilityActions` no item de Contatos: "Remover contato" e "Bloquear" (o toque longo nunca é o único caminho); a partir do STEP-PRF-03, "Ver perfil" antes deles.
- Itens destrutivos do `ActionSheet`: ícone + texto em `error`; `accessibilityRole="button"`.
- Estados ocupados: `accessibilityState={{ busy: true }}` e rótulo "Bloqueando {nome}" / "Desbloqueando {nome}".
- O `ReadOnlyNotice` usa `accessibilityLiveRegion="polite"`: a troca do composer por "Vocês não são mais contatos." é anunciada (no STEP-CON-03, também "Você bloqueou {nome}."). Os Snackbars são anunciados (`announceForAccessibility`).
- Áreas de toque ≥ 48 × 48 ("Mais opções", "Desbloquear" `text sm` com `hitSlop`).
- Fonte até 200%: nomes e e-mails em 1 linha com "…" (o nome completo vai no rótulo); "Desbloquear" desce para a linha de ações.

### 21.9 Contraste dos pares usados (WCAG 2.2 AA; valores da tabela de contraste do README §4)

| Par | Onde | Claro | Escuro |
|---|---|---|---|
| `error` / `surface` | "Remover contato", "Bloquear" no `ActionSheet`; "Sair" | 5,80 | 10,03 |
| `onSurface` / `surface` | "Cancelar" do `ActionSheet`, nomes | 17,12 | 14,67 |
| `onSurfaceVariant` / `surface` | texto do `ReadOnlyNotice`, e-mail e "Bloqueado em" | 6,38 | 9,81 |
| `primary` / `surface` | "Desbloquear" (`Button text`) | 6,19 | 7,60 |
| `inverseOnSurface` / `inverseSurface` | Snackbar | 12,46 | 14,67 |
| `onWarningContainer` / `warningContainer` | `ConnectionBanner` | 9,22 | 10,77 |
| `error` / `background` | erro no campo (Adicionar contato) | 5,37 | 10,94 |
| `onSurfaceVariant` / `background` | `EmptyState` | 5,92 | 10,69 |

Todos passam. Nenhum par novo.

### 21.10 Perguntas (respondidas em 2026-12-17)

1. ~~Pedido que some com o `Alert` de bloqueio aberto.~~ **Q-CON-5 = A:** bloqueia mesmo assim, com o Snackbar normal (§21.4).
2. ~~Em que passo entra "Você bloqueou {nome}." + "Desbloquear" no chat.~~ **B:** no STEP-CON-03 (§21.5). No STEP-CON-02, só "Vocês não são mais contatos." sem botão.
3. **Q-CON-4 = A:** "Bloquear" no "…" de qualquer chat 1:1, inclusive somente leitura (§21.1).
4. **Q-CON-3 = A:** quem bloqueou e tenta enviar pedido vê "Você bloqueou esta pessoa. Desbloqueie para enviar um pedido." (§21.7a).

Nenhuma pergunta aberta.

## 22. Conversa somente leitura: variações do aviso (CON, STEP-CON-03)

> Desenho pronto para o STEP-CON-03 (2026-12-17), parte do STEP-DSG-09. Requisitos: FR-CON-004, BR-CON-006, FR-CON-003, BR-CON-008 e FR-REQ-001 de [contact-management](../../requirements/contact-management/README.md). Só conversas 1:1. Reusa `ReadOnlyNotice` (ganha a prop `status`, components.md §17), `Button text sm`, `Snackbar`, `Alert` e a tela Adicionar contato (§9). Nenhum token novo. Perguntas respondidas: §22.7.

### 22.1 Variações e ordem de prioridade

<img src="images/chat-light-ro-send-request.png" width="240"> <img src="images/chat-dark-ro-send-request.png" width="240"> <img src="images/chat-light-ro-request-sent.png" width="240"> <img src="images/chat-dark-ro-request-sent.png" width="240">

<img src="images/chat-light-ro-view-request.png" width="240"> <img src="images/chat-dark-ro-view-request.png" width="240"> <img src="images/chat-light-ro-blocked.png" width="240"> <img src="images/chat-light-ro-loading.png" width="240">

A primeira linha que vale decide o aviso:

| # | Situação (leituras) | Ícone | Texto | Ação |
|---|---|---|---|---|
| 0 | Conta excluída (`deletedUsers/{outro}` existe; STEP-DEL-01, FR-DEL-002, S-DEL-3) | `person-outline` | "Esta conta foi excluída." | — (vence todas as linhas abaixo; §16.1) |
| 1 | **Eu bloqueei** (`blocks/{eu}/{outro}` existe). Vale também quando os dois se bloquearam. | `ban-outline` | "Você bloqueou {nome}." | `Button text sm` "Desbloquear" (§21.5) |
| 2 | **Pedido pendente dele para mim** (`contactRequests/{eu}/{outro}`) | `person-remove-outline` | "Vocês não são mais contatos." | `Button text sm` "Ver pedido": abre a aba Pedidos no segmento Recebidos |
| 3 | **Pedido pendente meu para ele** (`sentRequests/{eu}/{outro}`) | `person-remove-outline` | "Vocês não são mais contatos." | **Status, não botão**: ícone `time-outline` (`iconSize.sm`) + "Pedido enviado" em `labelSmall`, `onSurfaceVariant` |
| 4 | **Contato removido** (nenhum dos casos acima) e o resumo da conversa tem `email` | `person-remove-outline` | "Vocês não são mais contatos." | `Button text sm` "Enviar pedido" (§22.3) |
| 5 | Resumo **sem** `email`; ou uma das leituras ainda não chegou; ou uma delas falhou | `person-remove-outline` | "Vocês não são mais contatos." | — (sem botão) |

- Os casos 2 e 3 não acontecem juntos (pedido cruzado é recusado, FR-REQ-001). Se acontecerem, vale o 2.
- Se a outra pessoa me bloqueou, eu não sei (S-CON-1): cai no caso 4, e o envio mostra a mensagem neutra (§22.3).
- O "…" do cabeçalho segue a §21.1: "Bloquear" em todos os casos, menos o 1 (aí o "…" some; a partir do STEP-PRF-03 fica só "Ver perfil", §12.1).

### 22.2 Carregamento e mudanças ao vivo

- **Carregando:** enquanto contato, bloqueio e pedidos não chegam, o aviso aparece com o texto "Vocês não são mais contatos." e **sem botão** (caso 5). Não há spinner nem skeleton no aviso: o histórico continua utilizável e a ação aparece sozinha quando as leituras chegam. Se no fim valer o caso 1, o texto troca para "Você bloqueou {nome}.". O composer só aparece quando se sabe que os dois são contatos (STEP-CON-01).
- **Leitor de tela:** a primeira resolução do aviso **não** é anunciada (só o conteúdo final é lido ao chegar nele). As mudanças depois disso usam `accessibilityLiveRegion="polite"`.
- **Ao vivo** (as três leituras são escutas):

  | Evento | O aviso passa a |
  |---|---|
  | Envio um pedido (pelo atalho ou pelo "+") | 3, "Pedido enviado" |
  | Ele aceita meu pedido, ou eu aceito o dele | O aviso some e o composer volta (FR-CON-001: mesma conversa, com o histórico) |
  | Eu cancelo meu pedido, ou ele recusa | 4, "Enviar pedido" |
  | Ele me envia um pedido | 2, "Ver pedido" |
  | Eu recuso o pedido dele, ou ele cancela | 4, "Enviar pedido" |
  | Eu desbloqueio (no chat ou em Usuários bloqueados) | 4, "Enviar pedido" (ou 5, sem e-mail), com o Snackbar "Você desbloqueou {nome}." |
  | Eu bloqueio pelo "…" | 1, "Você bloqueou {nome}." (Snackbar "Você bloqueou {nome}.", §21.3) |

- **Sem internet:** `ConnectionBanner` no topo; o aviso mostra o último estado conhecido (cache). "Enviar pedido" e "Ver pedido" continuam navegando; o erro de rede aparece em Adicionar contato (§9) ou na ação de Pedidos. "Desbloquear" sem conexão: Snackbar "Sem conexão com a internet." e nada muda (§21.5).

### 22.3 "Enviar pedido" → Adicionar contato

<img src="images/add-contact-light-prefilled.png" width="240"> <img src="images/add-contact-dark-prefilled.png" width="240"> <img src="images/add-contact-light-prefilled-neutral.png" width="240"> <img src="images/add-contact-light-blocker.png" width="240"> <img src="images/chat-light-ro-request-sent-snackbar.png" width="240">

- Abre a mesma tela Adicionar contato (§9) com o parâmetro opcional `email` = `conversations/{eu}/{chatId}/email` (BR-CON-006). O "+" das abas continua abrindo a tela com o campo vazio.
- **Nada é enviado ao abrir.** O campo vem preenchido e editável; o teclado não abre; o foco do leitor de tela vai para "Enviar pedido". O envio só acontece no toque em "Enviar pedido".
- **Erros:** os mesmos do §9 e da FR-REQ-001, no campo. Os mais prováveis por este caminho:
  - quem me bloqueou → "Não é possível enviar um pedido para esta pessoa agora." (neutro, S-CON-1);
  - quem eu bloqueei → "Você bloqueou esta pessoa. Desbloqueie para enviar um pedido." (BR-CON-008; normalmente a faixa já mostraria o caso 1, mas o bloqueio pode ter sido feito em outro aparelho);
  - já existe pedido (enviado ou recebido) → textos da FR-REQ-001;
  - e-mail não cadastrado (conta trocou de e-mail) → "Este usuário não está cadastrado na plataforma.";
  - rede → `InlineMessage error` acima do botão.
- **Sucesso** (decidido em 2026-12-17, 1 = A): volta para o chat, que já mostra "Pedido enviado", com o Snackbar "Pedido enviado com sucesso! Aguarde até o usuário aceitar." (BR-REQ-006), sem a ação "Ver enviados".

### 22.4 "Ver pedido"

- Navega para Home → aba Pedidos, segmento **Recebidos** (a aba ganha um parâmetro de segmento inicial). Não rola nem destaca o item: a lista é curta e ordenada do mais recente para o mais antigo.
- Se o pedido sumiu nesse meio-tempo (ele cancelou), a lista simplesmente não o mostra; ao voltar, o chat já mostra "Enviar pedido".

### 22.5 Acessibilidade

- Rótulos dos botões: "Enviar pedido para {nome}", "Ver pedido de {nome}", "Desbloquear {nome}" (texto visível continua curto).
- "Pedido enviado" é texto (`accessibilityRole="text"`), não botão: não recebe foco como controle. O aviso inteiro é lido como "Vocês não são mais contatos. Pedido enviado.".
- Cor nunca sozinha: o status tem ícone + texto; as ações são botões com texto.
- Áreas de toque ≥ 48 (`Button text sm` com `hitSlop`).
- Fonte até 200%: o aviso quebra linha; a ação ou o status desce para baixo do texto (`flexWrap`), alinhada à direita.

### 22.6 Contraste

Só pares já aprovados (README §4): texto e status `onSurfaceVariant` / `surface` 6,38 · 9,81; ações `primary` / `surface` 6,19 · 7,60; Snackbar 12,46 · 14,67; erro no campo `error` / `background` 5,37 · 10,94. Todos passam AA.

### 22.7 Perguntas (respondidas em 2026-12-17: "1A 2A")

1. **Depois de enviar pelo atalho.** **Resposta: A.** Hoje, o sucesso em Adicionar contato limpa o campo e fica na tela, com o Snackbar e a ação "Ver enviados" (§9). Vindo do chat: A) voltar para o chat, que já mostra "Pedido enviado", com o mesmo Snackbar sem "Ver enviados" (**recomendado**: a pessoa volta para onde estava e vê o resultado); B) manter o comportamento atual (fica em Adicionar contato).
2. **"Pedido enviado" pode ser tocado?** **Resposta: A.** A) Só status, sem toque (**recomendado**: é o texto literal da FR-CON-004 e não cria um caminho novo para cancelar); B) botão que abre Pedidos → Enviados, onde dá para cancelar.

## 23. Presença, digitando e confirmação de leitura (PRS)

> 2026-12-21, rodada do STEP-DSG-10 para PRS (FR-PRS-001 a 004, BR-PRS-001 a 008, §9 e §11 de [presence-and-read-receipts](../../requirements/presence-and-read-receipts/README.md)). Decisões D37 a D40. Cada item traz o passo que o usa: **[PRS-01]**, **[PRS-02]**, **[PRS-03]**; o formato de grupo depende também do **[GRP-03]**. Perguntas 32 (B) e 33 (A), respondidas em 2026-12-21 ([README §10](README.md#10-pendências-e-perguntas)).

### 23.1 Subtítulo do cabeçalho do chat 1:1 [PRS-01]

<img src="images/prs-header-light-online.png" width="200"> <img src="images/prs-header-dark-online.png" width="200"> <img src="images/prs-header-light-lastseen.png" width="200"> <img src="images/prs-header-dark-lastseen.png" width="200"> <img src="images/prs-header-light-none.png" width="200"> <img src="images/prs-header-light-offline.png" width="200"> <img src="images/prs-header-light-large-font.png" width="200">

- **Onde:** `ChatHeaderTitle` ganha `subtitle?` (components.md). Coluna à direita do `Avatar sm`: nome (`title`, `onSurface`, 1 linha) e, embaixo, o subtítulo (`caption`, `onSurfaceVariant`, 1 linha com "…"). Sem subtítulo, o nome volta a ficar centralizado na vertical (como hoje).
- **Textos** (FR-PRS-001, BR-PRS-002 com os formatos da BR-UNR-004, pergunta 32 = B; dias de calendário; horário do servidor, fuso do aparelho):

  | Situação | Subtítulo |
  |---|---|
  | Online | "online" |
  | Offline, visto hoje | "visto por último hoje às 14:05" |
  | Ontem | "visto por último ontem às 14:05" |
  | De 2 a 6 dias | "visto por último terça às 14:05" (dia da semana minúsculo, sem "-feira", como nas listas) |
  | 7 dias ou mais | "visto por último em 05/11/2026 às 14:05" |

- **Sem subtítulo** (nada, sem "carregando" e sem espaço reservado): enquanto a presença não chegou; se a leitura falhar; se eu desliguei "Mostrar online e visto por último" (BR-PRS-005, recíproco); se o outro desligou ou nunca teve presença; conversa somente leitura, bloqueio (dos dois lados), não contato, conta excluída (§3, §9); **enquanto o meu `ConnectionBanner` estiver visível** (sem conexão, o "online" do outro não é confiável; D37).
- **Mudança ao vivo:** troca de texto com fade `motion.duration.fast` (sem fade com "Reduzir movimento"). A data ("hoje"/"ontem") é recalculada ao focar a tela e ao voltar para o primeiro plano, como nas listas.
- **Cor:** texto simples, sem ponto verde e sem cor especial para "online" (a palavra já diz; nada depende de cor). Contraste `onSurfaceVariant`/`surface`: 6,38 (claro) e 9,81 (escuro).
- **Fonte grande:** o cabeçalho nativo tem altura fixa (44 pt no iOS). Com subtítulo, nome e subtítulo usam `maxFontSizeMultiplier = maxFontScale.header` (1,15, token novo) para caberem em 2 linhas; sem subtítulo, o nome mantém o comportamento atual. O texto completo continua no rótulo acessível e no leitor de tela (D37).
- **Leitor de tela:** o título é um único elemento: rótulo "{nome}, {subtítulo}" (ex.: "Ana Souza, online"; "Ana Souza, visto por último hoje às 14:05"), dica "Abre o perfil.". Mudanças de presença **não** são anunciadas (seriam ruído).
- **Grupo [GRP-03]:** sem presença; o subtítulo continua "{n} membros" (§18).

### 23.2 Privacidade na aba Conta [PRS-01; 2ª opção no PRS-03]

<img src="images/prs-privacy-light.png" width="200"> <img src="images/prs-privacy-dark.png" width="200"> <img src="images/prs-privacy-light-off.png" width="200"> <img src="images/prs-privacy-light-offline.png" width="200"> <img src="images/prs-privacy-light-error.png" width="200"> <img src="images/prs-privacy-light-large-font.png" width="200"> <img src="images/prs-privacy-light-prs03.png" width="200"> <img src="images/prs-privacy-dark-prs03.png" width="200">

- **Onde:** no grupo **PRIVACIDADE** da aba Conta (§7), sem tela nova. Ordem: "Online e visto por último" **[PRS-01]**, "Confirmações de leitura" **[PRS-03]**, "Usuários bloqueados" (já existe).
- **Linhas:** `SettingsSwitchRow` (components.md, novo): ícone (`eye-outline` para presença, `checkmark-done-outline` para leitura) + título `body` + `Switch` nativo à direita. Ligado por padrão (S-PRS-1, nó ausente = ligado).
- **Rodapé do grupo** (`SettingsGroup footer`, `bodySmall`, `onSurfaceVariant`, padding `spacing.sm` × `spacing.xl`): "Se você desligar, também não verá essas informações dos seus contatos." (BR-PRS-005). No PRS-01, com só a presença, o mesmo texto vale ("essas informações" = online e visto por último).
- **Estados da linha:**

  | Estado | Comportamento |
  |---|---|
  | Carregando a preferência | `Switch` desabilitado na posição "ligado" (padrão) até a leitura chegar; sem spinner. |
  | Ligado / desligado | `Switch` nativo com `trackColor.true = primary`, `thumbColor` do sistema no iOS e `surface` no Android; trilho desligado `outline` (4,47 / 5,16 contra `surface`). |
  | Salvando | **Não otimista** (BR-PRS-010, W28; revisado no STEP-PRS-01, D38): o `Switch` fica **desabilitado na posição anterior** e só muda quando o servidor confirma; sem spinner. Leitor de tela: estado "desabilitado" com o valor anterior. |
  | Sem conexão no toque | Não muda; Snackbar "Sem conexão com a internet." (ícone `cloud-offline-outline`), como as outras ações (pergunta 33 = A). |
  | Recusa do servidor | Continua na posição anterior, volta a ficar habilitado; Snackbar "Não foi possível salvar. Tente de novo.". |
  | 10 s sem resposta | Snackbar "Não foi possível salvar. Tente de novo."; o `Switch` **continua desabilitado** até a gravação terminar e então mostra o valor real (o que o servidor tiver gravado). |
  | Erro ao ler | Linha visível, `Switch` desabilitado e o rodapé troca para "Não foi possível carregar suas preferências." com `Button text sm` "Tentar de novo". |

- **Leitor de tela:** a linha é um `Switch` só (`accessibilityRole="switch"`, `accessibilityState={{ checked, disabled }}`), rótulo "Mostrar online e visto por último" / "Confirmações de leitura" (o título visual é mais curto). O rodapé é lido depois das linhas.
- **Fonte grande:** o título quebra em até 2 linhas; o `Switch` não escala e fica centralizado na vertical.

### 23.3 Digitando [PRS-02; grupo também GRP-03]

<img src="images/prs-typing-light-chat.png" width="200"> <img src="images/prs-typing-dark-chat.png" width="200"> <img src="images/prs-typing-light-list.png" width="200"> <img src="images/prs-typing-dark-list.png" width="200"> <img src="images/prs-typing-light-group.png" width="200">

- **Textos:** 1:1 "digitando…"; grupo "Ana está digitando…", "Ana e Bruno estão digitando…", "3 pessoas estão digitando…" (BR-PRS-007; nome como nas mensagens do grupo; ordem de início, S-PRS-3; eu não conto).
- **Chat:** substitui o subtítulo (presença no 1:1, "{n} membros" no grupo) enquanto alguém digita; some ao expirar (5 s) ou ao chegar a mensagem. Cor `primary` (6,19 / 7,60 contra `surface`), `caption`, 1 linha com "…" (com 2 nomes longos, corta no fim). Aparece mesmo com a presença desligada (BR-PRS-005: "digitando" não se desliga) e mesmo sem presença (não contato num grupo, S-PRS-4).
- **Conversas:** substitui a prévia (inclusive "Você:" e o ícone de foto) pelo mesmo texto em `primary`, peso normal (com não lidas, mantém o negrito do nome e o badge). Data, ordem e contador não mudam.
- **Sem animação** de três pontos (sem custo de render e nada a desligar); a palavra já indica.
- **Leitor de tela:** não anuncia. No cabeçalho, o rótulo vira "{nome}, digitando"; na lista, a prévia falada vira "digitando" / "Ana está digitando".
- **Arquivada [MSG-04]:** a conversa arquivada mostra "digitando…" só na lista de Arquivadas.

### 23.4 ✓ enviada e ✓✓ lida [PRS-03; grupo também GRP-03]

<img src="images/prs-read-light.png" width="200"> <img src="images/prs-read-dark.png" width="200"> <img src="images/prs-read-light-image.png" width="200">

- **Ícones na meta das minhas mensagens** (`BubbleMeta`): `sending` relógio, `sent` ✓ `checkmark` (`onBubbleMineMuted`), **`read` ✓✓ `checkmark-done` na cor `readReceipt`** (token novo, `#9BE7FF` nos dois temas: 4,50 sobre `bubbleMine` claro e 5,88 no escuro; 3,45 sobre a pílula de hora da imagem no pior caso). A forma (1 ou 2 traços) diferencia sem depender da cor.
- **Quando:** 1:1, `lastReadAt` do outro ≥ `createdAt`; grupo, todos os que contam (BR-PRS-008, S-PRS-5); nunca se eu desliguei, se o outro desligou (recíproco) ou, em grupo, se algum membro desligou (BR-PRS-006). Nesses casos fica ✓.
- **Mudança ao vivo:** ✓ → ✓✓ sem animação.
- **Leitor de tela:** rótulos "Enviada." e "Lida." no fim do rótulo do balão (§11 dos requisitos); a mudança não é anunciada.
- **Conversas:** sem ✓ na prévia (fora do escopo; "Você:" continua).

## 24. Menu da mensagem, edição, apagar e conversas arquivadas (MSG)

> 2026-12-21, rodada do STEP-DSG-10 para MSG (FR-MSG-001 a 006, BR-MSG-001 a 009, S-MSG-3 a 5, §9 e §11 de [message-and-conversation-management](../../requirements/message-and-conversation-management/README.md)). Decisões D41 e D42. Passos: **[MSG-01]** a **[MSG-05]**; mensagens de sistema dependem do **[GRP-03]**. Pergunta 34 (C), respondida em 2026-12-21 ([README §10](README.md#10-pendências-e-perguntas)).

### 24.1 Menu da mensagem [MSG-01; Editar MSG-02; Apagar para todos MSG-03]

<img src="images/msg-menu-light-mine.png" width="200"> <img src="images/msg-menu-dark-mine.png" width="200"> <img src="images/msg-menu-light-theirs.png" width="200"> <img src="images/msg-menu-light-image.png" width="200"> <img src="images/msg-menu-light-system.png" width="200">

<img src="images/msg-delete-light-both.png" width="200"> <img src="images/msg-delete-dark-both.png" width="200"> <img src="images/msg-delete-light-me.png" width="200"> <img src="images/msg-copied-light.png" width="200"> <img src="images/msg-menu-light-a11y.png" width="200">

- **Abrir:** segurar (`onLongPress`, `delayLongPress` padrão de 500 ms) uma mensagem **enviada**, minha ou do outro, texto ou imagem. Durante o toque o balão fica com `pressedOverlay`. "enviando" não tem menu; "falhou" continua com o menu do DLV (toque). Na imagem, tocar continua abrindo o visualizador.
- O texto do balão deixa de ser `selectable` (a seleção do sistema disputaria o mesmo gesto); "Copiar" substitui.
- **`ActionSheet` sem título**, itens nesta ordem (cada um só quando permitido, calculado ao abrir):

  | Item | Ícone | Aparece quando | Passo |
  |---|---|---|---|
  | Copiar | `copy-outline` | texto, ou imagem com legenda (BR-MSG-007) | MSG-01 |
  | Editar | `create-outline` | minha, **texto**, < 15 min (BR-MSG-001, BR-MSG-007), conta não excluída (BR-MSG-006) | MSG-02 |
  | Apagar | `trash-outline`, destrutivo | sempre | MSG-01 |

  - Mensagem de sistema **[GRP-03]**: o menu tem um único item, "Apagar para mim" (destrutivo), que vai direto à confirmação "só para mim".
  - "Mensagem apagada": só "Apagar" (para mim).
- **Copiar:** copia o texto ou a legenda; Snackbar "Copiado." (ícone `copy-outline`). Funciona sem conexão.
- **Apagar → `Alert`** (confirmação, BR-DSG-004; D41):
  - Só para mim (mensagem do outro, minha depois de 60 min, sistema, apagada): título "Apagar mensagem?", mensagem "Ela será apagada só para você.", botões "Cancelar" e "Apagar" (destrutivo).
  - Minha, < 60 min **[MSG-03]**: título "Apagar mensagem?", mensagem "Escolha para quem apagar.", botões "Apagar para todos" (destrutivo), "Apagar para mim" (destrutivo) e "Cancelar". No STEP-MSG-01 (sem "para todos"), usa a variante "só para mim".
- **Depois de confirmar:** com conexão, aplica na hora (a mensagem some ou vira "Mensagem apagada"), sem Snackbar de sucesso. Sem conexão no toque de confirmar: nada muda, Snackbar "Sem conexão com a internet." (S-MSG-3). Recusa por prazo (o prazo venceu com o menu ou o `Alert` aberto, §9): o estado volta e Snackbar "O prazo para esta ação expirou.". Outra recusa: volta e "Não foi possível apagar a mensagem. Tente de novo.". O prazo é conferido também no app ao tocar: vencido → a mesma mensagem, sem gravar.
- **Leitor de tela (§11):** o balão (não falho) ganha `accessibilityActions` com os mesmos itens ("Copiar", "Editar", "Apagar") e `accessibilityHint` "Ações disponíveis." no iOS (rotor) e no menu de ações do Android. A ação "Apagar" abre o mesmo `Alert`.
- **Fonte grande:** o `ActionSheet` já quebra os itens; nada novo.

### 24.2 Modo de edição e "(editada)" [MSG-02]

<img src="images/msg-edit-light.png" width="200"> <img src="images/msg-edit-dark.png" width="200"> <img src="images/msg-edited-light.png" width="200"> <img src="images/msg-edit-light-large-font.png" width="200">

- **Entrar:** "Editar" no menu. O composer mostra, acima do campo, a faixa de edição (`EditingBar`, components.md): ícone `create-outline` (`primary`) + "Editando mensagem" (`labelSmall`, `primary`) e o texto original em 1 linha (`bodySmall`, `onSurfaceVariant`), com `IconButton` "Cancelar edição" (`close`) à direita. O campo recebe o texto original, com foco e cursor no fim; o rascunho que estava no campo é guardado e volta ao sair da edição.
- **Durante:** o clipe de anexar some; o botão de enviar troca o ícone para `checkmark` e o rótulo para "Salvar edição"; fica desabilitado com texto vazio ou igual ao original (FR-MSG-002, D12). Contador 900/1000 igual ao do envio.
- **Salvar:** sem conexão no toque → "Sem conexão com a internet." e continua editando (S-MSG-3). Prazo vencido → "O prazo para esta ação expirou." e sai da edição (o rascunho volta). Sucesso → sai da edição, o balão mostra o texto novo e "(editada)", sem Snackbar.
- **Sair sem salvar:** "Cancelar edição", voltar ou abrir outra conversa: sai sem perguntar (o original não muda).
- **"(editada)":** na meta do balão, antes da hora: "(editada) 14:05" (`caption`, mesma cor da hora). Vale para todos os participantes. Rótulo acessível do balão termina com ", editada" antes do status. A prévia em Conversas não mostra "(editada)".
- **Leitor de tela:** ao entrar, anuncia "Editando mensagem."; ao sair, o foco volta ao campo.

### 24.3 "Mensagem apagada" [MSG-03]

<img src="images/msg-deleted-light.png" width="200"> <img src="images/msg-deleted-dark.png" width="200">

- **Balão:** mesmo lado, mesmas cores do autor, largura do conteúdo; ícone `ban-outline` (`iconSize.sm`) + "Mensagem apagada" em `body` **itálico**, cor `on*Muted` (4,89 / 6,39 minhas; 5,47 / 7,70 do outro); hora na meta, sem status nem "(editada)". Imagem apagada vira esse mesmo balão (sem miniatura). Rótulo: "{autor}, {hora}: Mensagem apagada".
- **Conversas:** prévia com o ícone `ban-outline` + "Mensagem apagada", sem "Você:" e sem autor; exceto para quem tinha apagado essa mensagem para si (BR-MSG-009: prévia vazia).
- **Visualizador aberto (S-MSG-4):** fecha sozinho (sem animação extra) e anuncia "A imagem foi apagada.".

### 24.4 Prévia sem texto [MSG-01]

<img src="images/msg-preview-empty-light.png" width="200">

- Quando a última mensagem do resumo foi apagada por mim (BR-MSG-009): o item mantém nome, avatar, data, ordem, negrito e badge; a linha da prévia fica **vazia, com a altura reservada** (o item não muda de tamanho). Leitor de tela: "{nome}, {n não lidas}, {data falada}" sem prévia.

### 24.5 Arquivar, linha "Arquivadas" e lista de arquivadas [MSG-04]

> Revisado em 2026-12-21 pela D-MSG-1 (D43): a arquivada fica arquivada quando chega mensagem; a linha mostra o número de arquivadas **com não lidas**; arquivadas não contam no badge da aba nem geram aviso.

<img src="images/msg-archived-row-light.png" width="200"> <img src="images/msg-archived-row-dark.png" width="200"> <img src="images/msg-conv-menu-light.png" width="200"> <img src="images/msg-archived-snackbar-light.png" width="200"> <img src="images/msg-archived-list-light.png" width="200"> <img src="images/msg-archived-list-dark.png" width="200"> <img src="images/msg-archived-list-menu-light.png" width="200"> <img src="images/msg-archived-empty-light.png" width="200">

- **Menu da conversa:** segurar o item em Conversas (como em Contatos; D42) → `ActionSheet` com título = nome da conversa: "Arquivar" (`archive-outline`) **[MSG-04]** e "Apagar conversa" (`trash-outline`, destrutivo) **[MSG-05]**. Sem gesto de deslizar neste passo. Leitor de tela: `accessibilityActions` "Arquivar" e "Apagar conversa" no item.
- **Depois de arquivar:** o item sai da lista; Snackbar "Conversa arquivada." com a ação "Desfazer" (desarquiva; mesma regra de conexão). Sem conexão: nada muda, "Sem conexão com a internet.".
- **Linha "Arquivadas"** (`ArchivedRow`): primeira linha da lista, abaixo da busca, só quando há ao menos 1 conversa arquivada. `ListItem` compacto (altura mínima 56): círculo de 40 em `surfaceVariant` com `archive-outline` (`onSurfaceVariant`), título "Arquivadas" (`body`), e à direita o **contador** = número de conversas arquivadas com pelo menos 1 não lida (BR-MSG-010), no mesmo `Badge` das conversas ("99+" acima de 99), seguido de `chevron-forward` em `outline`. Com contador > 0, o título fica em negrito (`isUnread`, como uma conversa com não lidas); com 0, sem contador e peso normal. Some enquanto há texto na busca (as arquivadas não entram na busca, BR-SRC-006). Leitor de tela (um elemento, botão): "Arquivadas, 2 conversas com mensagens não lidas" / "Arquivadas, 1 conversa com mensagens não lidas" / "Arquivadas, mais de 99 conversas com mensagens não lidas" / só "Arquivadas" com 0; dica "Abre as conversas arquivadas.".
- **Badge da aba Conversas:** não conta as arquivadas (D-MSG-1); só a linha "Arquivadas" mostra as não lidas delas.
- **Tela "Arquivadas"** (rota de pilha, cabeçalho nativo "Arquivadas", voltar): a mesma lista de `ConversationListItem` (prévia, data, badge, digitando), ordem por `updatedAt`. Tocar abre o chat. Segurar → `ActionSheet` "Desarquivar" (`arrow-undo-outline`) e "Apagar conversa" (destrutivo). Desarquivar: o item sai da lista; Snackbar "Conversa desarquivada.". Estados: `SkeletonList` ao carregar; `ErrorState` + "Tentar de novo"; `ConnectionBanner`; vazio (quando a última sai): ícone `archive-outline` + "Nenhuma conversa arquivada." e a tela fica aberta.
- **Mensagem nova numa arquivada:** ela **continua arquivada** (BR-MSG-004, D-MSG-1): na lista de Arquivadas o item sobe, com o contador dele; na lista principal, o contador da linha "Arquivadas" passa a contá-la; sem aviso no app (BR-PSH-002) e sem Snackbar. Mensagem enviada por mim numa arquivada também **não** a desarquiva (Q-MSG-9 = A, BR-MSG-004): ela continua em Arquivadas, só sobe na lista de lá.

### 24.6 Apagar conversa [MSG-05]

<img src="images/msg-clear-confirm-light.png" width="200"> <img src="images/msg-clear-confirm-dark.png" width="200"> <img src="images/msg-chat-menu-light.png" width="200">

- **Onde:** menu da conversa (Conversas e Arquivadas) e "Mais opções" do chat, como último item, destrutivo (1:1, grupo, somente leitura).
- **`Alert`:** título "Apagar conversa?", mensagem "As mensagens serão apagadas só para você." (FR-MSG-006), botões "Cancelar" e "Apagar" (destrutivo).
- **Depois:** a conversa some da lista; Snackbar "Conversa apagada.". Do chat: volta para a lista de origem e mostra o Snackbar lá. Sem conexão: nada muda, "Sem conexão com a internet.". Ao abrir de novo (por mensagem nova), o chat começa em "Início da conversa" com só as novas. Apagar uma conversa arquivada também a **desarquiva** (Q-MSG-10 = A): some da tela Arquivadas (e do contador da linha "Arquivadas") e, quando chegar mensagem nova, volta na lista principal.

### 24.7 Contraste (pares novos)

| Par | Claro | Escuro |
|---|---|---|
| `readReceipt` / `bubbleMine` (ícone, 3:1) | 4,50 | 5,88 |
| `readReceipt` / pílula da imagem, pior caso | 3,45 | 3,45 |
| "digitando…" `primary` / `surface` | 6,19 | 7,60 |
| "Mensagem apagada" `onBubbleMineMuted` / `bubbleMine` | 4,89 | 6,39 |
| "Mensagem apagada" `onBubbleTheirsMuted` / `bubbleTheirs` | 5,47 | 7,70 |
| Trilho do `Switch` desligado `outline` / `surface` | 4,47 | 5,16 |

## 25. Chat do grupo e grupos em Conversas (GRP, STEP-GRP-03)

> 2026-12-25. Revisão do §18 para o STEP-GRP-03: **ver e conversar** em grupo; criar, Dados do grupo e sair ficam no STEP-GRP-04, administrar no STEP-GRP-05. Requisitos: FR-GRP-004, FR-GRP-005, BR-GRP-003, BR-GRP-004 (textos), BR-GRP-009, BR-GRP-011, §9 de [group-chats](../../requirements/group-chats/README.md); BR-PRF-006; FR-PSH-001 e BR-PSH-005; BR-MSG-007; MSG-04/05 para grupos. Decisões D44 a D47. **Nenhum token novo e nenhum par de cores novo**; componentes: `SystemMessage` e `SenderLabel` (já especificados, agora fechados) e mudanças pequenas em `ChatHeaderTitle`, `ConversationListItem`, `MessageBubble`/`ImageBubble`, `ReadOnlyNotice` e `HistoryEdge` (components.md §19). Perguntas P-GRP-D1 a D4 resolvidas em 2026-12-25 (D1 pelo modelo de dados; D2 a D4 = A): [README §10](README.md#10-pendências-e-perguntas).

### 25.1 Nome e foto de cada membro (BR-PRF-006)

| Quem | Nome exibido | Avatar |
|---|---|---|
| Eu | — nos balões (lado direito, sem nome); "Você"/"você" nas mensagens de sistema e "Você: " na prévia | — |
| Membro que é meu contato | nome do perfil público, com a cópia de `chatMembers/{g}/{uid}/name` como reserva (mesma regra das listas, D33) | foto do perfil (se houver) ou iniciais |
| Membro que não é contato (inclui quem eu bloqueei, quem me bloqueou e quem saiu) | `chatMembers/{g}/{uid}/name` | iniciais, cor pelo uid (BR-DSG-002) |
| Entrada de `chatMembers` que não consigo ler, ou sem nome (Q-GRP-3 = A) | contato: o nome dos meus dados de contato; não contato: "Membro do grupo" | contato: foto ou iniciais; não contato: iniciais de "Membro do grupo" ("MG") |

- Uma função pura (`memberDisplayName`) decide o nome; é a mesma no `SenderLabel`, nos rótulos acessíveis, nas mensagens de sistema, na prévia e no aviso do app.
- Nomes iguais não são diferenciados (fora do escopo).

### 25.2 Chat do grupo

<img src="images/grp03-chat-light.png" width="200"> <img src="images/grp03-chat-dark.png" width="200"> <img src="images/grp03-chat-light-joined.png" width="200"> <img src="images/grp03-chat-dark-joined.png" width="200">

- **Objetivo:** ler e escrever no grupo. **Ação principal:** enviar mensagem (igual ao 1:1).
- **Cabeçalho** (`ChatHeaderTitle`, variante grupo):
  - `Avatar sm` com as iniciais do nome do grupo e a cor do `chatId` (BR-GRP-009); título = nome do grupo (`title`, 1 linha com "…"); subtítulo "{n} membros" (`caption`, `onSurfaceVariant`), onde n = membros ativos (sem `leftAt`), eu incluído. Singular "1 membro". Não aparece depois que saí ou fui removido (§25.4).
  - O nome vem do resumo da conversa enquanto `chats/{g}` não chega; o subtítulo só aparece quando os membros chegam (sem skeleton no cabeçalho).
  - **No STEP-GRP-03 o título não é tocável** (Dados do grupo chega no STEP-GRP-04, que o torna botão com a dica "Abre os dados do grupo.").
  - "Mais opções" (`ellipsis-horizontal`): `ActionSheet` com título = nome do grupo e um único item, "Apagar conversa" (destrutivo, §24.6). O STEP-GRP-04 acrescenta "Dados do grupo" e "Sair do grupo" acima.
  - "digitando…" no grupo substitui o subtítulo (§23.3, entra no STEP-PRS-02). Sem presença no grupo.
- **Mensagens dos outros** (D24, D44):
  - `SenderLabel` acima do **primeiro** balão de cada sequência do mesmo autor; `Avatar xs` (28) ao lado do **último**; espaço de 28 nos demais. A sequência segue a D13 (mesmo autor, mesmo dia, < 5 min) e é **quebrada por uma mensagem de sistema ou por um `DateSeparator`**: depois deles, o próximo balão repete o nome.
  - Vale para texto e imagem (`ImageBubble`: nome acima, avatar ao lado; o visualizador mostra "{autor} · Hoje, 13:41").
  - O avatar e o nome **não são tocáveis** neste passo (o perfil abre por Dados do grupo, STEP-GRP-04).
- **Minhas mensagens:** iguais ao 1:1 (lado direito, sem nome, status, falha e "Tentar de novo", FR-GRP-004). ✓✓ em grupo: §23.4 (STEP-PRS-03).
- **Mensagens de sistema** (`SystemMessage`): linha centralizada, sem balão, `caption` `onSurfaceVariant`, nomes em peso 600, largura máxima 85% e quebra de linha livre; margem vertical `spacing.sm`. **Sem hora visível** (a hora vai no rótulo acessível; o `DateSeparator` dá o dia). Entram na ordem por `createdAt`, como os balões.
- **Textos** (montados no app a partir de `event`, `senderUid` = ator e `targetUid` = alvo; BA-5). "Você" quando sou o ator, "você" quando sou o alvo (P-GRP-D3):

  | `event` | Outros | Eu sou o ator | Eu sou o alvo |
  |---|---|---|---|
  | `groupCreated` | "{ator} criou o grupo" | "Você criou o grupo" | — |
  | `memberAdded` | "{ator} adicionou {alvo}" | "Você adicionou {alvo}" | "{ator} adicionou você" |
  | `memberRemoved` | "{ator} removeu {alvo}" | "Você removeu {alvo}" | "{ator} removeu você" |
  | `memberLeft` | "{alvo} saiu" | — | "Você saiu" |
  | `groupRenamed` | "{ator} renomeou o grupo para "{nome}"" | "Você renomeou o grupo para "{nome}"" | — |
  | `adminPromoted` | "{ator} tornou {alvo} administrador" | "Você tornou {alvo} administrador" | "{ator} tornou você administrador" |
  | desconhecido (versão futura) | "Mensagem não suportada nesta versão." (mesmo estilo) | | |

  - `{nome}` do `groupRenamed` = campo `name` da própria mensagem (DM-9, G6), não o nome atual do grupo. Sem `name` (dado anômalo): "{ator} renomeou o grupo". Não ocorre no STEP-GRP-03 (renomear é do STEP-GRP-05), mas o app já sabe exibi-lo.
  - Sem ponto final (são rótulos, como no §18). Os textos do aviso do app (com ponto) estão no §19.
- **Menu da mensagem de sistema** (MSG-01, BR-MSG-007): segurar → `ActionSheet` só com "Apagar para mim" (destrutivo) → `Alert` "Apagar mensagem?" / "Ela será apagada só para você.". Durante o toque, `pressedOverlay` com raio `radius.sm` em volta do texto.

<img src="images/grp03-chat-light-system-menu.png" width="200"> <img src="images/grp03-chat-light-menu.png" width="200">

- **Topo do histórico** (`HistoryEdge`, BR-GRP-003):
  - "Você entrou no grupo" quando eu entrei depois da criação (`joinedAt` > `chats/{g}/createdAt`) e o início da consulta é o meu `joinedAt`. Logo abaixo, a mensagem de sistema "{ator} adicionou você" (mesmo horário).
  - "Início da conversa" nos outros casos: fundadores (`joinedAt` = criação) e depois de "Apagar conversa" (o início passa a ser `clearedAt` + 1, §24.6).
  - "Carregar mais antigas" (HIS) para no início da consulta; nada antes dele é pedido nem mostrado.
  - **Saí ou fui removido:** o chat carrega uma janela só, com as últimas 100 mensagens até a saída (Q-DM-5), sem "Carregar mais antigas". Se a janela vier cheia (100), o topo mostra "Mensagens anteriores não estão disponíveis."; se vier com menos, valem os dois textos acima.

### 25.3 Mensagens de quem eu bloqueei (FR-GRP-005)

<img src="images/grp03-chat-light-blocked.png" width="200"> <img src="images/grp03-chat-dark-blocked.png" width="200">

- Aparecem **como as de qualquer membro que não é contato**: nome da cópia, avatar de iniciais, sem foto. Sem marca de bloqueio (D47, P-GRP-D4).
- Contam como não lidas e entram na prévia de Conversas (o resumo é gravado por quem envia); **não geram aviso no app** (BR-PSH-002).
- O envio no grupo não falha por bloqueio entre membros.

### 25.4 Somente leitura: saí ou fui removido (BR-GRP-011, §9)

<img src="images/grp03-chat-light-left.png" width="200"> <img src="images/grp03-chat-dark-left.png" width="200"> <img src="images/grp03-chat-light-removed.png" width="200">

- O composer vira o `ReadOnlyNotice` `exit-outline` + "Você não faz mais parte deste grupo.", sem ação (D19). O histórico até a saída continua rolável e o nome do grupo continua atualizando (BR-GRP-011). **O subtítulo "{n} membros" some** (Q-DM-8 = B: quem saiu só lê os membros com `joinedAt` ≤ seu `leftAt`, então a contagem ficaria errada). Os autores do histórico sempre entraram antes da minha saída, então nomes e avatares não mudam; "Membro do grupo" só aparece quando a entrada do autor não pode ser lida ou não tem nome (Q-GRP-3 = A).
- **Removido com o chat aberto:** a mensagem "{ator} removeu você" aparece e o composer troca pelo aviso na hora, com `accessibilityLiveRegion="polite"` (o leitor anuncia "Você não faz mais parte deste grupo."). O texto digitado no campo se perde junto com o composer (não há onde enviá-lo); o rascunho guardado da conversa é apagado.
- **Envio recusado** porque fui removido (mensagem na fila sem conexão ou em voo): o balão fica `failed` com a linha "Não foi possível enviar. Você não faz mais parte deste grupo." e **sem "Tentar de novo"** (só "Apagar"), como o FR-CON-002 no 1:1.
- Topo do histórico: no máximo as últimas 100 mensagens até a saída, com "Mensagens anteriores não estão disponíveis." quando há mais (§25.2).
- "Mais opções" continua com "Apagar conversa". Arquivar e apagar pela lista também (§25.6).
- A primeira resolução do aviso, ao abrir um grupo de que já saí, não é anunciada (como §22.2).

### 25.5 Estados do chat do grupo

<img src="images/grp03-chat-light-loading.png" width="200"> <img src="images/grp03-chat-light-error.png" width="200"> <img src="images/grp03-chat-light-offline.png" width="200">

| Estado | Comportamento |
|---|---|
| Carregando | Cabeçalho com nome (do resumo) e sem subtítulo. Lista: skeleton de balões em `surfaceVariant`, os da esquerda com o círculo de 28. **Sem composer nem aviso** até saber se sou membro ativo (barra vazia em `surface`, na altura do composer), para não abrir um campo que pode virar somente leitura. |
| Erro ao carregar (mensagens ou membros) | `ErrorState` "Não foi possível carregar" + "Tentar de novo" no lugar da lista. Sem os membros não há nomes para mostrar, então a falha de `chatMembers` também é erro da tela. O composer aparece se a participação já é conhecida. |
| Sem conexão | `ConnectionBanner` abaixo do cabeçalho; minhas mensagens ficam "enviando" e vão quando a conexão volta (fila, BR-DLV-004). Se nesse meio-tempo fui removido: §25.4. |
| Conversa vazia | Não acontece: todo grupo nasce com "{criador} criou o grupo". Depois de "Apagar conversa", o chat mostra só "Início da conversa" no topo, sem o texto "Diga olá…". |
| Fonte ampliada (200%) | `SenderLabel` em 1 linha com "…"; mensagens de sistema quebram linha; subtítulo do cabeçalho limitado a 1,15× (§10). Avatares com tamanho fixo. |

### 25.6 Grupos na aba Conversas

<img src="images/grp03-conversations-light.png" width="200"> <img src="images/grp03-conversations-dark.png" width="200"> <img src="images/grp03-conversations-light-search.png" width="200"> <img src="images/grp03-conversations-light-menu.png" width="200">

- **Item** (o mesmo `ConversationListItem`, sem componente novo): `Avatar md` de iniciais do nome do grupo com a cor do `chatId` (sem foto, BR-GRP-009); título = nome do grupo; data, ordem, negrito e `Badge` iguais ao 1:1.
- **Prévia:**

  | Última mensagem | Prévia |
  |---|---|
  | Minha (texto/imagem) | "Você: {texto}" / ícone + "Você: Foto" ou "Você: {legenda}" (igual ao 1:1) |
  | De outro membro | "{primeiro nome}: {texto}" / ícone + "{primeiro nome}: Foto" ou "{primeiro nome}: {legenda}". Primeiro nome = 1ª palavra do nome do §25.1. |
  | Sistema | O texto do §25.2, sem prefixo de autor (ex.: "Diego Rocha saiu", "Você criou o grupo") (P-GRP-D2 = A: o app lê a mensagem pelo `lastMessageId`). Enquanto o texto não está disponível: linha vazia com a altura reservada (§24.4). |
  | Apagada para mim / "Mensagem apagada" | §24.3 e §24.4 |

  - Enquanto o nome do autor não é conhecido (membros do grupo ainda carregando), a prévia mostra o texto sem prefixo; o prefixo entra quando o nome chega, sem animação.
  - "digitando…" no lugar da prévia: §23.3 (STEP-PRS-02).
- **Não lidas:** mensagens de sistema também contam (BR-PSH-005). Um grupo conta como 1 no badge da aba.
- **Busca** (BR-SRC-001): pelo nome do grupo e pela prévia exibida, sem mudança visual. A busca nas mensagens não inclui mensagens de sistema (BR-SRC-005).
- **Toque longo** (MSG-04/05): `ActionSheet` com título = nome do grupo: "Arquivar" e "Apagar conversa", iguais ao 1:1. Arquivado, o grupo continua arquivado com mensagem nova e não gera aviso. Apagar conversa vale também para quem saiu (o item some e só volta com mensagem nova, o que não acontece depois da saída).
- **Grupo de que saí:** item igual, com a última prévia que recebi (ex.: "Você saiu"). Sem marca extra; o motivo aparece ao abrir.

### 25.7 Avisos dentro do app em grupo (FR-PSH-001, BR-PSH-005)

<img src="images/grp03-notice-light.png" width="200"> <img src="images/grp03-notice-dark.png" width="200"> <img src="images/grp03-notice-light-added.png" width="200">

- Formatos já definidos no §19 (linhas [GRP-03]): mensagem "{grupo} · {autor}" + texto/"Foto"/legenda; sistema só quando é sobre mim e feita por outra pessoa: "{grupo}" + "{ator} adicionou você." / "{ator} criou o grupo.". `{autor}` e `{ator}` = nome completo do §25.1.
- Sem aviso: mensagens de bloqueados, minhas, de grupo arquivado, com o chat do grupo aberto e todas as outras mensagens de sistema (inclusive a minha remoção).

### 25.8 Leitor de tela

<img src="images/grp03-chat-light-a11y.png" width="200"> <img src="images/grp03-conversations-light-a11y.png" width="200">

| Elemento | Rótulo / comportamento |
|---|---|
| Item de grupo em Conversas | "Grupo {nome}, {n não lidas}, {prévia}, {data falada}". Ex.: "Grupo Equipe Projeto Final, 3 mensagens não lidas, Bruno: Preciso enviar hoje, às 10:13". Ações: "Arquivar", "Apagar conversa". |
| Cabeçalho do chat | `accessibilityRole="header"`, "{nome}, grupo, {n} membros" (sem os membros enquanto carregam e depois que saí ou fui removido). No STEP-GRP-04 vira botão com a dica "Abre os dados do grupo.". |
| Balão de outro membro | "{autor}, {hora}: {texto}" (o mesmo do 1:1, com o nome do §25.1), em **todos** os balões, não só no primeiro da sequência. Imagem: "Foto enviada por {autor}, {hora}[: {legenda}]". Ações do MSG-01. |
| `SenderLabel` e avatar do autor | Escondidos do leitor (`importantForAccessibility="no-hide-descendants"` / `accessibilityElementsHidden`): o nome já está no balão. |
| Mensagem de sistema | `accessibilityRole="text"`, "{texto}, {hora}". Ex.: "Diego Rocha saiu, 10:40". Ação: "Apagar para mim". |
| Topo | "Você entrou no grupo" / "Início da conversa" / "Mensagens anteriores não estão disponíveis." (texto, `accessibilityRole="text"`, rótulo = o próprio texto). |
| Aviso de somente leitura | "Você não faz mais parte deste grupo."; anunciado quando muda com o chat aberto. |

### 25.9 Contraste (todos pares já existentes, README §4)

| Uso | Par | Claro | Escuro |
|---|---|---|---|
| `SenderLabel`, mensagem de sistema, topo | `onSurfaceVariant` / `background` | 5,92 | 10,69 |
| Subtítulo "{n} membros" | `onSurfaceVariant` / `surface` | 6,38 | 9,81 |
| Aviso "Você não faz mais parte deste grupo." | `onSurfaceVariant` / `surface` | 6,38 | 9,81 |
| Linha de falha | `error` / `background` | 5,37 | 10,94 |
| Iniciais do avatar do grupo e dos membros | `avatarText` / `avatarColors` | 5,13 a 8,20 | igual |
| Balão de outro membro | `onBubbleTheirs` / `bubbleTheirs`; hora `onBubbleTheirsMuted` | 14,67; 5,47 | 11,52; 7,70 |
| Toque na mensagem de sistema | `onSurfaceVariant` sobre `background` + `pressedOverlay` (pior caso) | 5,03 | 7,96 |

## 26. Criar grupo, Dados do grupo e sair (GRP, STEP-GRP-04)

> 2026-12-26. Substitui o §18 nas partes do STEP-GRP-04 (as imagens antigas `new-group-*`, `group-chat-*` e `group-info-light` ficam só como histórico). Requisitos: FR-GRP-001, FR-GRP-003, BR-GRP-001, BR-GRP-002, BR-GRP-005, BR-GRP-006, BR-GRP-010, BR-PRF-006, §5 e STEP-GRP-04 de [group-chats](../../requirements/group-chats/README.md). Decisões D48 a D50. Nenhum token novo. Perguntas P-GRP-D5 a D7 ([README §10](README.md#10-pendências-e-perguntas)). Administrar (adicionar, remover, renomear, promover) é do STEP-GRP-05.

### 26.1 Entrada: "Nova conversa" na aba Conversas

<img src="images/grp04-new-conversation-sheet-light.png" width="200"> <img src="images/grp04-new-conversation-sheet-dark.png" width="200">

- O `IconButton tonal` do cabeçalho de Conversas troca "Adicionar contato" (`person-add-outline`) por **"Nova conversa"** (`create-outline`), como previsto na D17 e no §0.
- Toque → `ActionSheet` sem título: "Novo grupo" (`people-outline`) e "Adicionar contato" (`person-add-outline`), mais "Cancelar". Contatos e Pedidos continuam com "Adicionar contato" direto.
- Rótulo acessível: "Nova conversa", dica "Abre as opções de nova conversa.".
- O estado vazio de Conversas ("Ver contatos") não muda.

### 26.2 Novo grupo, passo 1: escolher membros

<img src="images/grp04-select-light.png" width="200"> <img src="images/grp04-select-dark.png" width="200"> <img src="images/grp04-select-empty-selection-light.png" width="200"> <img src="images/grp04-select-limit-light.png" width="200">

<img src="images/grp04-select-few-contacts-light.png" width="200"> <img src="images/grp04-select-search-empty-light.png" width="200"> <img src="images/grp04-select-loading-light.png" width="200"> <img src="images/grp04-select-a11y-light.png" width="200">

- **Rota de pilha** "Novo grupo", cabeçalho nativo: voltar à esquerda; à direita, `Button text sm` **"Avançar"**, desabilitado com menos de 2 escolhidos (D26).
- **Conteúdo, de cima para baixo:** `SearchField` "Buscar contatos" (nome e e-mail, mesma busca de Contatos); linha de ajuda `bodySmall` `onSurfaceVariant` com `accessibilityLiveRegion="polite"`: "Escolha pelo menos 2 contatos." (0 ou 1) ou "{n} de 19 selecionados" (2 ou mais); `SelectedChips` (só com 1 ou mais; o chip mais novo entra no fim e a faixa rola até ele); lista de `SelectableListItem` (avatar com foto, nome, e-mail), em ordem alfabética.
- **Quem aparece:** só meus contatos (BR-GRP-002). Bloqueados nos dois sentidos não são contatos (o bloqueio remove o contato), então não aparecem (BR-GRP-006).
- **Marcar/desmarcar:** tocar na linha inteira (48+ de altura). Desmarcar também pelo "x" do chip. A busca não apaga a seleção.
- **Limite:** com 19 escolhidos, tocar num 20º não marca e mostra o Snackbar "Um grupo pode ter no máximo 20 membros." (FR-GRP-001; ícone `alert-circle-outline`).
- **Estados:**

  | Estado | Comportamento |
  |---|---|
  | Carregando | `SkeletonList`; "Avançar" desabilitado. |
  | Menos de 2 contatos | Busca e ajuda escondidas; `EmptyState` `people-outline`, "Contatos insuficientes", "Para criar um grupo, você precisa de pelo menos 2 contatos." e `Button filled` "Adicionar contato" (abre Adicionar contato) (P-GRP-D7). |
  | Busca sem resultado | `search-outline` + "Nenhum contato encontrado para "{termo}"."; a seleção continua nos chips. |
  | Erro ao carregar | `ErrorState` + "Tentar de novo". |
  | Sem conexão | `ConnectionBanner`; dá para escolher normalmente (os contatos vêm do cache). |
- **Voltar com seleção:** sai sem perguntar (refazer a seleção é rápido; não há texto digitado).
- **Leitor de tela:** linha = "{nome}, {e-mail}", `accessibilityRole="checkbox"`, estado marcado/desmarcado; ao mudar, a ajuda é anunciada ("2 de 19 selecionados"). "Avançar" desabilitado: "Avançar, indisponível" + dica "Escolha pelo menos 2 contatos.".

### 26.3 Novo grupo, passo 2: nome

<img src="images/grp04-name-light.png" width="200"> <img src="images/grp04-name-dark.png" width="200"> <img src="images/grp04-name-error-light.png" width="200"> <img src="images/grp04-name-creating-light.png" width="200">

<img src="images/grp04-name-create-error-light.png" width="200"> <img src="images/grp04-name-offline-light.png" width="200">

- **Rota de pilha** "Nome do grupo" (`FormScreen`). O id do grupo (`newGroupId()`) é gerado ao entrar, para o avatar já ter a cor final (BR-DSG-002).
- `Avatar xl`: iniciais do nome digitado, atualizando a cada tecla; com o campo vazio, ícone `people-outline` branco na mesma cor.
- `TextField` "Nome do grupo", com foco e teclado ao abrir, `placeholder` "Ex.: Equipe do projeto", `maxLength` 60, `autoCapitalize="sentences"`, `returnKeyType="done"` (envia). Ajuda fixa à direita: contador "{n}/60" (`caption`), contando o texto sem espaços nas pontas.
- Linha "Membros: {n} (você e mais {n−1})" com até 5 avatares `xs` empilhados (borda de 2 em `background`); tocar não faz nada (voltar edita a seleção).
- `Button filled` **"Criar grupo"**, sempre habilitado (D12); validação ao tocar:
  - vazio ou só espaços → erro no campo "Digite o nome do grupo." (ícone + texto `error`, foco volta ao campo);
  - colado com mais de 60 → o campo corta em 60 (não há como ultrapassar; o contador mostra 60/60).
- **Criar:**
  - Sem conexão no toque: Snackbar "Sem conexão com a internet.", nenhum grupo é criado e a seleção e o nome continuam na tela (Q-GRP-5 = A).
  - Gravando: botão com spinner e "Criando grupo…" (rótulo acessível igual), campo e voltar bloqueados.
  - Sucesso: a pilha troca "Novo grupo" e "Nome do grupo" pelo chat do grupo (voltar leva a Conversas). O chat abre com "Início da conversa" e "Você criou o grupo", composer com foco desligado (sem teclado).
  - Falha ou recusa: `InlineMessage` de erro no topo "Não foi possível criar o grupo. Tente de novo."; o nome e a seleção continuam. Mesmo texto se a gravação passar de 10 s sem resposta.
- **Voltar:** volta ao passo 1 com a seleção; o nome digitado é mantido enquanto o fluxo estiver aberto.

### 26.4 Chat do grupo: cabeçalho e "Mais opções"

<img src="images/grp04-chat-created-light.png" width="200"> <img src="images/grp04-chat-created-dark.png" width="200"> <img src="images/grp04-chat-header-tap-light.png" width="200"> <img src="images/grp04-chat-menu-light.png" width="200"> <img src="images/grp04-chat-menu-dark.png" width="200"> <img src="images/grp04-left-menu-light.png" width="200">

- O título do cabeçalho passa a ser **tocável** e abre Dados do grupo (também para quem saiu). Pressionado: opacidade `stateOpacity.pressed` (como no 1:1). Leitor: `accessibilityRole="button"`, "{nome}, grupo, {n} membros", dica "Abre os dados do grupo.".
- "Mais opções" (título = nome do grupo):
  - membro ativo: "Dados do grupo" (`information-circle-outline`), "Sair do grupo" (`exit-outline`, destrutivo), "Apagar conversa" (destrutivo);
  - quem saiu ou foi removido: "Dados do grupo" e "Apagar conversa".

### 26.5 Dados do grupo

<img src="images/grp04-info-light.png" width="200"> <img src="images/grp04-info-dark.png" width="200"> <img src="images/grp04-info-loading-light.png" width="200"> <img src="images/grp04-info-left-light.png" width="200">

- **Rota de pilha** "Dados do grupo", fundo `background`, cabeçalho nativo sem borda.
- **Topo** (`ProfileHeader`, sem e-mail): `Avatar lg` do grupo, nome em `headline` (até 2 linhas, centralizado), "{n} membros" em `bodySmall` `onSurfaceVariant` (membros ativos).
- **"MEMBROS ({n})"** (`SettingsGroup`): eu primeiro, como "Você"; depois os outros em ordem alfabética. Cada linha (`ListItem`, mín. 60): `Avatar sm` (foto só de contato), nome do §25.1 (1 linha com "…"), rótulo "Administrador" (`caption` peso 600, `primary`) como meta quando for o caso.
  - Contato: linha tocável com `chevron-forward` (`outline`) → Perfil do contato. Leitor: "{nome}, administrador, botão", dica "Abre o perfil.".
  - Não contato e eu: sem toque e sem chevron. Leitor: "{nome}" / "Você, administrador".
  - O STEP-GRP-05 transforma o toque numa folha de ações para administradores ([§29](#29-administrar-o-grupo-grp-step-grp-05)); aqui não há ação de administração.
- **"Sair do grupo"**: grupo próprio no fim, `SettingsRow` destrutivo (`exit-outline`, `error`).
- **Ao vivo:** a lista, o nome e o número acompanham `chatMembers` e `chats/{g}` sem recarregar.
- **Estados:** carregando (skeleton de 4 linhas; topo sem o número); erro (`ErrorState` + "Tentar de novo" no lugar da lista); sem conexão (`ConnectionBanner`, dados do cache; "Sair do grupo" mostra "Sem conexão com a internet." ao confirmar).
- **Quem saiu ou foi removido** (Q-DM-8 = B): topo com avatar e nome, sem o número; no lugar da lista, uma linha informativa `exit-outline` + "Você não faz mais parte deste grupo." (`onSurfaceVariant`); sem "Sair do grupo" (P-GRP-D5).

### 26.6 Sair do grupo

<img src="images/grp04-leave-confirm-light.png" width="200"> <img src="images/grp04-leave-confirm-dark.png" width="200"> <img src="images/grp04-leave-last-admin-light.png" width="200"> <img src="images/grp04-leave-last-member-light.png" width="200"> <img src="images/grp04-after-leave-light.png" width="200"> <img src="images/grp04-after-leave-dark.png" width="200">

- Pelo "Mais opções" do chat ou por Dados do grupo → `Alert` (P-GRP-D6):

  | Caso | Título | Mensagem |
  |---|---|---|
  | Membro, ou administrador com outro administrador ativo | "Sair do grupo {nome}?" | "Você deixará de receber as mensagens deste grupo." |
  | Último administrador, com outros membros | idem | "Você deixará de receber as mensagens deste grupo. {membro mais antigo} passará a ser administrador." |
  | Último membro | idem | "Você é o último membro. O grupo será encerrado." |

  Botões "Cancelar" e "Sair" (destrutivo). O caso é calculado ao abrir o `Alert`.
- **Depois de confirmar:** sem conexão no toque → "Sem conexão com a internet." e nada muda. Sucesso → volta ao chat (se veio de Dados do grupo, Dados do grupo fecha), que fica somente leitura (§25.4) com "Você saiu", sem o subtítulo de membros, e o Snackbar "Você saiu do grupo.". Falha → "Não foi possível sair do grupo. Tente de novo.".
- O item continua em Conversas (histórico somente leitura, BR-GRP-011) até "Apagar conversa".
- O novo administrador escolhido automaticamente não gera mensagem própria (só "{nome} saiu", W23).

### 26.7 Nome copiado nos grupos (BR-PRF-006)

- Editar perfil não muda visualmente: salvar o nome atualiza também a cópia em cada grupo ativo, na mesma gravação. As mensagens e o tempo de "Salvando…" seguem o §13.

### 26.8 Contraste (só pares existentes, README §4)

| Uso | Par | Claro | Escuro |
|---|---|---|---|
| Ajuda, contador, "Membros: n" | `onSurfaceVariant` / `background` | 5,92 | 10,69 |
| "Administrador" | `primary` / `surface` | 6,19 | 7,60 |
| "Sair do grupo" | `error` / `surface` | 5,80 | 10,03 |
| Caixa marcada (ícone) | `onPrimary` / `primary` | 6,19 | 7,34 |
| Caixa vazia (componente) | `outline` / `surface` | 4,47 | 5,16 |
| Chip | `onSurface` / `surfaceVariant` | 14,67 | 11,52 |

## 27. Editar mensagem (MSG, STEP-MSG-02)

> 2026-12-26. Revisão do §24.1 e §24.2 para o passo, agora valendo também para grupos (o STEP-GRP-03 já existe). Requisitos: FR-MSG-002, BR-MSG-001, BR-MSG-002, BR-MSG-006, BR-MSG-007, S-MSG-3, L-MSG-1 e §9 de [message-and-conversation-management](../../requirements/message-and-conversation-management/README.md). Decisão D51. Nenhum token novo. Pergunta P-MSG-D2.

<img src="images/msg02-group-menu-light.png" width="200"> <img src="images/msg02-group-menu-dark.png" width="200"> <img src="images/msg02-group-edit-light.png" width="200"> <img src="images/msg02-group-edit-dark.png" width="200">

<img src="images/msg02-group-edited-light.png" width="200"> <img src="images/msg02-group-edited-dark.png" width="200"> <img src="images/msg02-expired-light.png" width="200"> <img src="images/msg02-offline-light.png" width="200"> <img src="images/msg02-readonly-menu-light.png" width="200">

Imagens do 1:1: §24.1 e §24.2 (`msg-menu-*`, `msg-edit-*`, `msg-edited-light`).

- **Vale o §24.2 inteiro** (faixa `EditingBar`, campo preenchido, "Salvar edição" com `checkmark`, desabilitado com texto vazio ou igual, contador 900/1000, "(editada)" antes da hora, sair sem perguntar, anúncio "Editando mensagem."). Este § só acrescenta o que faltava.
- **Quando "Editar" aparece** (calculado ao abrir o menu): minha mensagem, tipo texto, enviada (não "enviando" nem "falhou"), há menos de 15 min, e a conversa **não está somente leitura** (1:1 com contato removido ou bloqueio; grupo de que saí ou fui removido; P-MSG-D2). Imagem, legenda e mensagem de sistema nunca.
- **Em grupo:** igual ao 1:1. O balão editado continua sem `SenderLabel` (é meu); os outros membros veem "(editada)" no meu balão e a prévia em Conversas muda para "{primeiro nome}: {texto novo}" sem mudar ordem nem contador.
- **Prazo:** conferido ao abrir o menu, ao tocar "Editar" e ao salvar. Vencido em qualquer um → Snackbar "O prazo para esta ação expirou." (`time-outline`) e, se estava editando, sai da edição (o rascunho anterior volta ao campo). Não há contagem regressiva na tela.
- **Sem conexão ao salvar:** Snackbar "Sem conexão com a internet." acima da faixa de edição; continua editando (S-MSG-3). Conexão que cai depois do toque: o balão já mostra o texto novo; aos 10 s, "Sem conexão com a internet."; a gravação vai quando a conexão volta (L-MSG-1).
- **Edição otimista e recusa depois** (Q-DM-9 = A): o balão mostra o texto novo na hora; se o servidor recusar depois (prazo vencido no servidor ou outra causa), o balão volta ao texto original e aparece "O prazo para esta ação expirou.".
- **A conversa fica somente leitura durante a edição** (fui removido, contato removido, bloqueio): a edição é encerrada sem gravar, o composer vira o `ReadOnlyNotice` (anunciado) e nada mais é mostrado.
- **Leitor de tela:** "Editar" nas `accessibilityActions` do balão só quando o item aparece no menu. Rótulo do balão editado termina com ", editada" antes do status.
- **Fonte grande:** `EditingBar` com o texto original em 1 linha com "…"; o campo cresce até 5 linhas (como no envio).
- **Contraste:** pares do §24.7 e README §4; "(editada)" usa a mesma cor da hora (4,89 / 6,39 nas minhas).

## 28. Digitando (PRS, STEP-PRS-02)

> 2026-12-26. Revisão do §23.3 para o passo, agora com grupos. Requisitos: FR-PRS-002, BR-PRS-003, BR-PRS-005, BR-PRS-007, S-PRS-3, S-PRS-4 e §9 de [presence-and-read-receipts](../../requirements/presence-and-read-receipts/README.md). Decisão D52. Nenhum token novo. Pergunta P-PRS-D3.

<img src="images/prs02-group-one-light.png" width="200"> <img src="images/prs02-group-one-dark.png" width="200"> <img src="images/prs02-group-two-long-light.png" width="200"> <img src="images/prs02-group-three-light.png" width="200"> <img src="images/prs02-group-three-dark.png" width="200">

<img src="images/prs02-list-group-light.png" width="200"> <img src="images/prs02-list-group-dark.png" width="200">

Imagens do 1:1: §23.3 (`prs-typing-*`).

- **Vale o §23.3 inteiro** (cor `primary`, `caption`, 1 linha com "…", sem animação de pontos, sem anúncio). Este § fecha os detalhes do passo.
- **Textos:** 1:1 "digitando…"; grupo "{nome} está digitando…", "{nome1} e {nome2} estão digitando…" (ordem em que começaram), "{n} pessoas estão digitando…" (3 ou mais). `{nome}` = **nome completo** do §25.1 (com a reserva "Membro do grupo"), o mesmo das mensagens (BR-PRS-007). Eu não conto, nem de outro aparelho meu.
- **Onde:** no cabeçalho do chat, no lugar do subtítulo ("online"/"visto por último" no 1:1, "{n} membros" no grupo), voltando a ele quando ninguém mais digita; em Conversas, no lugar da prévia (e em Arquivadas para as arquivadas). O badge, a data e o negrito não mudam.
- **Quando não aparece:** conversa 1:1 somente leitura ou com bloqueio (a regra não permite gravar; um registro antigo é ignorado); grupo de que saí ou fui removido; sem conexão (o dado não é confiável, como a presença); registro com mais de 5 s.
- **Em grupo, quem eu bloqueei** aparece normalmente (S-PRS-4), como as mensagens dele.
- **Mudanças** (alguém começa, para, envia, sai): o texto troca na hora, sem transição.
- **Quem digita** (eu): sinal enviado no máximo a cada 3 s enquanto o campo muda de conteúdo e tem texto; apagado ao enviar, ao esvaziar o campo, ao sair do chat e ao ir para o segundo plano. Durante a edição de uma mensagem (§27), **não** envia "digitando" (P-PRS-D3).
- **Leitor de tela:** não anuncia. Cabeçalho: "{nome}, digitando" (1:1) / "{grupo}, grupo, Bruno Lima está digitando" (grupo, no lugar de "{n} membros"). Lista: a prévia falada vira o mesmo texto.
- **Fonte grande:** subtítulo limitado a 1,15× (§10); com dois nomes longos corta no fim com "…".
- **Contraste:** `primary` / `surface` 6,19 (claro) e 7,60 (escuro).

## 29. Administrar o grupo (GRP, STEP-GRP-05)

> 2026-12-26 (onda 16). Completa o §26.5 para administradores e substitui o resumo do §18 nessas partes. Requisitos: FR-GRP-002, FR-GRP-006, FR-GRP-007, BR-GRP-001, BR-GRP-003, BR-GRP-004, BR-GRP-006, BR-GRP-008, BR-GRP-012, BR-GRP-013, BR-GRP-014, S-GRP-1, §3 e §9 de [group-chats](../../requirements/group-chats/README.md). Decisões D53 a D55. Nenhum token novo. Perguntas P-GRP-D8 e P-GRP-D9 ([README §10](README.md#10-pendências-e-perguntas)); o design segue a opção recomendada de cada uma.

### 29.1 Dados do grupo: o que muda para administradores

<img src="images/grp05-info-admin-light.png" width="200"> <img src="images/grp05-info-admin-dark.png" width="200"> <img src="images/grp05-info-member-light.png" width="200">

- **Quem é administrador** (o meu `chatMembers/{g}/{eu}.role === 'admin'`, ao vivo) vê três coisas a mais; quem não é vê a tela do §26.5 sem mudança (FR-GRP-006, FR-GRP-007: nada de administração aparece).
  1. **Renomear:** no topo, o nome do grupo ganha à direita um `IconButton` `create-outline` (`primary`, ícone 20, área de toque 48). Nome + ícone formam **um único botão** (leitor: "Renomear grupo, {nome}", dica "Abre a edição do nome."). Abre Renomear grupo (§29.4).
  2. **"Adicionar membros":** primeira linha do grupo "MEMBROS ({n})", `SettingsRow` com `person-add-outline` e texto em `primary` (ação, não navegação a um dado), sem chevron. Abre Adicionar membros (§29.5).
  3. **Toque nos membros:** toda linha de outro membro fica tocável, com `chevron-forward` (`outline`), e abre a folha de ações do membro (§29.2). A minha linha ("Você") continua sem toque (sair é pelo "Sair do grupo").
- Lista, ordem ("Você" primeiro, depois alfabética), rótulo "Administrador", "Sair do grupo" e estados (carregando, erro, sem conexão, quem saiu) continuam como no §26.5.
- **Ao vivo:** se eu for promovido com a tela aberta, os três itens aparecem sem recarregar e sem aviso (a mensagem de sistema fica no chat). Se eu for removido, a tela passa na hora à variante de quem saiu (§26.5) e qualquer folha ou `Alert` aberto fecha.

### 29.2 Folha de ações do membro

<img src="images/grp05-member-sheet-light.png" width="200"> <img src="images/grp05-member-sheet-dark.png" width="200"> <img src="images/grp05-member-sheet-noncontact-light.png" width="200"> <img src="images/grp05-member-sheet-admin-light.png" width="200">

- `ActionSheet` com título = nome do membro (o mesmo do §25.1). Itens, nesta ordem, cada um só quando vale (calculado ao abrir):

  | Item | Ícone | Aparece quando |
  |---|---|---|
  | Ver perfil | `person-outline` | o membro é meu contato (como no §26.5) |
  | Tornar administrador | `shield-checkmark-outline` | o membro está ativo e **não** é administrador (BR-GRP-012) |
  | Remover do grupo | `person-remove-outline`, destrutivo | sempre (administradores também podem ser removidos, §9) |

- Não existe "Remover como administrador" nem "Deixar de ser administrador" (BR-GRP-012).
- **Leitor de tela:** a linha é um botão "{nome}" / "{nome}, administrador", dica "Abre as opções do membro.", e tem `accessibilityActions` com os mesmos itens (como o menu da mensagem, §24.1).

### 29.3 Tornar administrador e remover

<img src="images/grp05-promote-confirm-light.png" width="200"> <img src="images/grp05-promote-confirm-dark.png" width="200"> <img src="images/grp05-promoted-light.png" width="200"> <img src="images/grp05-remove-confirm-light.png" width="200"> <img src="images/grp05-remove-confirm-dark.png" width="200"> <img src="images/grp05-removed-light.png" width="200">

<img src="images/grp05-not-admin-light.png" width="200"> <img src="images/grp05-action-error-light.png" width="200"> <img src="images/grp05-offline-light.png" width="200">

- **Tornar administrador → `Alert`** (P-GRP-D8 = A, recomendada; a ação não pode ser desfeita, BR-GRP-012):
  - título "Tornar {nome} administrador?";
  - mensagem "{nome} poderá adicionar e remover membros, renomear o grupo e tornar outros administradores. Isso não pode ser desfeito.";
  - botões "Cancelar" e "Tornar administrador" (estilo padrão, **não** destrutivo).
- **Remover do grupo → `Alert`** (BR-DSG-004):
  - título "Remover {nome} do grupo?";
  - mensagem "{nome} deixará de receber as mensagens deste grupo.";
  - botões "Cancelar" e "Remover" (destrutivo).
- **Depois de confirmar** (vale para as duas ações; conexão conferida no toque, como no resto do app):

  | Caso | Comportamento |
  |---|---|
  | Sem conexão no toque | Nada muda; Snackbar "Sem conexão com a internet." (`cloud-offline-outline`). |
  | Gravando | Sem spinner na tela (a gravação é curta); a linha não muda até a resposta. Novos toques na mesma linha são ignorados até lá. |
  | Sucesso, promover | A linha ganha "Administrador"; Snackbar "{nome} agora é administrador." (`checkmark-circle-outline`). Todos veem no chat "{ator} tornou {nome} administrador" (BR-GRP-004, FR-GRP-007). |
  | Sucesso, remover | A linha sai, "{n} membros" e "MEMBROS ({n})" diminuem; Snackbar "Membro removido.". Todos veem "{ator} removeu {nome}". O removido fica com o chat somente leitura na hora (§25.4). |
  | O membro já saiu, foi removido ou já foi promovido por outro administrador | Sem efeito e sem erro; a lista se atualiza (S-GRP-1; para remover, mesmo padrão, ver suposições no README §10). |
  | Deixei de ser administrador antes (fui removido por outro administrador) | Nada muda; Snackbar "Você não é mais administrador." (`alert-circle-outline`) e a tela passa à variante de quem saiu (§9, FR-GRP-007). |
  | Recusa ou 10 s sem resposta | Snackbar "Não foi possível tornar {nome} administrador. Tente de novo." / "Não foi possível remover o membro. Tente de novo.". |

- **Grupo com 3 membros:** remover continua permitido (P-GRP-D9 = A, recomendada, igual a sair); o grupo fica com 2.
- O membro promovido **não** recebe aviso no app (BR-PSH-005: só quando me adicionam); ele vê a mensagem de sistema "{ator} tornou você administrador" e, se abrir Dados do grupo, os itens de administrador.

### 29.4 Renomear grupo

<img src="images/grp05-rename-light.png" width="200"> <img src="images/grp05-rename-dark.png" width="200"> <img src="images/grp05-rename-changed-light.png" width="200"> <img src="images/grp05-rename-empty-light.png" width="200">

<img src="images/grp05-rename-saving-light.png" width="200"> <img src="images/grp05-rename-error-light.png" width="200"> <img src="images/grp05-rename-offline-light.png" width="200"> <img src="images/grp05-rename-discard-light.png" width="200"> <img src="images/grp05-renamed-light.png" width="200">

- **Rota de pilha** "Renomear grupo" (`FormScreen`), mesma estrutura do passo 2 do Novo grupo (§26.3) com a regra de "Salvar" do Editar perfil (§13.3):
  - `Avatar xl` decorativo, cor do `chatId`, com as iniciais do nome digitado (campo vazio: `people-outline`);
  - `TextField` "Nome do grupo", preenchido com o nome atual, **com foco e teclado ao abrir** (a tela só serve para isso), cursor no fim, `maxLength` 60, contador "{n}/60" (sem os espaços das pontas), `autoCapitalize="sentences"`, `returnKeyType="done"`;
  - `InlineMessage` de erro (só quando houver erro de gravação);
  - `Button filled` "Salvar" (`loadingTitle` "Salvando…").
- **"Salvar" desabilitado** quando o texto sem espaços nas pontas é igual ao nome atual (FR-GRP-006), com o texto "Altere o nome para salvar." abaixo do botão e a mesma frase como `accessibilityHint` (D26). O "nome atual" é o ao vivo: se outro administrador renomear enquanto edito, o campo não é sobrescrito e a comparação passa a usar o nome novo.
- **Validação ao tocar** (D12): vazio ou só espaços → erro no campo "Digite o nome do grupo." (o mesmo da criação), foco volta ao campo. Mais de 60 não acontece (o campo corta; colar texto longo corta em 60).
- **Salvar:**

  | Caso | Comportamento |
  |---|---|
  | Sem conexão no toque | Snackbar "Sem conexão com a internet."; continua na tela com o texto. |
  | Salvando | Botão com spinner e "Salvando…"; campo e voltar bloqueados (`usePreventRemove`, sem diálogo). |
  | Sucesso | Volta a Dados do grupo, que já mostra o nome novo, e mostra o Snackbar "Nome do grupo atualizado.". Cabeçalho do chat e Conversas mudam para todos; o chat mostra "{ator} renomeou o grupo para "{nome}"" (BR-GRP-004, BR-GRP-008). |
  | Recusa ou 10 s sem resposta | `InlineMessage` "Não foi possível renomear o grupo. Tente de novo."; o texto continua. |
  | Deixei de ser administrador | Volta a Dados do grupo (variante de quem saiu) com o Snackbar "Você não é mais administrador.". |

- **Sair sem salvar** com alteração (voltar, gesto, botão do Android): `Alert` "Descartar alterações?", mensagem "O novo nome não será salvo.", botões "Continuar editando" e "Descartar" (destrutivo), igual ao Editar perfil (§13.6). Sem alteração, sai sem perguntar.
- **Leitor de tela:** ordem título → campo (contador no `accessibilityHint`) → erro → "Salvar" (estado e dica). Erro anunciado (`accessibilityLiveRegion="polite"`).

### 29.5 Adicionar membros

<img src="images/grp05-add-light.png" width="200"> <img src="images/grp05-add-dark.png" width="200"> <img src="images/grp05-add-empty-selection-light.png" width="200"> <img src="images/grp05-add-limit-light.png" width="200">

<img src="images/grp05-adding-light.png" width="200"> <img src="images/grp05-add-none-light.png" width="200"> <img src="images/grp05-added-light.png" width="200"> <img src="images/grp05-full-light.png" width="200">

- **Grupo cheio:** com 20 membros ativos, tocar em "Adicionar membros" não abre a tela; Snackbar "Um grupo pode ter no máximo 20 membros." (BR-GRP-001). A linha continua visível (desabilitar não explicaria o motivo).
- **Rota de pilha** "Adicionar membros", igual ao passo 1 do Novo grupo (§26.2) com estas diferenças:
  - à direita do cabeçalho, `Button text sm` **"Adicionar"**, desabilitado com 0 escolhidos (dica "Escolha pelo menos 1 contato.");
  - ajuda: "Escolha quem adicionar." (0) ou "{n} de {k} selecionados", com **k = 20 − membros ativos** (ex.: 4 membros → "1 de 16 selecionados");
  - abaixo da ajuda, fixo, `caption` `onSurfaceVariant`: "Os novos membros verão só as mensagens a partir da entrada." (BR-GRP-003; vale também para quem volta, BR-GRP-013);
  - lista: meus contatos que **não** são membros ativos (quem saiu ou foi removido aparece e pode ser readmitido); bloqueados nos dois sentidos não são contatos e não aparecem (BR-GRP-002, BR-GRP-006).
- **Limite:** com k escolhidos, tocar em mais um não marca; Snackbar "Um grupo pode ter no máximo 20 membros.".
- **Estados:** carregando (`SkeletonList`, "Adicionar" desabilitado); **nenhum contato para adicionar** (busca e ajuda escondidas; `EmptyState` `people-outline`, "Nenhum contato para adicionar", "Só aparecem aqui seus contatos que ainda não estão no grupo." e `Button filled` "Adicionar contato"); busca sem resultado e erro como no §26.2; sem conexão: `ConnectionBanner` e a seleção funciona.
- **Adicionar:**

  | Caso | Comportamento |
  |---|---|
  | Sem conexão no toque | Snackbar "Sem conexão com a internet."; seleção mantida. |
  | Gravando | "Adicionar" vira spinner (rótulo acessível "Adicionando…"), lista e voltar bloqueados. |
  | Sucesso | Volta a Dados do grupo com os novos membros na lista; Snackbar "Membro adicionado." (1) ou "{n} membros adicionados.". No chat, uma mensagem "{ator} adicionou {nome}" por pessoa (BR-GRP-004); quem foi adicionado recebe o aviso do app (BR-PSH-005, §25.7). |
  | Alguém escolhido já virou membro nesse meio-tempo | Sem efeito para essa pessoa, sem erro (§9). |
  | Deixei de ser administrador | Volta a Dados do grupo (variante de quem saiu) com "Você não é mais administrador.". |
  | Recusa ou 10 s sem resposta | Snackbar "Não foi possível adicionar os membros. Tente de novo."; seleção mantida. |

- **Voltar com seleção:** sai sem perguntar (D49).
- **Leitor de tela:** como o §26.2 (linha = caixa de seleção; a ajuda é anunciada ao mudar).

### 29.6 Mensagens de sistema e Conversas

<img src="images/grp05-chat-system-light.png" width="200"> <img src="images/grp05-chat-system-dark.png" width="200"> <img src="images/grp05-chat-promoted-me-light.png" width="200"> <img src="images/grp05-list-renamed-light.png" width="200"> <img src="images/grp05-a11y-light.png" width="200">

- Os textos já existem (`systemMessageText`, STEP-GRP-03), com "Você"/"você" quando sou o ator ou o alvo (BR-GRP-004): "Você adicionou Fernanda Alves", "Ana Souza tornou você administrador", "Você removeu Diego Rocha", "Você renomeou o grupo para "Equipe TCC 2027"". `SystemMessage` sem mudança (D44): centralizada, sem balão, menu só com "Apagar para mim" (BR-MSG-007).
- **Conversas:** a prévia é o mesmo texto, sem prefixo (BR-GRP-014); o nome e as iniciais do grupo mudam ao renomear.

### 29.7 Contraste (só pares existentes, README §4)

| Uso | Par | Claro | Escuro |
|---|---|---|---|
| "Adicionar membros", ícone de renomear | `primary` / `surface` (e `background`, ícone 3:1) | 6,19 | 7,60 |
| "Administrador" | `primary` / `surface` | 6,19 | 7,60 |
| "Remover do grupo", "Remover", "Descartar" | `error` / `surface` | 5,80 | 10,03 |
| Ajuda e aviso fixo em Adicionar membros | `onSurfaceVariant` / `surface` | 6,38 | 9,81 |
| "Altere o nome para salvar.", contador | `onSurfaceVariant` / `background` | 5,92 | 10,69 |
| Chevron (componente) | `outline` / `surface` | 4,47 | 5,16 |

## 30. Apagar para todos (MSG, STEP-MSG-03)

> 2026-12-26 (onda 16). Fecha o §24.1 (variante "para todos") e o §24.3 ("Mensagem apagada") para o passo, valendo para o 1:1 e para o grupo. Requisitos: FR-MSG-003, FR-MSG-004, BR-MSG-003, BR-MSG-006, BR-MSG-007, BR-MSG-009, BR-MSG-013, S-MSG-3, S-MSG-4, §9 de [message-and-conversation-management](../../requirements/message-and-conversation-management/README.md) e BR-ATT-004. Decisão D56. Nenhum token novo. Pergunta P-MSG-D3.

<img src="images/msg03-group-menu-light.png" width="200"> <img src="images/msg03-group-menu-dark.png" width="200"> <img src="images/msg03-confirm-light.png" width="200"> <img src="images/msg03-confirm-dark.png" width="200">

<img src="images/msg03-deleted-group-light.png" width="200"> <img src="images/msg03-deleted-group-dark.png" width="200"> <img src="images/msg03-deleted-image-light.png" width="200"> <img src="images/msg03-deleted-menu-light.png" width="200">

<img src="images/msg03-readonly-confirm-light.png" width="200"> <img src="images/msg03-expired-light.png" width="200"> <img src="images/msg03-offline-light.png" width="200"> <img src="images/msg03-list-light.png" width="200"> <img src="images/msg03-list-dark.png" width="200"> <img src="images/msg03-a11y-light.png" width="200">

Imagens do 1:1: §24.1 (`msg-delete-*`) e §24.3 (`msg-deleted-*`, `msg-preview-empty-light`).

### 30.1 Menu e confirmação

- O menu da mensagem **não ganha item novo**: continua "Copiar", "Editar", "Apagar" (§24.1, §27). A escolha "para quem" fica no `Alert` (D41).
- **Qual `Alert` abre ao tocar "Apagar"** (calculado ao abrir o menu e conferido de novo ao tocar):

  | Mensagem | `Alert` |
  |---|---|
  | **Minha**, texto ou imagem (com ou sem legenda), enviada (não "enviando" nem "falhou"), há **menos de 60 min**, conversa **não** somente leitura | "Apagar mensagem?" / "Escolha para quem apagar." / "Apagar para todos" (destrutivo), "Apagar para mim" (destrutivo), "Cancelar" (botões empilhados) |
  | Do outro; minha com 60 min ou mais; minha em conversa somente leitura (BR-MSG-013); mensagem de sistema (BR-MSG-007, menu com um item só, "Apagar para mim"); "Mensagem apagada" | "Apagar mensagem?" / "Ela será apagada só para você." / "Cancelar", "Apagar" (destrutivo) |

- "Enviando" não tem menu; "falhou" continua com a folha do DLV ("Tentar de novo", "Apagar" local).

### 30.2 Depois de "Apagar para todos"

| Caso | Comportamento |
|---|---|
| Sem conexão no toque | Nada muda; Snackbar "Sem conexão com a internet." (S-MSG-3). |
| Prazo vencido no toque (conferido no app) | Nada é gravado; Snackbar "O prazo para esta ação expirou." (`time-outline`). Para apagar só para mim, abrir o menu de novo. |
| Com conexão | O balão vira **na hora** "Mensagem apagada" (§30.3). Sem Snackbar de sucesso. |
| A conexão cai depois do toque | P-MSG-D3 = A (recomendada, igual à edição, Q-DM-9): o balão continua "Mensagem apagada"; aos 10 s, "Sem conexão com a internet."; a gravação vai quando a conexão voltar. |
| Servidor recusa depois | O balão volta ao conteúdo original. Snackbar "O prazo para esta ação expirou." se já passaram os 60 min pelo horário do servidor; senão "Não foi possível apagar a mensagem. Tente de novo." (mesmo critério da S-MSG-12). |
| Eu estava editando essa mensagem em outro aparelho / ela é apagada enquanto a edito | A edição termina sem gravar e o rascunho anterior volta ao campo; sem Snackbar. |

### 30.3 "Mensagem apagada" (todos os participantes)

- **Balão:** como o §24.3: mesmo lado e cores do autor, largura do conteúdo, `ban-outline` (`iconSize.sm`) + "Mensagem apagada" em `body` itálico, cor `on*Muted`; hora na meta; **sem** status (✓/✓✓), sem "(editada)", sem legenda.
- **Imagem:** vira o mesmo balão de texto (sem miniatura, sem moldura de imagem); a imagem sai do cache da sessão. Quem estava com ela em tela cheia: o visualizador fecha e anuncia "A imagem foi apagada." (S-MSG-4).
- **Grupo:** o balão de outro membro mantém `SenderLabel` e avatar, como qualquer mensagem dele (o agrupamento não muda). O meu não tem nome (é meu).
- **Menu do balão apagado:** só "Apagar" → `Alert` "só para mim".
- **Busca:** a mensagem apagada deixa de ser encontrada (o texto saiu do banco e da memória da busca).
- **Sem anúncio** para quem está com o chat aberto (o rótulo do balão muda).

### 30.4 Aba Conversas (e Arquivadas)

- Se a mensagem apagada era a última: prévia `ban-outline` (16) + "Mensagem apagada" em itálico, `onSurfaceVariant`, **sem** "Você:" e **sem** o nome do autor, no 1:1 e no grupo (D56). Com não lidas, segue o estilo de não lida (negrito do nome, badge).
- **Exceção BR-MSG-009:** quem já tinha apagado essa mensagem para si continua com a prévia vazia (altura reservada, §24.4).
- Data, ordem e contador de não lidas **não mudam** (ver suposição no README §10).

### 30.5 Leitor de tela

- Rótulo do balão apagado: "{autor}, {hora}: Mensagem apagada." ("Você, 10:22: Mensagem apagada."). `accessibilityActions`: só "Apagar".
- Na lista: a prévia falada é "Mensagem apagada".

### 30.6 Contraste (pares do §24.7)

| Par | Claro | Escuro |
|---|---|---|
| "Mensagem apagada" `onBubbleMineMuted` / `bubbleMine` | 4,89 | 6,39 |
| "Mensagem apagada" `onBubbleTheirsMuted` / `bubbleTheirs` | 5,47 | 7,70 |
| Prévia `onSurfaceVariant` / `surface` | 6,38 | 9,81 |
| Botões destrutivos do `Alert` (nativo; cor do sistema). Referência do app: `error` / `surface` | 5,80 | 10,03 |

## 31. Confirmação de leitura (PRS, STEP-PRS-03)

> 2026-12-26 (onda 16). Fecha o §23.4 (✓✓) e a segunda opção do §23.2 para o passo, com grupos. Requisitos: FR-PRS-003, FR-PRS-004, BR-PRS-004, BR-PRS-005, BR-PRS-006, BR-PRS-008, BR-PRS-010, S-PRS-2, S-PRS-5, §11 de [presence-and-read-receipts](../../requirements/presence-and-read-receipts/README.md). Decisão D57. Token já existente em `tokens/theme.ts`: `readReceipt` (falta levar para o tema do app). Pergunta P-PRS-D4.

<img src="images/prs03-group-light.png" width="200"> <img src="images/prs03-group-dark.png" width="200"> <img src="images/prs03-group-off-light.png" width="200"> <img src="images/prs03-privacy-off-light.png" width="200"> <img src="images/prs03-privacy-off-dark.png" width="200"> <img src="images/prs03-a11y-light.png" width="200">

Imagens do 1:1 e da opção ligada: §23.4 (`prs-read-*`) e §23.2 (`prs-privacy-*-prs03`).

### 31.1 Os ícones (mesma linguagem do DLV)

- O status das minhas mensagens continua no `BubbleMeta`, depois da hora, com o mesmo tamanho (`iconSize.sm − 2`). Só entra um estado:

  | Estado | Ícone | Cor | Rótulo acessível |
  |---|---|---|---|
  | enviando (DLV) | `time-outline` | `onBubbleMineMuted` | como hoje (DLV) |
  | enviada (DLV) | `checkmark` (✓) | `onBubbleMineMuted` | "Enviada." (§11 dos requisitos) |
  | **lida (novo)** | `checkmark-done` (✓✓) | **`readReceipt`** | "Lida." |
  | falhou (DLV) | `alert-circle-outline` + linha de falha | como hoje | como hoje |

- A forma (um ou dois traços) diferencia sem depender da cor; a cor só reforça. Na imagem sem legenda, o ✓✓ fica na pílula da hora (§17).
- ✓ → ✓✓ troca sem animação e sem anúncio. Nunca volta de ✓✓ para ✓, **exceto** quando a confirmação deixa de poder ser vista (alguém desliga a opção, §31.3).
- "Mensagem apagada" não tem status (§30.3). Editar não muda o status (conta o `createdAt`).

### 31.2 Quando aparece ✓✓

- **1:1:** `lastReadAt` do outro ≥ `createdAt` da mensagem (BR-PRS-004).
- **Grupo:** quando **todos os membros que contam** leram (BR-PRS-008): ativos agora, exceto eu, com `joinedAt` ≤ `createdAt`. Quem entrou depois, saiu, foi removido ou foi readmitido depois não conta; se ninguém conta, fica ✓ (S-PRS-5). Não há "lida por alguns" nem lista de quem leu (fora do escopo).
- **Enquanto os `chatReads` carregam ou se a leitura falhar:** ✓ (sem spinner, sem erro na tela).
- **Conversas:** sem ✓/✓✓ na prévia (§23.4).

### 31.3 Privacidade

- Aba Conta → Privacidade → "Confirmações de leitura" (`SettingsSwitchRow`, `checkmark-done-outline`, ligado por padrão), com todos os estados do §23.2 (carregando, salvando não otimista, sem conexão, recusa, 10 s, erro ao ler) e o mesmo rodapé "Se você desligar, também não verá essas informações dos seus contatos." (BR-PRS-005, BR-PRS-010).
- **Desliguei:** todas as minhas mensagens, em todas as conversas, passam a mostrar ✓ (recíproco), na hora.
- **O outro desligou (1:1):** ✓ sempre, sem indicar por quê (não revelar a escolha do outro).
- **Grupo:** se **qualquer** membro desligou, todas as minhas mensagens do grupo ficam com ✓ (BR-PRS-006); nada na tela diz quem desligou.

### 31.4 Conversa somente leitura

- P-PRS-D4 = B (recomendada): em conversa somente leitura (contato removido, bloqueio, grupo de que saí ou fui removido), as minhas mensagens mostram só ✓ (o app não abre os listeners de `chatReads`), como a presença e o "digitando" (§23.1, §28).

### 31.5 Leitor de tela

- O status é a última parte do rótulo do balão: "Você, 10:22: Eu fico com a conclusão. Lida." / "… Enviada.". Em grupo, "Lida." quer dizer lida por todos que contam (o texto do requisito, §11, é só "lida").

### 31.6 Contraste (pares do §24.7)

| Par | Claro | Escuro |
|---|---|---|
| ✓✓ `readReceipt` / `bubbleMine` (ícone, 3:1) | 4,50 | 5,88 |
| ✓✓ `readReceipt` / pílula da hora da imagem, pior caso | 3,45 | 3,45 |
| ✓ `onBubbleMineMuted` / `bubbleMine` | 4,89 | 6,39 |
| Trilho do `Switch` desligado `outline` / `surface` | 4,47 | 5,16 |
