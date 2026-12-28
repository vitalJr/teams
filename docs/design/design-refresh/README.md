# Prosa: renovação de design (design-refresh)

> Responsável: `ui-designer-senior`. Atualizado em 2026-12-17 (bloquear e desbloquear, STEP-CON-02: §3.15; variações do aviso de somente leitura, STEP-CON-03: §3.16; aviso "Confirme seu e-mail" revisado, STEP-ACS-02: §3.8; Trocar senha revisada, STEP-ACS-03: §3.9; Editar perfil só com o nome e nome do perfil público nas telas, STEP-PRF-01: §3.9; foto compacta, STEP-PRF-02, 2026-12-18: §3.9; Perfil do contato, STEP-PRF-03, 2026-12-18: §3.9; perfil aberto a partir de um pedido, STEP-PRF-04, 2026-12-18: §3.4 e §3.9; receber e ver imagens, STEP-ATT-01, 2026-12-18: §3.11; avisos dentro do app revisados, STEP-PSH-01, 2026-12-21: §3.13; presença, digitando e leitura (PRS) e menu da mensagem, edição, apagar e arquivadas (MSG), 2026-12-21: §3.17 e §3.18; chat do grupo e grupos em Conversas, STEP-GRP-03, 2026-12-25: §3.19; onda 15, 2026-12-26: criar grupo, Dados do grupo e sair (STEP-GRP-04) §3.20, editar mensagem (STEP-MSG-02) §3.21, digitando (STEP-PRS-02) §3.22; onda 16, 2026-12-26: administrar o grupo (STEP-GRP-05) §3.23, apagar para todos (STEP-MSG-03) §3.24, confirmação de leitura (STEP-PRS-03) §3.25; fase 4, 2026-12-27: exclusão de conta e baixar meus dados (STEP-DSG-11 em STEP-DEL-01 a 03) §3.10). Rodada 3 (2026-12-11): tela "Complete seu cadastro", STEP-SEC-02. Rodada 2 (2026-12-10): REQ, CON e ACS resolvidos; perfil, conta, imagens, grupos e avisos acrescentados.
> Requisitos: [`docs/requirements/design-refresh`](../../requirements/design-refresh/README.md) (DSG), mais as telas de UNR, DLV, HIS, SRC, REQ e ACS.
> Detalhes: [decisões](decisions.md) · [componentes](components.md) · [telas](screens.md) · [tokens (`theme.ts`)](tokens/theme.ts) · [protótipo HTML](prototype/index.html)

## 1. Visão geral

- **Objetivo:** renovar o visual do app de chat 1:1 com um design system próprio, acessível (WCAG 2.2 AA) e com tema claro e escuro, cobrindo as 14 propostas de design aprovadas e as telas das fases 1 e 2 que estão prontas.
- **Usuários:** pessoas que conversam com contatos aceitos por e-mail. O app é um projeto de estudo/portfólio.
- **Plataformas:** iOS e Android pelo Expo Go, só celular em retrato. Fonte do sistema e ícones Ionicons.
- **Nova identidade:** o app passa a se chamar **Prosa**, com logo próprio. O roxo `#5458AF` continua como cor da marca.

## 2. Fluxo

```
Login ─► Criar conta ─► (Home)
  └──► (conta sem perfil) Complete seu cadastro ─► (Home) | Sair ─► Login
  └──► Recuperar senha ─► Login
Home (abas inferiores)
  ├─ Conversas ─► Chat ─► Perfil do contato | Dados do grupo
  │     └─ Dados do grupo (administrador) ─► Renomear grupo · Adicionar membros · membro: Ver perfil · Tornar administrador · Remover do grupo
  │     ├─ [Arquivadas  ②] ─► Arquivadas ─► Chat   (toque longo: Desarquivar · Apagar conversa)
  │     └─ toque longo no item: Arquivar · Apagar conversa; no chat, toque longo na mensagem: Copiar · Editar · Apagar
  │     └─ [Nova conversa] ─► Novo grupo ─► Nome do grupo ─► Chat do grupo
  │                        └► Adicionar contato
  ├─ Contatos  ─► Chat   (toque longo: Ver perfil · Remover · Bloquear)
  Chat (toque no topo ou "…" ─► Ver perfil) e Contatos ─► Perfil do contato ─► Enviar mensagem · Remover · Bloquear
  ├─ Pedidos   Recebidos (Aceitar ─► Snackbar "Conversar") | Enviados (Cancelar)
  │     └─ toque no avatar, nome ou e-mail ─► Perfil (Aceitar · Recusar · Bloquear | Cancelar pedido)
  └─ Conta     ─► Editar perfil · Trocar senha · Usuários bloqueados
                 · Sair (confirmação) · Excluir conta ─► Confirmar ─► Login ("Sua conta foi excluída.")
                                          (sem resposta em 10 s ─► Resultado incerto · falha no fim ─► Exclusão incompleta)
  Aviso "Confirme seu e-mail" em Conversas e Conta (não bloqueia)
  Avisos dentro do app (faixa no topo) ─► Chat ou Pedidos
```

## 3. Telas

A especificação completa de cada tela (layout, componentes, estados e textos) está em [screens.md](screens.md). Abaixo, o resumo.

### 3.1 Login, Criar conta, Recuperar senha

<img src="images/login-light-mobile.png" alt="Login claro" width="200"> <img src="images/login-dark-mobile.png" alt="Login escuro" width="200"> <img src="images/login-light-error.png" alt="Login com erro" width="200"> <img src="images/login-light-loading.png" alt="Login carregando" width="200">

<img src="images/signup-light-mobile.png" alt="Cadastro" width="200"> <img src="images/signup-dark-mobile.png" alt="Cadastro escuro" width="200"> <img src="images/signup-light-error.png" alt="Cadastro com erro" width="200"> <img src="images/forgot-light-mobile.png" alt="Recuperar senha" width="200"> <img src="images/forgot-light-success.png" alt="Recuperar senha, sucesso" width="200"> <img src="images/forgot-dark-success.png" alt="Recuperar senha, sucesso, escuro" width="200">

- **Ação principal:** "Entrar", "Criar conta" ou "Enviar link".
- **Layout:** fundo claro (ou escuro no tema escuro), logo, campos com rótulo visível, senha com "Mostrar senha" e botão principal roxo.
- **Estados:**
  - erro de credencial em banner;
  - erros de validação no próprio campo (borda, ícone e texto);
  - carregamento dentro do botão;
  - sucesso neutro em banner verde.

### 3.2 Conversas

<img src="images/conversations-light-mobile.png" alt="Conversas claro" width="200"> <img src="images/conversations-dark-mobile.png" alt="Conversas escuro" width="200"> <img src="images/conversations-light-loading.png" alt="Carregando" width="200"> <img src="images/conversations-dark-loading.png" alt="Carregando, escuro" width="200">

<img src="images/conversations-light-empty.png" alt="Vazio" width="200"> <img src="images/conversations-light-error-offline.png" alt="Erro e sem conexão" width="200"> <img src="images/conversations-dark-error-offline.png" alt="Erro e sem conexão, escuro" width="200"> <img src="images/conversations-light-search-empty.png" alt="Busca sem resultado" width="200">

- **Ação principal:** abrir uma conversa.
- **Layout:**
  - cabeçalho com título grande, botão "Adicionar contato" e busca;
  - cada item tem avatar de iniciais, nome, data, prévia com "Você:" e contador de não lidas;
  - as não lidas usam negrito + badge, para a cor não ser o único sinal.
- **Estados:** carregando (skeleton), vazio com ação, erro com "Tentar de novo", sem conexão (faixa amarela) e busca sem resultado.

### 3.3 Contatos

<img src="images/contacts-light-mobile.png" alt="Contatos claro" width="200"> <img src="images/contacts-dark-mobile.png" alt="Contatos escuro" width="200"> <img src="images/contacts-light-empty.png" alt="Contatos vazio" width="200">

- Lista em ordem alfabética com busca. O estado vazio leva para "Adicionar contato".

### 3.4 Pedidos

<img src="images/requests-received-light-mobile.png" alt="Recebidos" width="200"> <img src="images/requests-received-dark-mobile.png" alt="Recebidos escuro" width="200"> <img src="images/requests-sent-light-mobile.png" alt="Enviados" width="200">

- **Recebidos:** "Aceitar" e "Recusar" (com confirmação), em botões de 48 de área de toque, numa linha própria (cabe com fonte ampliada).
- **"Mais opções" (…)** num pedido recebido: "Bloquear {nome}".
- **Enviados:** cada pedido tem "Cancelar" (com `Alert`). Um pedido recusado, ou removido porque o destinatário bloqueou o remetente, some de Enviados em silêncio: o contador diminui, sem Snackbar nem aviso (Q-REQ-2 = B, Q-REQ-3 = A, Q-CON-2 = B). O remetente pode reenviar na hora. **[Adiado em 2026-12-14]** Expiração em 30 dias (Q6 = A), no STEP-REQ-02 (backlog).
- **Feedback:** Snackbar ("Agora você e {nome} são contatos." com a ação "Conversar").
- **Ver o perfil de quem pediu** (STEP-PRF-04): tocar na foto, no nome ou no e-mail de um pedido, recebido ou enviado, abre o perfil da pessoa; os botões do item continuam com a própria ação. Para quem usa leitor de tela, o item oferece a ação "Ver perfil". Detalhes: [screens.md §12.11](screens.md#1211-perfil-a-partir-de-um-pedido-step-prf-04-fr-prf-004).

<img src="images/requests-light-profile-tap.png" alt="Toque no pedido recebido abre o perfil" width="200"> <img src="images/requests-sent-dark-profile-tap.png" alt="Toque no pedido enviado, escuro" width="200"> <img src="images/requests-light-view-profile-action.png" alt="Ação Ver perfil no leitor de tela" width="200">

### 3.5 Conta (Minha conta)

<img src="images/account-light-mobile.png" alt="Conta claro" width="200"> <img src="images/account-dark-mobile.png" alt="Conta escuro" width="200"> <img src="images/account-light-unverified.png" alt="Conta com aviso de e-mail" width="200"> <img src="images/account-light-signout-confirm.png" alt="Confirmar saída" width="200"> <img src="images/account-dark-signout-confirm.png" alt="Confirmar saída, escuro" width="200">

- Avatar (foto ou iniciais), nome, e-mail e "Editar perfil".
- Grupos: Conta (Editar perfil, Trocar senha), Privacidade (Usuários bloqueados), Sessão (Sair) e, separado, "Excluir conta".
- Enquanto o e-mail não for confirmado, aparece o aviso "Confirme seu e-mail".

### 3.6 Chat

<img src="images/chat-light-mobile.png" alt="Chat claro" width="200"> <img src="images/chat-dark-mobile.png" alt="Chat escuro" width="200"> <img src="images/chat-light-empty.png" alt="Conversa nova" width="200"> <img src="images/chat-light-failed.png" alt="Envio com falha" width="200">

<img src="images/chat-dark-failed.png" alt="Falha, escuro" width="200"> <img src="images/chat-light-failed-actions.png" alt="Ações da falha" width="200"> <img src="images/chat-light-new-messages.png" alt="Novas mensagens" width="200"> <img src="images/chat-light-counter.png" alt="Contador" width="200">

- **Ação principal:** enviar uma mensagem.
- **Cabeçalho:** avatar + nome.
- **Mensagens:**
  - separadores "Ontem" / "Hoje";
  - agrupamento de mensagens seguidas;
  - hora em todos os balões;
  - status nas minhas (enviando, enviada, não enviada).
- **Lista:** invertida, sem pulos, com "Início da conversa" no topo e "Novas mensagens" quando o usuário está lendo o histórico.
- **Composer:** campo claro em pílula, botão de enviar roxo (desabilitado com o campo vazio) e contador a partir de 900 caracteres.
- **Menu "…":** Ver perfil, Remover contato, Bloquear (com confirmações).
- **Somente leitura:** o composer vira um aviso. "Vocês não são mais contatos." (com "Enviar pedido"), "Você bloqueou {nome}." (com "Desbloquear") ou "Esta conta foi excluída." (o nome vira "Usuário excluído").

<img src="images/chat-light-menu.png" alt="Menu do chat" width="200"> <img src="images/chat-light-readonly.png" alt="Somente leitura" width="200"> <img src="images/chat-dark-readonly.png" alt="Somente leitura, escuro" width="200"> <img src="images/chat-light-blocked.png" alt="Bloqueado por mim" width="200"> <img src="images/chat-light-deleted-user.png" alt="Usuário excluído" width="200">

### 3.7 Adicionar contato

<img src="images/add-contact-light-mobile.png" alt="Adicionar" width="200"> <img src="images/add-contact-dark-mobile.png" alt="Adicionar escuro" width="200"> <img src="images/add-contact-light-error.png" alt="Erro no campo" width="200"> <img src="images/add-contact-light-success.png" alt="Sucesso" width="200"> <img src="images/add-contact-dark-success.png" alt="Sucesso escuro" width="200">

- Texto de orientação, campo de e-mail e "Enviar pedido".
- Erros de regra aparecem no campo. O sucesso aparece num Snackbar, e o campo é limpo para um novo pedido.
- E-mail não cadastrado: "Este usuário não está cadastrado na plataforma." (Q4 = B).
- Sucesso: "Pedido enviado com sucesso! Aguarde até o usuário aceitar.", com a ação "Ver enviados".

### 3.8 Aviso "Confirme seu e-mail" (Q9 = B)

<img src="images/conversations-light-unverified.png" alt="Aviso em Conversas" width="200"> <img src="images/conversations-dark-unverified.png" alt="Aviso, escuro" width="200"> <img src="images/email-notice-light-not-yet.png" alt="Ainda não confirmado" width="200"> <img src="images/email-notice-light-countdown.png" alt="Espera para reenviar" width="200">

- Faixa fixa abaixo do cabeçalho de Conversas e de Conta, com "Já confirmei" e "Reenviar e-mail" (este com espera de 60 s). Não bloqueia nada. Fica acima da busca e empurra a lista, sem cobrir nada. Detalhes: [screens.md §11](screens.md#11-aviso-confirme-seu-e-mail-acs-q9--b-pronto-para-o-step-acs-02).

### 3.9 Perfil do contato, Editar perfil, Trocar senha, Bloqueados

<img src="images/contact-profile-light.png" alt="Perfil do contato" width="200"> <img src="images/contact-profile-dark.png" alt="Perfil do contato, escuro" width="200"> <img src="images/edit-profile-photo-light.png" alt="Editar perfil com foto" width="200"> <img src="images/edit-profile-photo-dark.png" alt="Editar perfil com foto, escuro" width="200">

<img src="images/edit-profile-photo-light-sheet.png" alt="Opções de foto" width="200"> <img src="images/change-password-light.png" alt="Trocar senha" width="200"> <img src="images/change-password-dark.png" alt="Trocar senha, escuro" width="200"> <img src="images/blocked-users-light.png" alt="Usuários bloqueados" width="200">

- **Perfil do contato** (STEP-PRF-03): abre ao tocar no avatar ou no nome no topo do chat, em "Ver perfil" no menu "…" do chat ou no toque longo em Contatos. Mostra a foto (ou as iniciais) ampliada, o nome, o e-mail, o botão "Enviar mensagem" e as ações "Remover contato" e "Bloquear {nome}", com as mesmas confirmações de sempre. Depois de remover ou bloquear, a tela mostra "Vocês não são mais contatos." e uma mensagem confirma a ação. Quem não é mais contato aparece com o nome guardado na conversa e as iniciais, sem ações. Detalhes: [screens.md §12](screens.md#12-perfil-do-contato-prf-fr-prf-003).

<img src="images/contact-profile-light-photo.png" alt="Perfil do contato com foto" width="200"> <img src="images/contact-profile-dark-photo.png" alt="Perfil do contato, escuro" width="200"> <img src="images/contact-profile-light-not-contact.png" alt="Não são mais contatos" width="200"> <img src="images/contact-profile-light-removed.png" alt="Depois de remover" width="200">

<img src="images/chat-light-header-profile-tap.png" alt="Toque no topo do chat" width="200"> <img src="images/chat-light-menu-view-profile.png" alt="Ver perfil no menu do chat" width="200"> <img src="images/contacts-light-sheet-view-profile.png" alt="Ver perfil em Contatos" width="200"> <img src="images/contact-profile-light-block-confirm.png" alt="Confirmar bloqueio" width="200">

- **Perfil a partir de um pedido** (STEP-PRF-04): a mesma tela do perfil do contato, com a foto (ou as iniciais), o nome e o e-mail. Num pedido recebido, "Aceitar" e "Recusar" lado a lado e "Bloquear {nome}" embaixo; num pedido enviado, só "Cancelar pedido". As confirmações e mensagens são as da aba Pedidos. Depois de aceitar, a pessoa fica na tela, que vira o perfil do contato, com "Agora você e {nome} são contatos."; depois de recusar, cancelar ou bloquear, volta para Pedidos com a mensagem da ação. Se o pedido deixar de estar pendente com a tela aberta, ela mostra "Este pedido não está mais pendente.", sem ações, com as iniciais. Detalhes: [screens.md §12.11](screens.md#1211-perfil-a-partir-de-um-pedido-step-prf-04-fr-prf-004).

<img src="images/request-profile-light.png" alt="Perfil de pedido recebido" width="200"> <img src="images/request-profile-dark.png" alt="Perfil de pedido recebido, escuro" width="200"> <img src="images/request-profile-sent-light.png" alt="Perfil de pedido enviado" width="200"> <img src="images/request-profile-light-decline-confirm.png" alt="Confirmar recusa" width="200">

<img src="images/request-profile-light-accepted.png" alt="Depois de aceitar" width="200"> <img src="images/requests-light-declined.png" alt="Volta para Pedidos depois de recusar" width="200"> <img src="images/request-profile-light-not-pending.png" alt="Pedido não está mais pendente" width="200"> <img src="images/request-profile-light-large-font.png" alt="Fonte ampliada" width="200">

- **Editar perfil** (STEP-PRF-01): linha "Editar perfil" no grupo "Conta" (antes de "Trocar senha") e botão "Editar perfil" abaixo do e-mail no topo da aba Conta. A tela tem só o nome: avatar com as iniciais do nome digitado, campo "Nome", e-mail só para leitura e "Salvar", que só fica habilitado quando o nome muda (com o texto "Altere o nome para salvar."). Nome vazio ou com mais de 60 caracteres mostra o erro no campo; os espaços nas pontas são tirados. Sem internet, a mensagem aparece acima do botão. Sucesso: volta para Conta com "Perfil atualizado.". Sair com o nome alterado pergunta "Descartar alterações?". Nas listas e no chat, o nome passa a ser o atual, sem mudança visual; numa conversa somente leitura, fica o nome guardado na conversa, com iniciais. Detalhes: [screens.md §13](screens.md#13-editar-perfil-prf).

<img src="images/account-light-edit-profile-row.png" alt="Entradas de Editar perfil na aba Conta" width="200"> <img src="images/edit-profile-light-unchanged.png" alt="Editar perfil sem alteração" width="200"> <img src="images/edit-profile-dark-changed.png" alt="Nome alterado, escuro" width="200"> <img src="images/edit-profile-light-empty.png" alt="Nome vazio" width="200">

<img src="images/edit-profile-light-offline.png" alt="Sem internet" width="200"> <img src="images/edit-profile-light-discard.png" alt="Descartar alterações" width="200"> <img src="images/account-light-profile-updated.png" alt="Perfil atualizado" width="200"> <img src="images/edit-profile-light-large-font.png" alt="Fonte ampliada" width="200">

- **Foto de perfil** (Q22 = B, STEP-PRF-02): tocar no avatar ou no botão de câmera de Editar perfil abre "Tirar foto", "Escolher da galeria" e "Remover foto" (só quando há foto). A foto é recortada em quadrado e reduzida para 128 px; enquanto isso, um indicador aparece sobre o avatar. A nova foto (ou a remoção) só vale depois de "Salvar"; nome e foto são gravados separadamente, e a mensagem diz o que foi salvo e o que falta (por exemplo, "Nome salvo. Não foi possível salvar a foto. Tente novamente."). Imagem que não cabe: "Não foi possível usar esta imagem. Escolha outra."; sem permissão de câmera ou de fotos: explicação com "Abrir ajustes". Se a gravação falhar, a foto anterior continua no perfil. A foto aparece em Contatos, Conversas, Pedidos, no chat e na aba Conta; sem foto, ficam as iniciais. Conversas somente leitura e Usuários bloqueados continuam com iniciais. Detalhes: [screens.md §13.11](screens.md#1311-foto-step-prf-02).

<img src="images/edit-profile-photo-light-new.png" alt="Nova foto escolhida" width="200"> <img src="images/edit-profile-photo-light-processing.png" alt="Preparando a foto" width="200"> <img src="images/edit-profile-photo-light-too-big.png" alt="Imagem que não cabe" width="200"> <img src="images/edit-profile-photo-dark-no-camera.png" alt="Sem permissão de câmera, escuro" width="200">

<img src="images/edit-profile-photo-light-save-failed.png" alt="Falha ao salvar a foto" width="200"> <img src="images/account-light-photo.png" alt="Conta com foto" width="200"> <img src="images/contacts-light-photos.png" alt="Contatos com fotos" width="200"> <img src="images/chat-dark-photo-header.png" alt="Chat com foto, escuro" width="200">
- **Trocar senha** (STEP-ACS-03): linha "Trocar senha" no grupo "Conta" da aba Conta; senha atual + nova + confirmação, cada uma com mostrar/ocultar. Erros de validação e "Senha atual incorreta." no campo; sem internet e "Muitas tentativas" numa mensagem acima do botão. Sucesso: volta para Conta com "Senha alterada.", sem sair da conta. Detalhes: [screens.md §14](screens.md#14-trocar-senha-acs-fr-acs-003-pronto-para-o-step-acs-03).

<img src="images/account-light-change-password-row.png" alt="Linha Trocar senha na aba Conta" width="200"> <img src="images/change-password-light-errors.png" alt="Erros nos campos" width="200"> <img src="images/change-password-light-wrong-current.png" alt="Senha atual incorreta" width="200"> <img src="images/account-light-password-changed.png" alt="Senha alterada" width="200">
- **Usuários bloqueados:** "Desbloquear" com confirmação; desbloquear não volta a pessoa para os contatos.

### 3.10 Excluir conta e baixar meus dados (fase 4: STEP-DEL-01 a 03)

Especificação completa: [screens.md §16](screens.md#16-exclusão-de-conta-del-fase-4-step-dsg-11-em-step-del-01-a-03), um passo por subseção.

**Como os outros veem uma conta excluída (STEP-DEL-01)**

<img src="images/del01-chat-light.png" alt="Conversa com conta excluída" width="200"> <img src="images/del01-chat-dark.png" alt="Conversa com conta excluída, escuro" width="200"> <img src="images/del01-list-light.png" alt="Usuário excluído em Conversas" width="200"> <img src="images/del01-group-light.png" alt="Usuário excluído no grupo" width="200">

<img src="images/del01-live-light.png" alt="Exclusão com o chat aberto" width="200"> <img src="images/del01-group-dark.png" alt="Grupo, escuro" width="200"> <img src="images/del01-group-info-light.png" alt="Dados do grupo sem o excluído" width="200"> <img src="images/del01-profile-light.png" alt="Perfil aberto de conta excluída" width="200">

- O nome vira "Usuário excluído" com um avatar cinza genérico em todo lugar: conversa, lista, grupo, avisos do grupo e busca.
- A conversa continua legível, mas o campo de mensagem dá lugar a "Esta conta foi excluída.", sem botões. No grupo, a pessoa sai da lista de membros; as mensagens antigas dela continuam.

**Excluir a própria conta (STEP-DEL-02)**

<img src="images/del02-account-light.png" alt="Excluir conta na aba Conta" width="200"> <img src="images/del02-info-light.png" alt="O que acontece ao excluir" width="200"> <img src="images/del02-confirm-light.png" alt="Confirmar com a senha" width="200"> <img src="images/del02-deleting-light.png" alt="Excluindo" width="200">

<img src="images/del02-info-dark.png" alt="Informação, escuro" width="200"> <img src="images/del02-confirm-wrong-dark.png" alt="Senha incorreta, escuro" width="200"> <img src="images/del02-uncertain-light.png" alt="Resultado incerto" width="200"> <img src="images/del02-uncertain-dark.png" alt="Resultado incerto, escuro" width="200">

<img src="images/del02-incomplete-light.png" alt="Exclusão incompleta" width="200"> <img src="images/del02-incomplete-dark.png" alt="Exclusão incompleta, escuro" width="200"> <img src="images/del02-login-light.png" alt="Login depois da exclusão" width="200"> <img src="images/del02-login-dark.png" alt="Login, escuro" width="200">

- "Excluir conta" fica sozinho no fim da aba Conta, em vermelho, longe de "Sair".
- A primeira tela explica o que é apagado (inclusive a saída de todos os grupos), o que continua visível ("suas mensagens e imagens, para quem conversou com você") e que não dá para desfazer. A confirmação pede a senha, e o botão final é vermelho: "Excluir minha conta definitivamente".
- Se a internet cair depois da senha e não houver resposta em 10 segundos, o app mostra só a tela "Não foi possível confirmar a exclusão da sua conta. Conecte-se à internet e abra o app de novo." até conseguir conferir. Se a exclusão parar no meio, a tela "A exclusão da sua conta não foi concluída." oferece só "Concluir exclusão".
- No fim, e também em qualquer outro aparelho em que a conta estava aberta, aparece o Login com "Sua conta foi excluída.".

**Baixar meus dados (STEP-DEL-03)**

<img src="images/del03-info-light.png" alt="Baixar meus dados" width="200"> <img src="images/del03-generating-dark.png" alt="Gerando arquivo, escuro" width="200"> <img src="images/del03-error-light.png" alt="Erro ao gerar" width="200"> <img src="images/del03-large-light.png" alt="Fonte a 200%" width="200">

- O botão fica só na tela de informação da exclusão. Gera um arquivo no aparelho e abre o menu de compartilhamento; enquanto gera, não dá para continuar a exclusão.

### 3.11 Imagens no chat (STEP-ATT-01 receber e ver; ATT-02 enviar; ATT-03 salvar)

<img src="images/chat-light-images.png" alt="Imagens no chat" width="200"> <img src="images/chat-dark-images.png" alt="Imagens, escuro" width="200"> <img src="images/chat-light-image-downloading.png" alt="Baixando" width="200"> <img src="images/chat-light-image-error.png" alt="Erro ao carregar" width="200">

<img src="images/image-viewer.png" alt="Visualizador" width="200"> <img src="images/image-viewer-zoom.png" alt="Zoom" width="200"> <img src="images/conversations-light-images.png" alt="Prévia em Conversas" width="200"> <img src="images/conversations-light-image-search.png" alt="Busca pela legenda" width="200">

- **Receber e ver (STEP-ATT-01):** a foto chega como miniatura desfocada, já no tamanho e na proporção certos, com um selo. Tocar baixa a imagem (indicador no selo) e abre em tela cheia com zoom; se falhar, "Não foi possível carregar a imagem. Tocar para tentar de novo.". A foto baixada fica no balão até fechar o app ou sair da conta.
- **Visualizador:** fundo preto, "Fechar", legenda e autor embaixo; um toque esconde os controles. O canto direito fica livre para "Salvar no aparelho" (STEP-ATT-03).
- **Conversas:** ícone de foto + "Foto" ou a legenda ("Você: " nas minhas). A busca encontra a legenda.
- **Enviar (STEP-ATT-02):** clipe → Câmera/Galeria → prévia com legenda → envio. Ainda oculto no STEP-ATT-01.
- Especificação: [screens.md §17](screens.md#17-imagens-no-chat-att).

### 3.12 Grupos (fase 3)

<img src="images/new-group-select-light.png" alt="Escolher membros" width="200"> <img src="images/new-group-name-light.png" alt="Nome do grupo" width="200"> <img src="images/group-chat-light.png" alt="Chat do grupo" width="200"> <img src="images/group-chat-dark.png" alt="Chat do grupo, escuro" width="200"> <img src="images/group-info-light.png" alt="Dados do grupo" width="200">

- "Nova conversa" → "Novo grupo": escolher de 2 a 19 contatos, dar um nome e criar.
- No chat, o nome e o avatar do autor aparecem nas mensagens dos outros, e as entradas e saídas aparecem como mensagens de sistema.
- Em "Dados do grupo": membros e administradores, adicionar e remover membros, sair do grupo.

### 3.13 Avisos dentro do app (STEP-PSH-01, sem push)

<img src="images/in-app-notice-light.png" alt="Aviso de mensagem no topo" width="200"> <img src="images/in-app-notice-dark.png" alt="Aviso de mensagem, escuro" width="200"> <img src="images/in-app-notice-light-photo.png" alt="Aviso de foto" width="200"> <img src="images/in-app-notice-dark-caption.png" alt="Aviso de foto com legenda, escuro" width="200">

<img src="images/in-app-notice-light-request.png" alt="Aviso de novo pedido" width="200"> <img src="images/in-app-notice-light-accepted.png" alt="Aviso de pedido aceito" width="200"> <img src="images/in-app-notice-light-large-font.png" alt="Aviso com fonte em 200%" width="200"> <img src="images/in-app-notice-light-keyboard.png" alt="Aviso com o teclado aberto" width="200">

<img src="images/in-app-notice-light-snackbar.png" alt="Aviso no topo e Snackbar embaixo" width="200"> <img src="images/in-app-notice-light-swipe.png" alt="Deslizando o aviso para cima" width="200"> <img src="images/in-app-notice-light-offline.png" alt="Sem conexão: sem aviso" width="200"> <img src="images/in-app-notice-light-a11y.png" alt="Aviso com leitor de tela" width="200">

- Cartão no topo, abaixo da barra de status, por 4 s (8 s com leitor de tela), para nova mensagem de outra conversa, novo pedido ou pedido aceito. Tocar abre o destino; deslizar para cima dispensa; um aviso novo troca o conteúdo do atual.
- Neste passo: conversas 1:1 e pedidos. O formato de grupo (última imagem em [screens.md §19](screens.md#19-avisos-dentro-do-app-psh-step-psh-01)) entra no STEP-GRP-03.
- Nunca se sobrepõe ao Snackbar (que fica embaixo) nem à faixa "Sem conexão" (o aviso sai quando ela aparece). Não fecha o teclado.

### 3.14 Complete seu cadastro (STEP-SEC-02)

<img src="images/complete-profile-light-mobile.png" alt="Complete seu cadastro" width="200"> <img src="images/complete-profile-dark-mobile.png" alt="Complete seu cadastro, escuro" width="200"> <img src="images/complete-profile-light-error.png" alt="Nome inválido" width="200"> <img src="images/complete-profile-light-saving.png" alt="Salvando" width="200">

<img src="images/complete-profile-light-taken.png" alt="E-mail vinculado a outra conta" width="200"> <img src="images/complete-profile-dark-taken.png" alt="E-mail vinculado a outra conta, escuro" width="200"> <img src="images/complete-profile-light-offline.png" alt="Sem internet" width="200"> <img src="images/complete-profile-light-loadfail.png" alt="Falha ao ler o perfil (proposta)" width="200">

- Aparece só para uma conta que entrou sem perfil (BR-SEC-004), no lugar da Home. Segue o padrão do Criar conta: título grande, e-mail da conta só para leitura, campo Nome e "Continuar".
- "Sair", no rodapé (como "Criar conta" no Login), volta ao login sem confirmação.
- Estados: nome inválido (no campo), salvando, e-mail já vinculado a outra conta, sem internet (banner de erro). Só componentes e tokens existentes.
- Especificação completa: [screens.md §20](screens.md#20-complete-seu-cadastro-sec-step-sec-02).

### 3.15 Bloquear e desbloquear (STEP-CON-02)

Especificação completa: [screens.md §21](screens.md#21-bloquear-e-desbloquear-con-step-con-02).

<img src="images/contacts-light-actions.png" alt="Toque longo em Contatos com Bloquear" width="200"> <img src="images/requests-light-block-sheet.png" alt="Mais opções de um pedido recebido" width="200"> <img src="images/block-confirm-light.png" alt="Confirmar bloqueio" width="200"> <img src="images/block-confirm-dark.png" alt="Confirmar bloqueio, escuro" width="200">

<img src="images/chat-light-readonly-menu-block.png" alt="Bloquear num chat somente leitura" width="200"> <img src="images/chat-light-after-block.png" alt="Chat depois de bloquear" width="200"> <img src="images/chat-dark-after-block.png" alt="Chat depois de bloquear, escuro" width="200"> <img src="images/add-contact-light-blocker.png" alt="Pedido para quem eu bloqueei" width="200">

<img src="images/account-light-blocked-row.png" alt="Conta com Usuários bloqueados" width="200"> <img src="images/blocked-users-light.png" alt="Usuários bloqueados" width="200"> <img src="images/blocked-users-dark.png" alt="Usuários bloqueados, escuro" width="200"> <img src="images/blocked-users-light-unblocked.png" alt="Depois de desbloquear" width="200">

<img src="images/blocked-users-light-loading.png" alt="Carregando" width="200"> <img src="images/blocked-users-light-empty.png" alt="Vazio" width="200"> <img src="images/blocked-users-light-error.png" alt="Erro ao carregar" width="200"> <img src="images/add-contact-light-blocked.png" alt="Pedido para quem me bloqueou" width="200">

- **Onde bloquear:** toque longo em Contatos, menu "…" de qualquer chat 1:1 (inclusive somente leitura) e "Mais opções" de um pedido recebido. A mesma confirmação nos três: "Bloquear {nome}?" / "Esta pessoa não poderá te enviar pedidos nem mensagens. Ela não será avisada." / "Cancelar" · "Bloquear".
- **Depois:** Snackbar "Você bloqueou {nome}."; o contato ou o pedido sai da lista e, no chat, o campo de mensagem vira "Vocês não são mais contatos.". O aviso "Você bloqueou {nome}." com "Desbloquear" no chat chega no STEP-CON-03.
- **Onde desbloquear:** Conta → Privacidade → "Usuários bloqueados" (nome, e-mail e data, do mais recente para o mais antigo). Desbloquear pede confirmação e não devolve a pessoa aos contatos.
- **Quem bloqueou** e tenta enviar um pedido para a pessoa vê "Você bloqueou esta pessoa. Desbloqueie para enviar um pedido.".
- **Quem foi bloqueado** nunca é avisado. Ao tentar reenviar um pedido, vê só "Não é possível enviar um pedido para esta pessoa agora.".
- **Estados:** carregando, vazio ("Você não bloqueou ninguém."), erro com "Tentar de novo", sem internet ("Sem conexão com a internet.", nada muda) e botões ocupados durante a gravação.

### 3.16 Conversa somente leitura: variações do aviso (STEP-CON-03)

Especificação completa: [screens.md §22](screens.md#22-conversa-somente-leitura-variações-do-aviso-con-step-con-03).

<img src="images/chat-light-ro-send-request.png" alt="Enviar pedido" width="200"> <img src="images/chat-light-ro-request-sent.png" alt="Pedido enviado" width="200"> <img src="images/chat-light-ro-view-request.png" alt="Ver pedido" width="200"> <img src="images/chat-light-ro-blocked.png" alt="Você bloqueou" width="200">

<img src="images/chat-dark-ro-send-request.png" alt="Enviar pedido, escuro" width="200"> <img src="images/chat-light-ro-loading.png" alt="Carregando, sem ação" width="200"> <img src="images/add-contact-light-prefilled.png" alt="Adicionar contato com e-mail preenchido" width="200"> <img src="images/chat-light-ro-request-sent-snackbar.png" alt="De volta ao chat depois de enviar" width="200">

- Numa conversa 1:1 somente leitura, o aviso no lugar do campo de mensagem mostra o próximo passo, nesta ordem: "Você bloqueou {nome}." com "Desbloquear"; "Ver pedido" (a pessoa me enviou um pedido); "Pedido enviado" (aguardando); "Enviar pedido".
- "Enviar pedido" abre Adicionar contato com o e-mail já preenchido. Nada é enviado até tocar em "Enviar pedido" nessa tela.
- Enquanto as informações chegam, o aviso aparece sem botão. Ele muda sozinho quando um pedido é enviado, aceito, cancelado ou recusado.

### 3.17 Online, visto por último, digitando e confirmação de leitura (PRS)

Especificação completa: [screens.md §23](screens.md#23-presença-digitando-e-confirmação-de-leitura-prs).

<img src="images/prs-header-light-online.png" alt="Online no cabeçalho" width="200"> <img src="images/prs-header-dark-lastseen.png" alt="Visto por último, escuro" width="200"> <img src="images/prs-privacy-light.png" alt="Privacidade na aba Conta" width="200"> <img src="images/prs-privacy-dark-prs03.png" alt="Privacidade com as duas opções, escuro" width="200">

<img src="images/prs-typing-light-chat.png" alt="Digitando no chat" width="200"> <img src="images/prs-typing-light-list.png" alt="Digitando em Conversas" width="200"> <img src="images/prs-typing-light-group.png" alt="Digitando no grupo" width="200"> <img src="images/prs-read-light.png" alt="Mensagem lida" width="200">

- Abaixo do nome, no chat 1:1: "online" ou "visto por último hoje às 14:05". Some quando a informação não é permitida ou não é confiável (sem conexão).
- Na aba Conta, em Privacidade: chaves para mostrar online e visto por último e para as confirmações de leitura. Quem desliga também deixa de ver a dos outros.
- "digitando…" em destaque no cabeçalho e no lugar da prévia em Conversas; nos grupos, com o nome de quem digita.
- ✓ enviada e ✓✓ lida, em ciano claro, nas minhas mensagens.

### 3.18 Menu da mensagem, edição, mensagem apagada e conversas arquivadas (MSG)

Especificação completa: [screens.md §24](screens.md#24-menu-da-mensagem-edição-apagar-e-conversas-arquivadas-msg).

<img src="images/msg-menu-light-mine.png" alt="Menu da mensagem" width="200"> <img src="images/msg-delete-light-both.png" alt="Apagar para todos ou para mim" width="200"> <img src="images/msg-edit-light.png" alt="Editando mensagem" width="200"> <img src="images/msg-deleted-dark.png" alt="Mensagem apagada, escuro" width="200">

<img src="images/msg-archived-row-light.png" alt="Linha Arquivadas" width="200"> <img src="images/msg-conv-menu-light.png" alt="Menu da conversa" width="200"> <img src="images/msg-archived-list-light.png" alt="Tela Arquivadas" width="200"> <img src="images/msg-clear-confirm-light.png" alt="Apagar conversa" width="200">

- Segurar uma mensagem abre Copiar, Editar (até 15 min, só texto) e Apagar; a confirmação escolhe "para mim" ou "para todos" (até 60 min).
- A mensagem editada mostra "(editada)"; a apagada vira "Mensagem apagada" para todos.
- Segurar uma conversa permite arquivar ou apagar. As arquivadas ficam em "Arquivadas", no topo da lista, com o número de conversas arquivadas que têm mensagens não lidas; uma mensagem nova não tira a conversa do arquivo.

### 3.19 Chat do grupo e grupos em Conversas (STEP-GRP-03)

Especificação completa: [screens.md §25](screens.md#25-chat-do-grupo-e-grupos-em-conversas-grp-step-grp-03).

<img src="images/grp03-chat-light.png" alt="Chat do grupo" width="200"> <img src="images/grp03-chat-dark.png" alt="Chat do grupo, escuro" width="200"> <img src="images/grp03-chat-light-joined.png" alt="Quem entrou depois" width="200"> <img src="images/grp03-chat-light-blocked.png" alt="Mensagens de quem bloqueei" width="200">

<img src="images/grp03-chat-light-left.png" alt="Saí do grupo" width="200"> <img src="images/grp03-chat-dark-left.png" alt="Saí do grupo, escuro" width="200"> <img src="images/grp03-chat-light-removed.png" alt="Removido com o chat aberto" width="200"> <img src="images/grp03-chat-light-system-menu.png" alt="Menu da mensagem de sistema" width="200">

<img src="images/grp03-chat-light-loading.png" alt="Carregando" width="200"> <img src="images/grp03-chat-light-error.png" alt="Erro ao carregar" width="200"> <img src="images/grp03-chat-light-offline.png" alt="Sem conexão" width="200"> <img src="images/grp03-chat-light-menu.png" alt="Mais opções do grupo" width="200">

<img src="images/grp03-conversations-light.png" alt="Grupos em Conversas" width="200"> <img src="images/grp03-conversations-dark.png" alt="Grupos em Conversas, escuro" width="200"> <img src="images/grp03-conversations-light-search.png" alt="Busca pelo nome do grupo" width="200"> <img src="images/grp03-conversations-light-menu.png" alt="Arquivar ou apagar o grupo" width="200">

<img src="images/grp03-notice-light.png" alt="Aviso de mensagem de grupo" width="200"> <img src="images/grp03-notice-dark.png" alt="Aviso de mensagem de grupo, escuro" width="200"> <img src="images/grp03-notice-light-added.png" alt="Aviso: adicionaram você" width="200"> <img src="images/grp03-chat-light-a11y.png" alt="Leitor de tela no chat do grupo" width="200">

- **Objetivo:** ler e conversar num grupo já existente. Criar grupo, Dados do grupo e sair chegam no próximo passo; aqui o cabeçalho ainda não abre nada e o "…" só tem "Apagar conversa".
- **Quem fala:** o nome do autor aparece acima da primeira mensagem de cada sequência e o avatar ao lado da última. Foto só de quem é contato; os outros membros aparecem com o nome que eles mesmos definiram e as iniciais.
- **Avisos do grupo** (mensagens de sistema): linhas centralizadas, sem balão, como "Bruno Lima adicionou você" ou "Você criou o grupo". Segurar mostra só "Apagar para mim".
- **Quem entrou depois** vê "Você entrou no grupo" no topo e nenhuma mensagem anterior.
- **Quem eu bloqueei** continua com as mensagens visíveis no grupo, sem destaque e sem aviso no topo da tela.
- **Saí ou fui removido:** o campo de mensagem vira "Você não faz mais parte deste grupo." e o cabeçalho deixa de mostrar o número de membros; o histórico continua disponível.
- **Em Conversas:** avatar de iniciais do grupo, nome do grupo e prévia "Bruno: …" (ou "Você: …"); não lidas, busca, arquivar e apagar iguais às conversas 1:1.
- **Estados:** carregando (sem campo de mensagem até saber se a pessoa ainda é membro), erro com "Tentar de novo", sem conexão (mensagens ficam "enviando").

### 3.20 Criar grupo, Dados do grupo e sair (STEP-GRP-04)

Especificação completa: [screens.md §26](screens.md#26-criar-grupo-dados-do-grupo-e-sair-grp-step-grp-04).

<img src="images/grp04-new-conversation-sheet-light.png" alt="Nova conversa" width="200"> <img src="images/grp04-select-light.png" alt="Escolher membros" width="200"> <img src="images/grp04-select-dark.png" alt="Escolher membros, escuro" width="200"> <img src="images/grp04-select-limit-light.png" alt="Limite de 20 membros" width="200">

<img src="images/grp04-select-few-contacts-light.png" alt="Contatos insuficientes" width="200"> <img src="images/grp04-name-light.png" alt="Nome do grupo" width="200"> <img src="images/grp04-name-dark.png" alt="Nome do grupo, escuro" width="200"> <img src="images/grp04-name-error-light.png" alt="Nome vazio" width="200">

<img src="images/grp04-name-creating-light.png" alt="Criando" width="200"> <img src="images/grp04-name-create-error-light.png" alt="Erro ao criar" width="200"> <img src="images/grp04-chat-created-light.png" alt="Grupo criado" width="200"> <img src="images/grp04-chat-menu-light.png" alt="Mais opções do grupo" width="200">

<img src="images/grp04-info-light.png" alt="Dados do grupo" width="200"> <img src="images/grp04-info-dark.png" alt="Dados do grupo, escuro" width="200"> <img src="images/grp04-leave-last-admin-light.png" alt="Sair sendo o último administrador" width="200"> <img src="images/grp04-after-leave-light.png" alt="Depois de sair" width="200">

- **Começar:** em Conversas, o botão do cabeçalho vira "Nova conversa", com "Novo grupo" e "Adicionar contato".
- **Escolher membros:** busca, chips dos escolhidos e caixas de seleção; de 2 a 19 contatos (até 20 pessoas com você). "Avançar" só funciona com 2 ou mais.
- **Nome:** o avatar mostra as iniciais enquanto se digita; de 1 a 60 caracteres. "Criar grupo" abre o chat com "Você criou o grupo".
- **Dados do grupo:** ao tocar no topo do chat. Mostra os membros, com "Administrador" quando for o caso; tocar num contato abre o perfil.
- **Sair:** a confirmação diz o que vai acontecer (quem passa a ser administrador ou que o grupo será encerrado). Depois, a conversa fica somente leitura.

### 3.21 Editar mensagem (STEP-MSG-02)

Especificação completa: [screens.md §27](screens.md#27-editar-mensagem-msg-step-msg-02) (e §24.2).

<img src="images/msg02-group-menu-light.png" alt="Editar no menu" width="200"> <img src="images/msg02-group-edit-light.png" alt="Editando no grupo" width="200"> <img src="images/msg02-group-edit-dark.png" alt="Editando, escuro" width="200"> <img src="images/msg02-group-edited-light.png" alt="Mensagem editada" width="200">

<img src="images/msg02-expired-light.png" alt="Prazo vencido" width="200"> <img src="images/msg02-offline-light.png" alt="Sem conexão ao salvar" width="200"> <img src="images/msg02-readonly-menu-light.png" alt="Sem Editar em somente leitura" width="200">

- Segurar uma mensagem minha de texto com menos de 15 minutos mostra "Editar". O campo de mensagem vira o modo de edição; salvar troca o texto e mostra "(editada)" para todos, no 1:1 e no grupo.
- Fora do prazo, "O prazo para esta ação expirou."; sem conexão, nada muda. Em conversa somente leitura, não há "Editar".

### 3.22 Digitando (STEP-PRS-02)

Especificação completa: [screens.md §28](screens.md#28-digitando-prs-step-prs-02) (e §23.3).

<img src="images/prs02-group-one-light.png" alt="Uma pessoa digitando" width="200"> <img src="images/prs02-group-one-dark.png" alt="Uma pessoa digitando, escuro" width="200"> <img src="images/prs02-group-two-long-light.png" alt="Duas pessoas, nomes longos" width="200"> <img src="images/prs02-group-three-light.png" alt="Três pessoas" width="200">

<img src="images/prs02-list-group-light.png" alt="Digitando em Conversas" width="200"> <img src="images/prs02-list-group-dark.png" alt="Digitando em Conversas, escuro" width="200">

- "digitando…" no topo do chat 1:1 e no lugar da última mensagem em Conversas. Nos grupos, quem digita: "Bruno Lima está digitando…", "Bruno Lima e Carla Mendes estão digitando…" ou "3 pessoas estão digitando…".
- Some sem conexão, em conversa somente leitura e depois de sair do grupo.

### 3.23 Administrar o grupo (STEP-GRP-05)

Especificação completa: [screens.md §29](screens.md#29-administrar-o-grupo-grp-step-grp-05).

<img src="images/grp05-info-admin-light.png" alt="Dados do grupo para administradores" width="200"> <img src="images/grp05-info-admin-dark.png" alt="Dados do grupo, escuro" width="200"> <img src="images/grp05-member-sheet-light.png" alt="Opções do membro" width="200"> <img src="images/grp05-promote-confirm-light.png" alt="Confirmar promoção" width="200">

<img src="images/grp05-remove-confirm-light.png" alt="Confirmar remoção" width="200"> <img src="images/grp05-rename-changed-light.png" alt="Renomear grupo" width="200"> <img src="images/grp05-rename-discard-light.png" alt="Descartar alterações" width="200"> <img src="images/grp05-add-light.png" alt="Adicionar membros" width="200">

<img src="images/grp05-add-dark.png" alt="Adicionar membros, escuro" width="200"> <img src="images/grp05-not-admin-light.png" alt="Você não é mais administrador" width="200"> <img src="images/grp05-chat-system-light.png" alt="Avisos do grupo" width="200"> <img src="images/grp05-chat-system-dark.png" alt="Avisos do grupo, escuro" width="200">

- **Só para administradores**, em Dados do grupo: um lápis ao lado do nome (renomear), "Adicionar membros" no topo da lista e o toque em cada membro, com "Ver perfil", "Tornar administrador" e "Remover do grupo". Quem não é administrador não vê nada disso.
- **Promover e remover** pedem confirmação; promover avisa que não pode ser desfeito.
- **Renomear:** "Salvar" só funciona quando o nome mudou; sair com alteração pergunta se quer descartar.
- **Adicionar:** a mesma escolha de contatos do Novo grupo, até completar 20 pessoas, avisando que os novos membros só verão as mensagens a partir da entrada.
- Cada mudança aparece no chat para todos ("Você tornou Bruno Lima administrador").

### 3.24 Apagar para todos (STEP-MSG-03)

Especificação completa: [screens.md §30](screens.md#30-apagar-para-todos-msg-step-msg-03) (e §24.1, §24.3).

<img src="images/msg03-confirm-light.png" alt="Escolher para quem apagar" width="200"> <img src="images/msg03-confirm-dark.png" alt="Escolher para quem apagar, escuro" width="200"> <img src="images/msg03-deleted-group-light.png" alt="Mensagem apagada no grupo" width="200"> <img src="images/msg03-deleted-group-dark.png" alt="Mensagem apagada, escuro" width="200">

<img src="images/msg03-deleted-image-light.png" alt="Imagem apagada" width="200"> <img src="images/msg03-readonly-confirm-light.png" alt="Somente leitura: só para mim" width="200"> <img src="images/msg03-list-light.png" alt="Mensagem apagada em Conversas" width="200"> <img src="images/msg03-list-dark.png" alt="Mensagem apagada em Conversas, escuro" width="200">

- Segurar uma mensagem minha com menos de 60 minutos e tocar em "Apagar" oferece "Apagar para todos" e "Apagar para mim". Fora do prazo, de outra pessoa, de sistema ou em conversa somente leitura, só "para mim".
- Todos passam a ver "Mensagem apagada" no lugar do texto ou da imagem, no 1:1 e no grupo; em Conversas, a prévia também mostra "Mensagem apagada".

### 3.25 Confirmação de leitura (STEP-PRS-03)

Especificação completa: [screens.md §31](screens.md#31-confirmação-de-leitura-prs-step-prs-03) (e §23.2, §23.4).

<img src="images/prs-read-light.png" alt="Lida no 1:1" width="200"> <img src="images/prs03-group-light.png" alt="Lida no grupo" width="200"> <img src="images/prs03-group-dark.png" alt="Lida no grupo, escuro" width="200"> <img src="images/prs03-group-off-light.png" alt="Alguém desligou: só um tique" width="200">

<img src="images/prs03-privacy-off-light.png" alt="Confirmações de leitura desligadas" width="200"> <img src="images/prs03-privacy-off-dark.png" alt="Privacidade, escuro" width="200">

- Um tique = enviada; dois tiques em ciano = lida. No grupo, dois tiques só quando todos que já estavam no grupo leram.
- Em Conta → Privacidade, "Confirmações de leitura" pode ser desligada; quem desliga também deixa de ver a leitura dos outros. No grupo, basta um membro desligar para todos verem só um tique.

## 4. Paleta de cores

![Escalas e avatares](images/tokens-scales.png)
![Papéis, tema claro](images/tokens-colors-light.png)
![Papéis, tema escuro](images/tokens-colors-dark.png)

**Proporção 60-30-10:**
- superfícies neutras (`background` / `surface`) dominam;
- o roxo fica para ação principal, aba ativa e balão próprio;
- vermelho e amarelo aparecem só para estados.

| Papel | Claro | Escuro | Uso |
|---|---|---|---|
| `background` | `#F6F6F9` | `#121217` | Fundo das telas e do chat |
| `surface` | `#FFFFFF` | `#1B1B22` | Listas, barras, campos, cartões |
| `surfaceVariant` | `#EDEDF2` | `#2E2E37` | Balão recebido, busca, skeleton, separador |
| `surfaceRaised` | `#FFFFFF` | `#2E2E37` | Cartão flutuante sobre as barras (aviso dentro do app, D35) |
| `onSurface` | `#1B1B22` | `#EDEDF2` | Texto principal |
| `onSurfaceVariant` | `#5E5E6B` | `#C3C3CF` | Texto secundário, ícones inativos |
| `outline` | `#767684` | `#8C8C9A` | Bordas de campos e botões outline |
| `outlineVariant` | `#DCDCE4` | `#464651` | Divisores (decorativos) |
| `primary` | `#5458AF` | `#A6A8E2` | Ação principal, aba ativa, links |
| `onPrimary` | `#FFFFFF` | `#1B1C38` | Texto sobre `primary` |
| `primaryContainer` / `on…` | `#E3E3F6` / `#2B2C58` | `#383A75` / `#E3E3F6` | Botão tonal, pílula da aba, ícone de estado vazio |
| `error` | `#C5221F` | `#F2B8B5` | Erros, ações destrutivas |
| `errorContainer` / `on…` | `#FCE8E6` / `#8C1D18` | `#5C1A16` / `#F9DEDC` | Banner de erro |
| `success*` | `#137333`, `#E6F4EA` / `#0D5223` | `#81C995`, `#0F3D1E` / `#C4EED0` | Banner de sucesso |
| `warning*` | `#8A5300`, `#FEF3D6` / `#5C3A00` | `#FDD663`, `#4A3300` / `#FEF3D6` | Faixa "sem conexão" |
| `inverseSurface` / `on…` / `inversePrimary` | `#2E2E37` / `#F6F6F9` / `#A6A8E2` | `#EDEDF2` / `#1B1B22` / `#5458AF` | Snackbar |
| `bubbleMine` / `onBubbleMine` / `…Muted` | `#5458AF` / `#FFFFFF` / `#E3E3F6` | `#454892` / `#FFFFFF` / `#E3E3F6` | Meu balão, a hora dentro dele |
| `bubbleTheirs` / `on…` / `…Muted` | `#EDEDF2` / `#1B1B22` / `#5E5E6B` | `#2E2E37` / `#EDEDF2` / `#C3C3CF` | Balão recebido |
| `badge` / `onBadge` | `#C5221F` / `#FFFFFF` | `#F2B8B5` / `#601410` | Contadores |
| `readReceipt` | `#9BE7FF` | `#9BE7FF` | ✓✓ lida sobre o meu balão (D40) |

### Contraste (WCAG 2.2 AA, calculado pela fórmula de luminância relativa)

Texto exige 4,5:1; componentes e ícones exigem 3:1. **Todos os pares passam.**

| Par | Claro | Escuro |
|---|---|---|
| `onSurface` / `surface` | 17,12 | 14,67 |
| `onSurface` / `background` | 15,87 | 16,00 |
| `onSurfaceVariant` / `surface` | 6,38 | 9,81 |
| `onSurfaceVariant` / `background` | 5,92 | 10,69 |
| `onSurfaceVariant` / `surfaceVariant` | 5,47 | 7,70 |
| `onSurface` / `surfaceRaised` | 17,12 | 11,52 |
| `onSurfaceVariant` / `surfaceRaised` | 6,38 | 7,70 |
| `outline` / `surface` (componente, 3:1) | 4,47 | 5,16 |
| `outline` / `background` (componente, 3:1) | 4,15 | 5,63 |
| `primary` / `surface` | 6,19 | 7,60 |
| `primary` / `background` | 5,74 | 8,29 |
| `onPrimary` / `primary` | 6,19 | 7,34 |
| `onPrimaryContainer` / `primaryContainer` | 10,34 | 8,17 |
| `primary` / `primaryContainer` (aba ativa) | 4,89 | — |
| `error` / `surface` | 5,80 | 10,03 |
| `error` / `background` | 5,37 | 10,94 |
| `onError` / `error` | 5,80 | 7,66 |
| `onErrorContainer` / `errorContainer` | 7,74 | 10,23 |
| `success` / `surface` | 5,95 | 8,74 |
| `onSuccessContainer` / `successContainer` | 8,23 | 9,66 |
| `warning` / `surface` | 6,33 | 12,21 |
| `onWarningContainer` / `warningContainer` | 9,22 | 10,77 |
| `inverseOnSurface` / `inverseSurface` | 12,46 | 14,67 |
| `inversePrimary` / `inverseSurface` | 5,97 | 5,31 |
| `onBubbleMine` / `bubbleMine` | 6,19 | 8,09 |
| `onBubbleMineMuted` / `bubbleMine` (hora) | 4,89 | 6,39 |
| `onBubbleTheirs` / `bubbleTheirs` | 14,67 | 11,52 |
| `onBubbleTheirsMuted` / `bubbleTheirs` (hora) | 5,47 | 7,70 |
| `onBadge` / `badge` | 5,80 | 7,66 |
| `readReceipt` / `bubbleMine` (ícone, 3:1) | 4,50 | 5,88 |
| `readReceipt` / pílula de hora da imagem, pior caso | 3,45 | 3,45 |

**Avatares** (branco sobre a cor):
- iris 6,19 · azul 6,09 · verde-azulado 6,61 · verde 5,13;
- rosa 6,97 · laranja 6,04 · roxo 8,20 · ardósia 7,24.
- "Usuário excluído" (`avatarDeleted` `#5E5E6B`, ícone branco): 6,38.

**Mídia:** branco sobre `media.background` (`#000000`): 21:1. Sobre `media.controlScrim` (preto a 55%), o contraste depende da foto; o véu garante pelo menos 4,5:1 com fotos claras (branco sobre `#737373`, o pior caso de uma foto branca: 4,74).

**Observações:**
- `outlineVariant` é só decorativo (divisores): nenhum componente depende dele para ser identificado.
- O fundo do balão recebido (`surfaceVariant` sobre `background`) é de baixo contraste de propósito. O balão não é um controle; o lado, a forma e o texto (14,67:1) identificam o autor. A mesma convenção do iMessage e do Material 3.
- Estados desabilitados (opacidade 0,38) são isentos pela WCAG 1.4.3 e continuam legíveis.
- Estado pressionado de área tocável **sem fundo próprio** (título do chat, STEP-PRF-03): opacidade 0,6 (`stateOpacity.pressed`). Mesmo durante o toque, o nome `onSurface` sobre `surface` mantém 4,52 (claro) e 6,04 (escuro). Áreas com fundo (linhas, botões) continuam com `pressedOverlay`.

## 5. Tipografia, espaçamento, raio, elevação, ícones e movimento

![Tipografia](images/tokens-typography.png)

| Estilo | Tamanho/altura de linha · peso | Uso |
|---|---|---|
| `display` | 28/34 · 700 | Título de cadastro |
| `headline` | 22/28 · 700 | Título das abas |
| `title` | 17/22 · 600 | Header, nomes, títulos de estado |
| `body` | 16/22 · 400 | Mensagens, campos |
| `bodySmall` | 14/20 · 400 | Subtítulos, prévias, ajuda e erro |
| `label` | 16/20 · 600 | Botões |
| `labelSmall` | 14/18 · 600 | Botões pequenos, rótulos de campo |
| `caption` | 12/16 · 400 | Hora, separador, badge, tab bar |

**Demais tokens:**

| Grupo | Valores |
|---|---|
| Espaçamento (grade de 4) | `xxs 2 · xs 4 · sm 8 · ms 12 · md 16 · lg 24 · xl 32 · xxl 48` |
| Raio | `xs 4` (canto agrupado) · `sm 8` · `md 12` (campos, banners) · `lg 16` (cartões) · `xl 20` (balões) · `pill` (botões, badge, avatar) |
| Elevação | `level0`; `level1` (sombra 0/1/3 a 8%); `level2` (0/2/6 a 14%). No tema escuro não há sombra: a separação vem das superfícies. |
| Ícones | `sm 16 · md 20 · lg 24 · xl 32 · hero 56` |
| Tamanhos | toque mínimo 48; botão 48 / 36 (pequeno, com toque de 48); campo 48; item de lista ≥ 72; avatar 32 / 48 / 72; badge 20; formulário com no máximo 480 de largura; balão com no máximo 80% |
| Opacidade de estado | `stateOpacity.disabled` 0,38 · `stateOpacity.pressed` 0,6 (só área tocável sem fundo próprio, ex.: título do chat) |
| Movimento | 120 / 200 / 300 ms, curva `standard` (0,2, 0, 0, 1); snackbar de 4 s; aviso dentro do app `inAppNoticeMs` de 4 s (8 s com leitor de tela); skeleton depois de 150 ms; "Reduzir movimento" desliga loops e rolagens animadas |

## 6. Componentes

![Componentes, claro](images/components-light.png)
![Componentes, escuro](images/components-dark.png)

| Componente | Situação | Variantes / observação |
|---|---|---|
| `Button` | muda | `filled`, `tonal`, `outline`, `text`; `md`/`sm`; `isDestructive`; `isLoading` com rótulo |
| `IconButton` | muda | Ionicons; `standard`, `tonal`, `filled`; `badge`; sempre com 48 de toque |
| `TextField` / `EmailField` | muda | Rótulo visível, ajuda, erro com ícone, foco com borda de 2 px |
| `PasswordField` | novo | Mostrar/ocultar senha |
| `InlineMessage` | novo | `error`, `success`, `warning`, `info` (substitui o `ErrorText` nos formulários) |
| `Avatar` | novo | Iniciais + cor fixa pelo uid; `sm`/`md`/`lg` |
| `Badge` | novo | "99+"; some no 0 |
| `ListItem` | muda | Slots `meta`, `trailing`, `actions`; variante `isUnread` |
| `SearchField` | novo | Botão para limpar; `role="search"` |
| `SegmentedControl` | novo | Recebidos/Enviados |
| `EmptyState` | muda | Ícone, título, descrição, ação |
| `ErrorState` | novo | "Tentar de novo" |
| `SkeletonList` | novo | Pulso; estático com "Reduzir movimento" |
| `ConnectionBanner` | novo | `.info/connected` |
| `Snackbar` + `useSnackbar` | novo | Um por vez, anunciado pelo leitor de tela |
| `FormScreen` | muda | Fundo claro, largura máxima, offset do header |
| `SubscriptionList` | muda | Skeleton, erro com nova tentativa, vazio com ação |
| `MessageBubble` | muda | `position`, `status`, hora; vira uma `View` com `Text` dentro |
| `DateSeparator`, `HistoryEdge`, `NewMessagesButton` | novo | Chat |
| `MessageComposer` | muda | Fundo `surface`, campo em pílula, enviar `filled`, contador |
| `LoadingView` | mantém | Só na carga da sessão |
| `ActionSheet` | novo | Menus de opções (chat, contato, foto, anexar, falha, membro) |
| `NoticeBanner` | novo | "Confirme seu e-mail", com ações |
| `ReadOnlyNotice` | novo | Substitui o composer: removido, bloqueado, excluído, fora do grupo |
| `SettingsGroup` / `SettingsRow` | novo | Conta, Perfil do contato, Dados do grupo |
| `ProfileHeader` | novo | Avatar `xl`, nome, e-mail; slot `action` ("Editar perfil" na aba Conta, STEP-PRF-01); variante `editable` (STEP-PRF-02) |
| `ImageBubble`, `ImageViewer`, `ImageSendPreview` | novo | Imagens no chat (fase 3) |
| `SystemMessage`, `SenderLabel`, `SelectableListItem`, `SelectedChips` | novo | Grupos (fase 3); `SystemMessage` e `SenderLabel` fechados no STEP-GRP-03 (components.md §19) |
| `InAppNotice` | novo | Avisos dentro do app (STEP-PSH-01; formato de grupo no STEP-GRP-03) |
| `ChatHeaderTitle`, `SettingsGroup`, `BubbleMeta`, `MessageBubble`, `ImageBubble`, `MessageComposer`, `ConversationListItem` | muda | Subtítulo de presença e digitando, rodapé, ✓✓ e "(editada)", menu e "Mensagem apagada", modo de edição, prévias novas (PRS, MSG) |
| `SettingsSwitchRow`, `MessageActionsSheet`, `EditingBar`, `ArchivedRow`, `ConversationActionsSheet` | novo | Privacidade, menu da mensagem, edição, arquivadas (PRS, MSG) |
| `Avatar` | muda (rodada 2) | + `photo`, `isDeleted`, tamanhos `xs` e `xl` |
| `StateView`, `ReadOnlyNotice`, `ChatHeaderTitle`, `ConversationListItem`, Perfil do contato | muda (fase 4) | Tom `warning` com status "Verificando…"; conta excluída no topo das variações; "Usuário excluído" sem toque, subtítulo nem "…"; estado `deleted` do perfil (components.md §22) |

Especificação completa: [components.md](components.md).

## 7. Decisões principais

Registro completo, com o motivo de cada uma: [decisions.md](decisions.md).

- **Marca Prosa** com logo próprio. O roxo `#5458AF` continua, agora numa escala de tons.
- **Tema escuro agora**, seguindo o aparelho.
- **Abas embaixo** (Conversas, Contatos, Pedidos, Conta), com "Adicionar contato" no cabeçalho.
- **Telas de auth claras**: o roxo fica só para a ação principal.
- **Só celular em retrato**, com larguras máximas.
- **Fonte do sistema e Ionicons**: nenhuma dependência paga ou nativa fora do Expo Go.
- **Avatar de iniciais** (custo zero, sem Storage).
- **Confirmações com `Alert` nativo**; sucesso com Snackbar.
- **Botões de formulário sempre habilitados** e validação no campo.
- **Presença em texto simples**, "digitando…" em destaque e ✓✓ em ciano claro (D37 a D40).
- **Menus por toque longo** na mensagem e na conversa; a confirmação de apagar escolhe "para mim" ou "para todos" (D41, D42).
- **Grupos:** nome do autor só no início de cada sequência, avisos do grupo discretos e sem hora, "Você" no lugar do próprio nome, mesma linha de lista das conversas 1:1 (D44 a D47).
- **Administrar o grupo** dentro de Dados do grupo, só para administradores, com confirmação para promover e remover (D53 a D55).
- **Apagar para todos** dentro do mesmo "Apagar" e ✓✓ com os mesmos ícones do status de envio (D56, D57).
- **Conta excluída:** uma regra só para "Usuário excluído" em todas as telas; exclusão em duas telas (informação e senha) com o botão final vermelho; telas próprias e sem saída para o resultado incerto e a exclusão incompleta (D58 a D63).

## 8. Acessibilidade

- **Contraste:** todos os pares de texto ≥ 4,5:1 e os componentes ≥ 3:1 nos dois temas (seção 4).
- **Área de toque:** ≥ 48 × 48 em todos os controles. Os botões pequenos usam `hitSlop`.
- **Rótulos:**
  - todo ícone sem texto tem rótulo em pt-BR;
  - campos com rótulo visível e `accessibilityLabel`;
  - itens de lista com rótulo composto (nome, não lidas, prévia, hora);
  - balões com autor, hora e status.
- **Avisos ao leitor de tela:** erros com `role="alert"`; sucesso, sem conexão e snackbar anunciados (`liveRegion` / `announceForAccessibility`).
- **Cor nunca sozinha:** não lida = negrito + badge; erro = ícone + texto; falha de envio = ícone + texto.
- **Fonte ampliada até 200%:**
  - textos quebram linha;
  - títulos de lista ficam em 1 linha com "…";
  - ações dos pedidos em linha própria;
  - tab bar e badges limitados a 1,5×;
  - cabeçalho do chat com subtítulo limitado a 1,15× (altura fixa do cabeçalho nativo; o texto completo fica no rótulo acessível);
  - avatar com tamanho fixo.
- **Reduzir movimento:** sem pulso do skeleton e sem rolagem animada.
- **Foco visível:** anel de 2 px `primary`.
- **Presença, digitando e leitura:** rótulos "{nome}, online", "Enviada." / "Lida."; mudanças de presença, digitando e leitura não são anunciadas (seriam ruído).
- **Menus de toque longo** também como `accessibilityActions` na mensagem e na conversa (Copiar, Editar, Apagar; Arquivar, Apagar conversa) e nos membros de Dados do grupo (Ver perfil, Tornar administrador, Remover do grupo).
- **Aviso dentro do app:** anunciado ao aparecer ("Nova mensagem de {nome}: {texto}"), sem roubar o foco; dura o dobro com leitor de tela; "Dispensar aviso" como ação acessível no lugar do deslizar.
- **Toque longo nunca é o único caminho:** as ações do toque longo em Contatos também ficam no menu "…" do chat, em Perfil do contato e em `accessibilityActions`.
- **Grupos:** cada balão é lido com o nome do autor ("Bruno Lima, 10:13: …"), mesmo quando o nome não aparece acima dele; nome e avatar visuais ficam escondidos do leitor. Avisos do grupo lidos com a hora; o item da lista começa com "Grupo"; a saída ou remoção com o chat aberto é anunciada.
- **Texto alternativo nas imagens:** "Foto enviada por {autor}, {hora}" mais ": {legenda}", quando houver; no visualizador, o mesmo rótulo; em Conversas, "Foto" ou "Foto, {legenda}" (screens.md §17.9).

## 9. Notas para desenvolvedores

**Tokens**
- Copiar [`tokens/theme.ts`](tokens/theme.ts) para `src/components/theme.ts`.
- Ele substitui `colors`, `spacing` e `radius`. As chaves `colors.text`, `textMuted` e `textOnPrimary` deixam de existir: use `onSurface`, `onSurfaceVariant` e `onPrimary`.
- Criar `src/hooks/useTheme.ts` com `useTheme()` e `useThemedStyles(createStyles)` (ver [components.md §0](components.md#0-como-aplicar-o-tema-base-de-tudo)).
- Atualizar o AGENTS.md §5.

**Configuração e dependências**
- `app.json`: `name: "Prosa"` e `userInterfaceStyle: "automatic"`. Ícone e splash novos a partir do logo, desenhado em SVG em [`prototype/index.html`](prototype/index.html) (`LOGO`).
- `slug` e `bundleIdentifier` podem continuar iguais.
- Dependências novas, todas compatíveis com o Expo Go:
  - `@react-navigation/bottom-tabs` (`npx expo install`);
  - `expo-status-bar`, se ainda não estiver no projeto;
  - `@expo/vector-icons` já vem com o Expo.
- `@react-navigation/material-top-tabs`, `react-native-tab-view` e `react-native-pager-view` saem.

**Imagens**
- Os PNGs e GIFs em `img/` deixam de ser usados (apagados no STEP-DSG-12, item 1) (`teams.png`, `teamsBV.png`, `usuario*.png`, `add.png`, `sair.png`, `send.png`, `*.gif`, `teams_background.jpg`).
- `images.ts` fica só com o logo novo (PNG exportado do SVG) ou é removido.

**Dependências da rodada 2** (instalar com `npx expo install`; todas rodam no Expo Go, mas confirmar as permissões no Android):
- foto de perfil e imagens: `expo-image-picker` (com `allowsEditing` para o recorte quadrado) e `expo-image-manipulator` (reduzir e comprimir em JPEG);
- "Baixar meus dados": `expo-file-system` + `expo-sharing`;
- "Salvar no aparelho": `expo-media-library` (o Expo Go no Android tem limites de permissão: confirmar antes);
- zoom no Android: `react-native-gesture-handler` + `react-native-reanimated` (já vêm no Expo Go).
- Novos tokens: `avatarDeleted`, `media`, `sizes.avatar.xs/xl`, `sizes.chatImageMax`.

**Lógica que o design exige** (sem mudar regras de negócio)
- `useSubscription` com `retry()` (por exemplo, uma chave incrementada na dependência do efeito).
- Hook `useConnection()` lendo `.info/connected`.
- Funções puras em `src/lib/`:
  - `initials(name)` (BR-DSG-001);
  - `avatarColorIndex(uid)` (BR-DSG-002);
  - `groupMessages(messages)`, que devolve a `position` e os separadores de data (D13);
  - formatadores de data (BR-UNR-004).
  - Todas com testes unitários.
- **Chat:**
  - `FlatList` com `inverted` (a ordem dos dados é invertida);
  - `useHeaderHeight()` no lugar de `IOS_HEADER_HEIGHT`;
  - `behavior="height"` no Android.
  - Testar o teclado no Android (edge-to-edge) e no iOS.
- **STEP-CON-02 (bloquear e desbloquear):** sem componente nem token novo. Acrescentar "Bloquear" ao `ContactActionsSheet` (e às `accessibilityActions` de Contatos), um `ActionSheet` no "Mais opções" do pedido recebido, o "…" também no chat somente leitura (só "Bloquear"; some se já bloqueei), a linha "Usuários bloqueados" (grupo Privacidade) na aba Conta e a tela de pilha `BlockedUsers` com `SubscriptionList`. Seguir o padrão do `useRemoveContact` (conexão conferida no toque, tempo esgotado, `toUserMessage`). O `Alert` de desbloquear não é destrutivo. Em Adicionar contato: quem foi bloqueado → "Não é possível enviar um pedido para esta pessoa agora."; quem bloqueou → "Você bloqueou esta pessoa. Desbloqueie para enviar um pedido.". O aviso "Você bloqueou {nome}." no chat (com `isLoading` no "Desbloquear") é do STEP-CON-03. Detalhes: [screens.md §21](screens.md#21-bloquear-e-desbloquear-con-step-con-02).
- **STEP-CON-03 (variações do aviso de somente leitura):** sem token novo. `ReadOnlyNotice` ganha a prop `status` (ícone + texto, sem toque) e mantém `action` com `isLoading`. Uma função pura decide a variação pela ordem de [screens.md §22.1](screens.md#221-variações-e-ordem-de-prioridade) (com testes): entradas = contato, bloqueio, pedido recebido, pedido enviado, `email` do resumo, e "ainda carregando". A rota `AddContact` ganha `email?` (campo preenchido, sem `autoFocus`); a aba Pedidos ganha um segmento inicial (Recebidos). Rótulos acessíveis: "Enviar pedido para {nome}", "Ver pedido de {nome}". A primeira resolução do aviso não é anunciada.
- **STEP-ACS-02 (aviso "Confirme seu e-mail"):** criar `NoticeBanner` (components.md §17) e colocá-lo no `header` das abas Conversas e Conta em `HomeScreen`, logo abaixo do `ConnectionBanner`. Um único estado compartilhado (contexto ou hook com store) para as duas abas: texto atual, "verificando", horário do último reenvio. "Já confirmei" e a volta do app para a frente (`AppState` `active`, em silêncio) = `reload()` do usuário + `emailVerified`; "Reenviar e-mail" = `sendEmailVerification`; conexão conferida no toque; erros via `toUserMessage` (já mapeia `auth/too-many-requests`). Rótulo da espera com `tabular-nums`; anúncios só no início e no fim. Detalhes: [screens.md §11](screens.md#11-aviso-confirme-seu-e-mail-acs-q9--b-pronto-para-o-step-acs-02).
- **STEP-ACS-03 (Trocar senha):** sem componente nem token novo. `PasswordField` ganha `visibilityLabel?` (padrão `'senha'`; components.md §3). Na aba Conta, `SettingsGroup` "Conta" com a `SettingsRow` "Trocar senha" (`key-outline`, `isNavigation`) acima de "Privacidade"; rota de pilha `ChangePassword` (título "Trocar senha"). Tela com `FormScreen` + `useField`: "Senha atual" com `PasswordSchema` e texto "Digite sua senha atual."; "Nova senha" com `NewPasswordSchema` + "diferente da atual"; "Confirmar" com "Confirme a nova senha." / "As senhas não conferem." (revalidar ao mudar o campo de que depende). Serviço: `reauthenticateWithCredential(EmailAuthProvider.credential(email, atual))` e depois `updatePassword`. O mapeamento `auth/invalid-credential`/`auth/wrong-password` → "Senha atual incorreta." fica **só nesta tela** e só para a reautenticação (o `FIREBASE_MESSAGES` do login não muda). Conexão conferida no toque; tempo esgotado na reautenticação ou sem rede = "Sem conexão com a internet."; tempo esgotado **depois** da reautenticação bem-sucedida (no `updatePassword`) = "Não foi possível confirmar a troca. Se a senha atual não funcionar mais, use a nova." (Q14 = B); `usePreventRemove` enquanto envia; sucesso = `goBack()` + `showSnackbar({ message: 'Senha alterada.' })`. Detalhes: [screens.md §14](screens.md#14-trocar-senha-acs-fr-acs-003-pronto-para-o-step-acs-03).
- **STEP-PRF-01 (Editar perfil, só o nome):** sem componente nem token novo. `ProfileHeader` ganha `action?: ReactNode`, renderizado **fora** do `View accessible` do nome + e-mail (components.md §17); `AccountProfile` passa o `Button tonal sm` "Editar perfil" (`fullWidth={false}`). Na aba Conta, `SettingsRow` "Editar perfil" (`person-outline`, `isNavigation`) antes de "Trocar senha"; rota de pilha `EditProfile` (título "Editar perfil"). Tela com `FormScreen`: `Avatar xl` decorativo com o nome digitado (sem foto, sem câmera), `TextField` "Nome" com `useField(NameSchema)` (mesmas mensagens do cadastro, `autoCapitalize="words"`, `returnKeyType="done"`, sem `autoFocus`), `AccountEmail` (reusar `src/components/auth/AccountEmail.tsx`), `InlineMessage`, `Button` "Salvar" (`loadingTitle` "Salvando…") com `disabled` quando `value.trim() === nomeAtual` e o texto/`accessibilityHint` "Altere o nome para salvar.". Gravação: conexão conferida no toque ("Sem conexão com a internet."), guarda síncrona contra toque duplo, tempo limite de 10 s com "Não foi possível confirmar a alteração. Se a conexão voltar, o novo nome será salvo." no `InlineMessage`, sem sair da tela (Q16 = B), `usePreventRemove` sem diálogo durante a gravação e com `confirmDestructive` ("Descartar alterações?", "O novo nome não será salvo.", "Continuar editando" / "Descartar") quando há alteração. Sucesso = `popTo('Home', { screen: 'Account', params: { profileUpdated: true } })` + Snackbar "Perfil atualizado." na aba Conta (mesmo padrão do `passwordChanged`). Listas e chat: um hook que devolve o nome do perfil público com a cópia como reserva enquanto carrega ou se falhar (sem skeleton, sem erro na tela); conversa somente leitura usa sempre o nome do resumo e iniciais, mesmo com pedido pendente (BR-PRF-005, Q17 = A); ordem alfabética e busca usam o nome exibido. Atenção: o `NameSchema` conta unidades UTF-16 (um emoji pode contar 2), diferente da senha (pontos de código); manter como no cadastro. Detalhes: [screens.md §13](screens.md#13-editar-perfil-prf).
- **STEP-PRF-02 (foto compacta):** sem token novo. `Avatar` ganha `photo?` (só aceita `data:image/jpeg;base64,`; iniciais por baixo, `onError` → iniciais; components.md §5). `ProfileHeader` ganha `photo?` e a variante `editable` (`onEditPhoto`, `isPhotoBusy`), usada em Editar perfil só com o avatar. `InlineMessage` ganha `icon?` e `action?` (components.md §4). Menu com o `ActionSheet` existente ("Foto do perfil"; "Remover foto" só com foto na tela). `expo-image-picker` (`allowsEditing`, `aspect: [1, 1]`) + `expo-image-manipulator` (128 px, JPEG, qualidade decrescente até 15 KB), instalados com `npx expo install`. Permissões pedidas por opção, separadas (câmera e fotos); negada → `InlineMessage warning` com `lock-closed-outline` e "Abrir ajustes" (`Linking.openSettings()`), reconferida em `AppState` `active`. A foto é estado pendente do formulário: "há alteração" = nome ou foto; "Salvar" dispara, no mesmo toque, duas gravações independentes só das partes pendentes: primeiro o nome (W2), depois a foto (gravar ou remover `photo`), sem uma esperar a outra; cada uma com limite de 10 s e resultado próprio (salva, falhou, não confirmada). A parte salva vira o novo valor salvo e sai do "há alteração"; a que falhou ou não foi confirmada continua pendente (a nova foto fica na tela) e é a única reenviada. Mensagens: tabelas de screens.md §13.11.4 (uma função pura com testes, entradas = o que mudou e o resultado de cada parte). Sucesso total = Conta + "Perfil atualizado."; conexão conferida no toque e `usePreventRemove` como no nome; mensagem do "Descartar" pelo que está pendente; anúncios "Preparando foto…", "Foto escolhida. Toque em Salvar para aplicar.", "Foto removida. Toque em Salvar para aplicar.". Passar `photo` do perfil público para o `Avatar` em Contatos, Conversas (1:1), Pedidos (recebidos e enviados), `ChatHeaderTitle` e o cabeçalho da aba Conta (a minha foto vem de `publicProfiles/{meu uid}`, não de `users`). **Não** passar em conversa somente leitura, `BlockedUserItem` e usuário excluído. Limite do campo `photo` nas regras: 20.503 caracteres (o app mira 15 KB). Detalhes: [screens.md §13.11](screens.md#1311-foto-step-prf-02).
- **STEP-PRF-04 (perfil a partir de um pedido):** sem componente, token, texto visível ou dado novo. `ListItem` ganha `accessibilityHint?`; `ReceivedRequestItem` e `SentRequestItem` ganham `onOpenProfile` (o `onPress` da parte de cima, dica "Abre o perfil.", ação "Ver perfil"). Rota `ContactProfile` com `from: 'requests'` e `email?` (nome e e-mail copiados no pedido). Estado por função pura com testes (BR-PRF-015: contato > recebido > enviado > nenhum; mais "já foi contato", pergunta 26), reavaliado ao vivo a partir de contatos, `contactRequests/{eu}/{x}` e `sentRequests/{eu}/{x}`; perfil público assinado só nos estados recebido, enviado e contato. Ações pelos hooks de Pedidos com `offerChat: false` (aceite) e `onDone` = `goBack()` (recusar, cancelar, bloquear); congelar o estado exibido durante a ação. Detalhes: [screens.md §12.11](screens.md#1211-perfil-a-partir-de-um-pedido-step-prf-04-fr-prf-004) e components.md §7 e §17.
- **STEP-ATT-01 (receber e ver imagens):** sem token novo (`media.*` e `sizes.chatImageMax` já existem). Novos: `ImageBubble` (`src/components/chat/`), tela `ImageViewer` (rota de pilha modal, params `{ chatId, messageId }`), função pura `imageFrameSize` (proporção limitada a 0,5–2, lado maior 240) e cache da sessão `messageId → data URL` (só memória, limpo ao sair da conta, como o `loaded-messages`). Muda: `ListItem` ganha `subtitleIcon?`; `MessageList` escolhe o balão pelo `type`; a prévia de Conversas, a busca da lista (`conversationSearchFields`) e a das mensagens carregadas (`isSearchable`) passam a tratar `image` (uma função pura para texto exibido, texto falado e ícone). Download: `get` único de `attachments/{chatId}/{messageId}` com limite de 15 s, conexão conferida no toque, validado pelo Zod do anexo; sem nova tentativa automática. O composer não muda. Detalhes: [screens.md §17](screens.md#17-imagens-no-chat-att) e components.md (`ImageBubble`, `ImageViewer`).
- **STEP-PRS-01 (online e visto por último):** token novo `maxFontScale.header`. `ChatHeaderTitle` ganha `subtitle`; `SettingsGroup` ganha `footer`; novo `SettingsSwitchRow` ([components.md §18](components.md#18-componentes-de-prs-e-msg-fase-3-rodada-de-2026-12-21)). Telas: [screens.md §23.1 e §23.2](screens.md#23-presença-digitando-e-confirmação-de-leitura-prs). Função pura para o texto do subtítulo e o formatador do "visto por último" (formatos da BR-UNR-004, pergunta 32 = B), com testes. Reusar `useConnection` (subtítulo some sem conexão) e o Snackbar.
- **STEP-PRS-02 (digitando):** `subtitle` com `tone: 'typing'` e prévia `typing` no `ConversationListItem` (screens.md §23.3).
- **STEP-PRS-03 (lida):** token novo `readReceipt`; `BubbleMeta` ganha o status `read`; segunda linha em Privacidade (screens.md §23.4, §23.2).
- **STEP-MSG-01 a 05:** screens.md §24 e components.md §18 (`MessageActionsSheet`, `EditingBar`, `ArchivedRow`, `ConversationActionsSheet`). MSG-01: menu (Copiar, Apagar para mim), texto sem `selectable`, prévia vazia. MSG-02: modo de edição e "(editada)". MSG-03: "Apagar para todos" e "Mensagem apagada". MSG-04: menu da conversa, linha "Arquivadas" com contador (D43), tela Arquivadas. MSG-05: "Apagar conversa" nos menus. Sem dependência nova (sem deslizar).
- **STEP-PSH-01 (avisos dentro do app):** tokens novos `surfaceRaised` e `motion.inAppNoticeMs` (copiar de [`tokens/theme.ts`](tokens/theme.ts)). Novos: `InAppNoticeProvider` + `InAppNotice` em `src/components/ui/` ([components.md](components.md), InAppNotice; [screens.md §19](screens.md#19-avisos-dentro-do-app-psh-step-psh-01)). Reusar `Avatar`, `messagePreview` (`src/lib/format.ts`), `useOpenChat`, `useReduceMotion`, `useScreenReaderEnabled`, `useConnection`; gesto com `PanResponder` + `Animated` (sem dependência nova). A camada fica acima das telas, com `pointerEvents="box-none"`. Regras de convivência: D36.
- **Imagens do documento:** geradas a partir de `prototype/index.html?s=<tela>&v=<estado>&t=<light|dark>`. A galeria completa abre sem parâmetros.

### Revisão do UI: STEP-DSG-08 e STEP-DSG-10 (2026-12-27, leitura do código no `master` 2312fa6)

Revisão feita lendo o código (sem rodar o app, regra do projeto). Falta a verificação visual do dono no aparelho (temas, fonte 200%, leitor de tela).

- **Tokens:** `src/components/theme.ts` igual a `tokens/theme.ts` (inclui `readReceipt`, `surfaceRaised`, `maxFontScale.header`, `motion.inAppNoticeMs`). Nenhuma cor fora dos tokens nas telas. Pares de contraste recalculados: todos AA (valores do §4 e de screens.md §24.7, §25.9, §26.8, §29.7).
- **DSG-08 (fase 1):** datas e "Você:", contador e badges, estados de envio, `HistoryEdge`, `NewMessagesButton`, `SearchField`: seguem o design.
- **DSG-10 (fase 3):** imagens, `InAppNotice`, presença, digitando, ✓✓, menu da mensagem, edição, "Mensagem apagada", arquivar, apagar conversa, grupos (chat, criar, Dados do grupo, sair, administrar): seguem o design. Toda ação destrutiva nova tem `Alert` com o botão destrutivo (BR-DSG-004).
- **Desvios pequenos (nenhum bloqueia):**
  1. Menu da mensagem de sistema mostra "Apagar" em vez de "Apagar para mim" (folha e ação do leitor de tela). A confirmação está certa.
  2. `SearchField` com altura fixa de 40 e fonte sem limite: conferir corte do texto a 200%.
  3. `SelectedChips`: chip com altura fixa de 36 e texto sem limite (pode vazar a 200%); no Android o "x" só recebe toque dentro dos 36 de altura.
  4. Balão com falha usa opacidade 0,7 no toque em vez de `stateOpacity.pressed` (0,6).
- **Aceitos:** a data do item de Conversas fica na linha do nome a 200% (o nome encurta; a data nunca corta); nome em Dados do grupo sem limite de 2 linhas; botão destrutivo do `Alert` sem cor no Android (limitação do sistema, D10).

### Revisão do UI: STEP-DSG-11, fase 4 (2026-12-28, leitura do código no `master` e42598e) — concluído

Revisão feita lendo o código (sem rodar o app), contra screens.md §16.1 a §16.6, §22.1 e components.md §22, com P-DEL-D1 a D4 = A. **Concluído em 2026-12-28:** os 4 desvios abaixo foram corrigidos (`dev-mobile-senior`, 1848 testes passando) e o dono aprovou no aparelho ("testei pode fazer o commit e abrir o pr"). Limitações aceitas L-DEL-1 a 4 (requisitos §13) não contam como desvio.

- **Segue o design:** textos (inclusive "Será apagado: …, sua lista de conversas e sua participação nos grupos.", S-DEL-10), ícones, tokens e tipografia das quatro telas de exclusão; "Excluir conta" em grupo próprio, destrutiva e sem chevron; "Continuar", "Excluir minha conta definitivamente" e "Concluir exclusão" com `isDestructive` (BR-DSG-004); "Continuar" desabilitado durante "Gerando arquivo…"; cancelar a geração ao sair; Snackbar de falha; voltar bloqueado durante a exclusão; Resultado incerto e Exclusão incompleta como telas raiz sem cabeçalho e sem saída; aviso do Login que some em "Entrar" ou ao sair; `Avatar isDeleted`; cabeçalho do chat sem toque, subtítulo e "…" (com o espaço reservado); `ReadOnlyNotice` na linha 0; falha "Não foi possível enviar. Esta conta foi excluída." sem "Tentar de novo"; prévia "Usuário excluído: "; perfil já aberto no estado excluído (P-DEL-D1); Usuários bloqueados com skeleton até os marcadores. Telas com rolagem (`FormScreen`/`ScrollView`) a 200%. Nenhuma cor fora dos tokens; pares de contraste os do §16.6 (todos AA).
- **Desvios pequenos (todos corrigidos em 2026-12-28, conferidos no diff contra o design):**
  1. `src/screens/account/DeletionUncertainScreen.tsx:27-29` + `StateView` (`padding: spacing.xl`): margem lateral 24 + 32 = 56, não `spacing.lg` (§16.2). A 200% a coluna de texto fica estreita. Menor. **Corrigido:** `StateView` ganhou `sidePadding`; o Resultado incerto usa `spacing.lg`.
  2. `src/components/ui/StateView.tsx:82-88`: "Verificando…" usa só `accessibilityLiveRegion` (Android); no iOS não é anunciado (§16.2: "anunciado uma vez"). Esperado: `announceForAccessibility` no iOS, como no Trocar senha. Menor. **Corrigido:** `StateView` anuncia o status no iOS ao aparecer.
  3. `src/hooks/useReadOnlyNotice.ts:63-69`: a variante "Conta excluída" tem `announcesChanges: true` sempre; ao abrir uma conversa já excluída, o aviso pode ser anunciado quando o marcador chega. Esperado: anunciar só a mudança com o chat aberto (§16.1, §22.2). Menor. **Corrigido:** `useWasDeletedWhileOpen` alimenta `announcesChanges` (abrir uma conversa já excluída não anuncia).
  4. `src/components/contacts/ContactProfileContent.tsx:32-50` e `src/screens/contacts/ContactProfileScreen.tsx:33`: a troca para o perfil excluído monta outra árvore, então a região viva pode não anunciar a mudança no Android (o comentário diz "mesmo contêiner"). Nit. **Corrigido:** `useAnnounceDeletedWhileOpen` anuncia "Esta conta foi excluída." nos dois sistemas só quando a exclusão acontece com o perfil aberto.
- **Verificação do dono no aparelho (feita e aprovada em 2026-12-28):** as quatro telas de exclusão nos temas claro e escuro e com fonte a 200% (texto do Resultado incerto, botões de 2 linhas); cor do botão destrutivo no Android; chat 1:1 com conta excluída (cabeçalho sem "…" e título sem pular, aviso, falha de envio); grupo com autor "Usuário excluído"; Conversas com o item e a prévia; leitor de tela no Resultado incerto e no aviso do Login.

### Passo 12 (STEP-DSG-12): limpeza final, especificação (2026-12-28, leitura do código no `master` 5ce4696)

Auditoria feita lendo o código, sem rodar o app. Nenhum token novo e nenhuma decisão de negócio. **Escopo do tamanho esperado:** um passo, em dois commits sugeridos: **12a** (itens 1 a 3: arquivos e documentação, sem mudança visual) e **12b** (itens 4 a 7: interface). Os itens marcados "(aparelho)" pedem a verificação do dono no aparelho.

| # | Item | Onde | Gravidade |
|---|---|---|---|
| 1 | Apagar as imagens antigas | `img/` | menor |
| 2 | Foto de exemplo do script de desenvolvimento | `scripts/dev/seed-image-message.mjs:24,49` | menor |
| 3 | Instruções antigas de imagens no AGENTS.md | `AGENTS.md:69,110,154` | nit |
| 4 (aparelho) | Botão de limpar do `SearchField` com 48 de toque sem `hitSlop` | `src/components/ui/SearchField.tsx` | **maior** (área de toque no Android) |
| 5 (aparelho) | `StateView` com rolagem | `src/components/ui/StateView.tsx` e usos | menor |
| 6 (aparelho) | Pílula "Novas mensagens" com altura mínima | `src/components/chat/NewMessagesButton.tsx:68` | nit |
| 7 (aparelho) | Espaço de toque das ações do `NoticeBanner` | `src/components/ui/NoticeBanner.tsx:85` | nit |

**1. Imagens antigas.** Os 11 arquivos de `img/` (`add.png`, `sair.png`, `send.png`, `teams.png`, `teamsBV.png`, `usuario.png`, `usuario2.png`, `enviando-pedido.gif`, `loading-cadastro.gif`, `loading-login.gif`, `teams_background.jpg`; 2,6 MB) não são usados pelo app: nenhuma referência em `src/`, `App.tsx`, `index.ts`, `app.json`, `__tests__/` nem `test-utils/`; não existe `src/components/images.ts`. Apagar a pasta `img/` inteira (depois do item 2). **Fica:** `assets/icon.png` (ícone novo do Prosa, usado em `app.json`).
- Teste: `npx tsc`, `npm test`, `npx expo export` sem erro de asset; o app abre com o ícone novo.

**2. Foto do script de desenvolvimento.** `scripts/dev/seed-image-message.mjs` usa `img/teams_background.jpg` como foto padrão (linhas 24 e 49). Mover a foto para `scripts/dev/fixtures/sample-photo.jpg` e trocar o padrão e o comentário. Não faz parte do app.
- Teste: rodar o script contra o emulador com o padrão.

**3. AGENTS.md.** Trocar as três instruções antigas: linha 69 (`images.ts` "create it when needed") e linha 154 ("Local images come from `src/components/images.ts`") por "O app não usa imagens locais: ícones são Ionicons, o logo é o componente `src/components/brand/Logo.tsx` e o ícone do app é `assets/icon.png`"; linha 110 (exemplo `require('../../img/usuario.png')`): remover.

**Dependências: nenhuma para remover.** As que o design tornou obsoletas (`@react-navigation/material-top-tabs`, `react-native-tab-view`, `react-native-pager-view`) já saíram do `package.json` e do `package-lock.json`. Todas as que ficaram têm uso:

| Dependência | Evidência de uso |
|---|---|
| `expo-font` | sem `import` no `src/`, mas é dependência do `@expo/vector-icons` (carrega as fontes dos ícones) e plugin em `app.json`: **manter** |
| `react-native-screens` | sem `import`, mas é dependência obrigatória do `@react-navigation/native-stack`: **manter** |
| `@react-navigation/elements` | `useHeaderHeight` em `ChatScreen`, `GroupChatScreen` e `FormScreen` |
| `expo-constants`, `@react-native-async-storage/async-storage` | `src/config/firebase.ts` (e a pendência da exclusão) |
| `expo-clipboard`, `expo-media-library`, `expo-file-system`, `expo-sharing`, `expo-image-manipulator`, `expo-image-picker`, `expo-status-bar`, `react-native-safe-area-context` | importadas em `src/` (copiar, salvar imagem, exportar dados, fotos, barra de status, áreas seguras) |

**4. (aparelho) `SearchField`: botão de limpar com 48 de toque.** Hoje o botão tem 40 × 40 dentro do campo de 40 e chega a 48 só pelo `hitSlop`; no Android o toque fora dos limites do pai (o campo) não é entregue, então a área real é 40 de altura.
- **Visual igual:** a pílula continua com 40 de altura, fundo `surfaceVariant`, raio `pill`.
- **Estrutura:** um contêiner externo transparente com `minHeight: sizes.touchTarget` (48), `justifyContent: 'center'` e `marginVertical: -(sizes.touchTarget - 40) / 2` (−4), para a posição e o espaço em volta não mudarem nas telas. A pílula de 40 fica dentro dele. O botão de limpar sai da pílula e vira filho do contêiner externo: `Pressable` de 48 × 48, `position: 'absolute'`, `right: 0`, `top: 0`, ícone `close-circle` `iconSize.md` `onSurfaceVariant` centrado, pressionado com o `pressedOverlay` num círculo de 40 centrado (o mesmo visual de hoje). A pílula reserva o espaço do botão com `paddingRight: sizes.touchTarget` quando há texto (`spacing.xs` sem texto, como hoje). **Sem `hitSlop`.**
- O centro do ícone continua a 24 da borda direita da pílula (hoje: `spacing.xs` + 20). Conferir no aparelho que o ícone não se mexe.
- Rótulo ("Limpar busca"), papel e comportamento sem mudança. Texto do campo continua com `maxFontScale.fixed`.
- Telas: todas as que usam o `SearchField` (Conversas, Contatos, Novo grupo passo 1, Adicionar membros).
- Teste: teste de componente com a área do botão ≥ 48 × 48 e sem `hitSlop`; no Android, tocar na borda de cima e de baixo do ícone limpa o campo.

**5. (aparelho) `StateView` com rolagem.** O `StateView` (base do `EmptyState` e do `ErrorState`) é uma `View` com `flex: 1` e conteúdo centralizado; fora de uma lista ou `ScrollView`, a 200% o texto e o botão podem ser cortados em cima e embaixo. O caso mais provável é o chat novo ("Início da conversa" / "Diga olá para {nome}!") com o teclado aberto, e o `ErrorState` em espaço curto (Dados do grupo, Perfil do contato, Editar perfil, Novo grupo, Adicionar membros, Conta).
- Nova prop `isScrollable` (padrão `true`): a raiz vira `ScrollView` com `contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}`, `keyboardShouldPersistTaps="handled"`, mesmos paddings. Sem diferença visual quando cabe.
- Passam `isScrollable={false}` os usos que já estão dentro de algo que rola: `ListEmptyComponent` do `SubscriptionList` e o Resultado incerto (`DeletionUncertainScreen`, que já tem `ScrollView`; ou ela remove o próprio `ScrollView` e usa o padrão).
- Teste: teste de componente das duas variantes.

**6. (aparelho) Pílula "Novas mensagens".** `height: PILL_HEIGHT` (40) com texto `labelSmall` sem limite: a 200% cabe (36), mas nos tamanhos de acessibilidade do iOS acima de 200% o texto é cortado. Trocar `height` por `minHeight: PILL_HEIGHT` com `paddingVertical: spacing.xs`. Sem mudança visual até 200%.

**7. (aparelho) Ações do `NoticeBanner` ("Já confirmei", "Reenviar e-mail").** Os `Button text sm` (36 + `hitSlop` 6) ficam encostados no fim do banner, que tem `paddingBottom: spacing.xs` (4): no Android a parte de baixo da área de toque perde 2 (fica 46). Trocar para `paddingBottom: spacing.sm` (8). Muda o banner em +4 de altura.

**Revisão do tema escuro (sem item de código).** Nenhuma cor fora dos tokens no `src/` (busca por hex, `rgb`/`rgba` e nomes de cor: só `transparent` no logo); `StatusBar style="auto"` e `light` só nas telas de mídia (fundo preto, de propósito); tema da navegação claro/escuro; `placeholderTextColor` e cores dos `ActivityIndicator` definidos; teclado do iOS segue o sistema. Todos os pares de contraste já conferidos (§4 e revisões anteriores).

**Revisão da fonte de 200% (além dos itens 4 a 7).** Todas as telas de formulário usam `FormScreen` (rola); listas rolam; títulos de lista em 1 linha com "…" e badges, abas, pílula da hora e chips limitados a `maxFontScale.fixed`; cabeçalho do chat com `maxFontScale.header` quando há subtítulo; legenda do visualizador em até 4 linhas. **Acima de 200%** (tamanhos de acessibilidade do iOS) o app não limita a fonte de propósito: a WCAG pede 200%, e limitar prejudicaria quem usa esses tamanhos. Não é desvio.

**Verificação do dono no aparelho (Android e iOS, claro e escuro, fonte do sistema no máximo de 200%):**
- itens 4 a 7: busca em Conversas e Contatos (ícone de limpar no mesmo lugar; tocar perto da borda limpa no Android), chat novo com o teclado aberto, um erro de carregamento (modo avião em Dados do grupo), "Novas mensagens", banner "Confirme seu e-mail";
- passada rápida em todas as telas: Login, Criar conta, Recuperar senha, Complete seu cadastro, as quatro abas, Chat 1:1 e de grupo, visualizador de imagem, Perfil do contato, Editar perfil, Trocar senha, Usuários bloqueados, Arquivadas, Novo grupo (2 passos), Dados do grupo, Renomear grupo, Adicionar membros, Adicionar contato, as quatro telas de exclusão. Procurar texto cortado, botão fora da tela sem rolagem e cor clara sobre clara.

Perguntas para o `business-analyst-senior`: nenhuma.

**Situação (2026-12-28): concluído, falta a verificação do dono no aparelho.** Implementado pelo `dev-mobile-senior` (1855 testes, tsc e lint limpos) e conferido no diff contra esta especificação. Escolhas do desenvolvedor aceitas pelo UI:
- item 5: `isScrollable={false}` também no vazio do `ContactPicker` (dentro de uma `FlatList`), no `ErrorState` de Dados do grupo e no da aba Conta (os dois já dentro de `ScrollView`): essas telas já rolam, então o objetivo do item está cumprido sem rolagem dentro de rolagem;
- item 3: a linha do AGENTS.md em inglês, como o resto do arquivo;
- item 4: com texto, a pílula reserva 48 à direita para o botão; o fim do campo muda 4 em relação a antes e o centro do ícone continua a 24 da borda. Diferença imperceptível, aceita.

### Ordem de implementação sugerida

Cada passo é um commit, testado no Android e no iOS.

1. **Tokens + tema:** `theme.ts`, `useTheme` / `useThemedStyles`, tema do `NavigationContainer`, `StatusBar` automática, `userInterfaceStyle`. Os componentes antigos passam a usar os novos nomes de papel.
2. **Base de componentes:** `Button`, `IconButton` (Ionicons), `TextField` / `EmailField` / `PasswordField`, `InlineMessage`, `FormScreen`. Corrige as falhas de contraste e de área de toque (propostas 1 e 2).
3. **Telas de auth + marca:** Login, Criar conta, Recuperar senha; logo e nome Prosa (propostas 4 e 14).
4. **Navegação:** bottom tabs + cabeçalho das abas + aba Conta com Sair e confirmação (proposta 12, FR-ACS-004).
5. **Listas:** `Avatar`, `Badge`, `ListItem`, `EmptyState`, `ErrorState` + `retry`, `SkeletonList`, `SubscriptionList`, `ConnectionBanner`, `Snackbar`. Aplicar em Conversas, Contatos e Pedidos (propostas 7, 8 e 11).
6. **Chat:** `MessageBubble` com agrupamento e hora, `DateSeparator`, lista invertida, `MessageComposer`, offset do teclado (propostas 5 e 6).
7. **Adicionar contato:** erro no campo + Snackbar.
8. **Dependentes de outros requisitos**, conforme forem entregues:
   - não lidas e datas nas listas (UNR);
   - status de envio (DLV);
   - histórico com `HistoryEdge` e `NewMessagesButton` (HIS);
   - busca (SRC);
   - Recebidos/Enviados com "Cancelar" e "Bloquear" no pedido (REQ, CON).
9. **Fase 2, rodada 2:** `ActionSheet`, `NoticeBanner` (verificação de e-mail), `SettingsGroup`, a aba Conta completa, Trocar senha, Editar perfil com foto (`Avatar` com `photo`), Perfil do contato, menu do chat, `ReadOnlyNotice`, Usuários bloqueados.
10. **Fase 3:** imagens no chat (`ImageBubble`, `ImageSendPreview`, `ImageViewer`), grupos (Novo grupo, chat do grupo, Dados do grupo) e `InAppNotice`. **STEP-GRP-03:** `SystemMessage`, `SenderLabel`, funções puras `memberDisplayName` e `systemMessageText` em `src/lib/`, variantes de grupo em `ChatHeaderTitle`, `ConversationListItem`, `MessageBubble`/`ImageBubble`, `ReadOnlyNotice` e `HistoryEdge` (components.md §19, screens.md §25). Reusar `ActionSheet`, `Alert`, `ErrorState`, `ConnectionBanner`, `InAppNotice` e o menu da mensagem do MSG-01; sem token novo. Telas de referência no protótipo: `?s=grp03`, `?s=grp03conv`, `?s=grp03notice`. **Onda 15 (três passos em paralelo; components.md §20):** STEP-GRP-04 (`SelectableListItem`, `SelectedChips`, `MemberRow`, rotas Novo grupo, Nome do grupo e Dados do grupo; `?s=grp04`), STEP-MSG-02 (`EditingBar`, `MessageComposer` em modo de edição, "(editada)"; `?s=msg02`), STEP-PRS-02 (`typingLabel`, `typingText` no cabeçalho e na lista; `?s=prs02`). GRP-04 e PRS-02 mexem no `ChatHeaderTitle`; MSG-02 e PRS-02 mexem no `MessageComposer` (o sinal de digitando): combinar a ordem dos merges. **Onda 16 (components.md §21):** STEP-GRP-05 (`MemberRow` com folha do membro, `ProfileHeader onRename`, rotas Renomear grupo e Adicionar membros reusando o passo 1 do Novo grupo; `?s=grp05`), STEP-MSG-03 (`deleteOptions`, `DeletedBubble`, prévia `deleted`, fechar o `ImageViewer`; `?s=msg03`), STEP-PRS-03 (estado `read` no `BubbleMeta`, token `readReceipt` levado de `tokens/theme.ts` para o tema do app, `isReadByAll`, segunda chave de Privacidade; `?s=prs03`). MSG-03 e PRS-03 mexem no `MessageBubble`/`BubbleMeta`: combinar a ordem dos merges.
11. **Fase 4 (STEP-DSG-11, um passo de DEL por vez; screens.md §16, components.md §22; protótipo `?s=del01`, `?s=del02&v=…`, `?s=del03`):**
    - **STEP-DEL-01:** hook único `useDeletedUser(s)` com cache da sessão; `memberDisplayName` com a regra do marcador em primeiro lugar; `Avatar isDeleted` em todos os tamanhos; `ChatHeaderTitle` sem `onPress`, subtítulo e "…"; linha 0 na função de variação do `ReadOnlyNotice`; motivo de falha `accountDeleted` sem "Tentar de novo"; prévia de grupo "Usuário excluído: "; perfil já aberto no estado `deleted`; Usuários bloqueados filtra e limpa (skeleton até os marcadores). Testar cada tela com e sem marcador (o requisito pede o marcador gravado no emulador ou nos testes).
    - **STEP-DEL-02:** linha "Excluir conta" (grupo próprio); rotas `DeleteAccount` e `DeleteAccountConfirm`; telas raiz `DeletionUncertain` e `DeletionIncomplete` no portão da sessão; `StateView tone="warning"` com `status`; função pura `deletionScreen` com testes. Detalhes de lógica: conexão conferida no toque; limite de 10 s contado **depois** da reautenticação aceita (antes disso, tempo esgotado = "Sem conexão com a internet.", como no Trocar senha); `usePreventRemove` sem diálogo durante a exclusão; a pendência "incerto" é guardada no aparelho (sobrevive ao fechar o app) e apagada quando a conferência decide; conferir ao voltar a conexão (`useConnection`) e ao abrir o app; sucesso e outro aparelho = sair, limpar o aparelho (S-DEL-6) e `reset` para o Login com o aviso; fechar `Alert`, folhas, visualizador e `InAppNotice` antes do `reset`. Mapeamentos só desta tela: senha errada → "Senha incorreta." no campo; `auth/too-many-requests` → `toUserMessage` atual.
    - **STEP-DEL-03:** `Button outline` "Baixar meus dados" com `isLoading`; "Continuar" desabilitado enquanto gera; cancelar a geração ao sair da tela; falha em Snackbar; `expo-file-system` + `expo-sharing` (já listados acima).
    - Nenhum token novo. Revisão do UI no fim dos três passos (temas, 200%, destrutivo identificado).
12. **Limpeza (STEP-DSG-12):** remover as imagens antigas (dependências: nenhuma sobrou); revisar o tema escuro e a fonte de 200% em todas as telas; botão de limpar do `SearchField` com 48 de toque. Especificação: "Passo 12 (STEP-DSG-12): limpeza final" acima.

## 10. Pendências e perguntas

Resolvidas na rodada 2 (ver [decisions.md](decisions.md#itens-antes-provisórios-agora-resolvidos-rodada-2-2026-12-10)): REQ Q4/Q5/Q6, badge de Pedidos, CON Q7, ACS Q9. Em 2026-12-14, Q5 (7 dias) e Q6 (30 dias) foram adiadas para o backlog (STEP-REQ-02) e entraram Q-REQ-2 = B, Q-REQ-3 = A e Q-CON-2 = B.

Perguntas em aberto para o `business-analyst-senior`:

1. ~~**Atalho "Enviar pedido" no chat somente leitura.** Quando um contato foi removido, o aviso oferece "Enviar pedido", que abre Adicionar contato com o e-mail preenchido. Para quem foi bloqueado, o envio cai em "Não é possível enviar um pedido para esta pessoa agora.", sem anunciar o bloqueio (o bloqueado não é avisado, mas pode percebê-lo aqui, S-CON-1). O atalho pode ficar?~~ **Respondida (requisitos):** o atalho fica (FR-CON-004, BR-CON-006, STEP-CON-03). Quem foi bloqueado vê "Não é possível enviar um pedido para esta pessoa agora." ao enviar; quem bloqueou vê "Você bloqueou {nome}." com "Desbloquear" (Q-CON-1 = A, 2026-12-12).
2. ~~**Proporção das imagens (ATT).**~~ **Respondida (requisitos, 2026-12-10):** a mensagem guarda `image.width` e `image.height` (BR-ATT-006); o balão nasce na proporção certa (screens.md §17.2).
3. ~~**Renomear grupo (GRP).**~~ **Respondida (requisitos, 2026-12-10):** só administradores, em Dados do grupo (FR-GRP-006, BR-GRP-008). Desenho no STEP-GRP-05.
4. ~~**Foto de grupo.**~~ **Respondida (requisitos, 2026-12-10):** sem foto; avatar de iniciais (BR-GRP-009).
5. ~~**Contagem em Enviados.** "Enviados (n)" conta só os pendentes não vencidos (até 30 dias)? Foi o que assumi.~~ **Respondida (BA, 2026-12-14):** conta todos os pendentes (BR-REQ-010). Um pedido recusado, ou removido por bloqueio, sai da lista e deixa de contar. **[Adiado em 2026-12-14]** Com a expiração (STEP-REQ-02), contará só os não vencidos.
6. ~~**Falha ao ler o perfil no login (SEC).** Se a leitura de `users/{uid}` falhar (sem internet, erro do servidor), o app não sabe se o perfil existe. Propus uma tela de erro com "Tentar de novo" e "Sair" ([screens.md §20](screens.md#20-complete-seu-cadastro-sec-step-sec-02)), em vez de mostrar "Complete seu cadastro". Confirmar.~~ **Respondida (BA, 2026-12-11):** confirmada como proposta, nova BR-SEC-004a em [security-hardening](../../requirements/security-hardening/README.md). "Perfil inválido" na leitura = falta `name`/`email`/`createdAt` ou tipos errados; `NameSchema` só na gravação (BR-SEC-004).
7. ~~**Pedido que some com o `Alert` de bloqueio aberto (STEP-CON-02).**~~ **Respondida (Q-CON-5 = A, 2026-12-17):** bloqueia mesmo assim, com o Snackbar normal.
8. ~~**Passo da variante "Você bloqueou {nome}." + "Desbloquear" no chat.**~~ **Respondida (B, 2026-12-17):** STEP-CON-03. No STEP-CON-02 o chat mostra só "Vocês não são mais contatos." sem botão. Também decididas: Q-CON-3 = A e Q-CON-4 = A ([screens.md §21.10](screens.md#2110-perguntas-respondidas-em-2026-12-17)).
9. ~~**Depois de enviar pelo atalho "Enviar pedido" (STEP-CON-03).**~~ **Respondida (A, 2026-12-17):** volta para o chat, que já mostra "Pedido enviado", com o Snackbar de sucesso sem "Ver enviados". [screens.md §22.7](screens.md#227-perguntas-respondidas-em-2026-12-17-1a-2a).
10. ~~**"Pedido enviado" pode ser tocado? (STEP-CON-03).**~~ **Respondida (A, 2026-12-17):** só status, sem toque.
11. ~~**Espera de 60 s com o app reaberto (STEP-ACS-02).**~~ **Respondida (A, 2026-12-17):** só na memória. [screens.md §11.8](screens.md#118-perguntas-respondidas-em-2026-12-17-1a-2a-3b).
12. ~~**A espera começa no envio automático do cadastro?**~~ **Respondida (A):** não, só depois de "Reenviar e-mail".
13. ~~**Conferir a confirmação quando o app volta para a frente?**~~ **Respondida (B):** sim; o banner some sozinho, como num "Já confirmei" confirmado (screens.md §11.7).
14. ~~**Tempo esgotado depois da reautenticação (STEP-ACS-03).**~~ **Respondida (B, 2026-12-17, "1B 2A"):** mensagem própria "Não foi possível confirmar a troca. Se a senha atual não funcionar mais, use a nova."; sem internet antes disso continua "Sem conexão com a internet.". [screens.md §14.9](screens.md#149-perguntas-respondidas-em-2026-12-17-1b-2a).
15. ~~**Outros aparelhos depois de trocar a senha (STEP-ACS-03).**~~ **Respondida (A):** não avisar; o Snackbar continua "Senha alterada.".
16. ~~**Editar perfil sem resposta em 10 s (STEP-PRF-01).**~~ **Respondida (B, 2026-12-17, "1B 2A"):** "Não foi possível confirmar a alteração. Se a conexão voltar, o novo nome será salvo.", continuando na tela; sem internet no toque continua "Sem conexão com a internet.". [screens.md §13.10](screens.md#1310-perguntas-respondidas-em-2026-12-17-1b-2a).
17. ~~**Nome na conversa somente leitura com pedido pendente (STEP-PRF-01).**~~ **Respondida (A):** sempre o nome do resumo com iniciais (BR-PRF-005).
18. ~~**Falha ao gravar com nome e foto juntos (STEP-PRF-02).**~~ **Respondida (B, 2026-12-18, "1B 2A 3B 4A"):** duas gravações separadas, cada uma com sua mensagem; o nome pode ficar salvo e a foto não. [screens.md §13.11.4](screens.md#13114-salvar-sair-sem-salvar-e-sucesso).
19. ~~**Tela depois da falha ao salvar a foto.**~~ **Respondida (A):** o perfil mantém a foto anterior; a tela mantém a nova escolha.
20. ~~**Tempo esgotado com foto.**~~ **Respondida (B):** texto pelo que mudou; o do nome continua o aprovado.
21. ~~**"Remover foto" sem confirmação.**~~ **Respondida (A):** sem `Alert`.
22. ~~**Depois de remover ou bloquear pelo Perfil do contato (STEP-PRF-03).**~~ **Respondida (A, 2026-12-18, "22A 23A 24A"):** continua no perfil, que passa a "Vocês não são mais contatos.", com o Snackbar. [screens.md §12.10](screens.md#1210-perguntas-respondidas-em-2026-12-18-22a-23a-24a).
23. ~~**"Bloquear {nome}" no perfil de quem não é mais contato.**~~ **Respondida (A):** some, como diz o requisito.
24. ~~**Texto no perfil quando eu bloqueei a pessoa.**~~ **Respondida (A):** "Vocês não são mais contatos.".
25. ~~**A data "há 2 dias" do pedido também abre o perfil? (STEP-PRF-04)**~~ **Respondida (A, 2026-12-18, "25A 26A"):** a parte de cima inteira do item (avatar, nome, e-mail e data) é uma área só. [screens.md §12.11.9](screens.md#12119-perguntas-respondidas-em-2026-12-18-25a-26a).
26. ~~**Perfil aberto de Pedidos, aceitei e depois a pessoa deixou de ser contato: qual texto? (STEP-PRF-04)**~~ **Respondida (A):** "Vocês não são mais contatos.", como no STEP-PRF-03; o texto da BR-PRF-015 é ajustado pelo `business-analyst-senior`.
27. ~~**Ícone de foto na prévia quando há legenda (STEP-ATT-01).**~~ **Respondida (A, 2026-12-18, "27A 28A"):** o ícone aparece com "Foto" e com a legenda. A FR-ATT-003 diz "'Foto' com um ícone, ou a legenda".
    - **A (recomendada):** o ícone aparece nos dois casos: "[ícone] Foto" e "[ícone] Vista do escritório novo". A pessoa sabe que é uma foto mesmo com legenda; é o padrão dos apps de mensagem.
    - **B:** ícone só com "Foto"; com legenda, só o texto (parece uma mensagem de texto comum).
    - O design e as imagens seguem a A.
28. ~~**Tempo máximo para baixar a imagem (STEP-ATT-01).**~~ **Respondida (A, 2026-12-18, "27A 28A"):** 15 s. Os requisitos não dão um limite para o download.
    - **A (recomendada):** 15 s, o mesmo prazo do envio (S-DLV-2, S-ATT-2); depois disso, o balão mostra "Não foi possível carregar a imagem. Tocar para tentar de novo." Uma imagem de 150 KB leva menos de 5 s em 4G.
    - **B:** sem limite: o indicador gira até o Firebase responder ou falhar (numa rede ruim, pode girar por muito tempo sem retorno).
    - **C:** 30 s.
    - O design segue a A. Sem conexão no toque, o erro aparece na hora em qualquer opção.
29. ~~**P-PSH-D1. Mensagens que chegam quando a conexão volta (STEP-PSH-01).**~~ **Respondida (A, 2026-12-21, "1A 2A 3B"):** sem aviso na volta da conexão; só contadores e listas mudam (BR-PSH-006, FR-PSH-004).
30. ~~**P-PSH-D2. Aviso com menu, prévia de imagem, visualizador ou `Alert` aberto (STEP-PSH-01).**~~ **Respondida (A):** nenhum aviso enquanto um deles estiver aberto, nem depois de fechar; o evento fica só nos contadores (BR-PSH-007, FR-PSH-004).
31. ~~**P-PSH-D3. Pedido recebido com Pedidos → Recebidos na tela (STEP-PSH-01).**~~ **Respondida (B):** o aviso aparece normalmente; só o chat da própria conversa suprime avisos (BR-PSH-008).
32. ~~**P-PRS-D1. Formato do "visto por último" de 2 a 6 dias e de outro ano (STEP-PRS-01).**~~ **Respondida (B, 2026-12-21, "todas as recomendadas"):** formatos da BR-UNR-004, iguais às listas: "visto por último terça às 14:05" e "visto por último em 05/11/2026 às 14:05".
33. ~~**P-PRS-D2. Mudar a privacidade sem conexão (STEP-PRS-01).**~~ **Respondida (A):** exige conexão no toque; a chave não muda e aparece "Sem conexão com a internet.".
34. ~~**P-MSG-D1. Indicar não lidas na linha "Arquivadas (n)" (STEP-MSG-04).**~~ **Respondida (C):** "Arquivadas (n)" em negrito quando alguma arquivada tem não lidas, sem número a mais; o leitor de tela diz "com mensagens não lidas". **Substituída em 2026-12-21 pela D-MSG-1 do usuário (D43):** linha "Arquivadas" com um contador de conversas arquivadas com não lidas.

35. ~~**P-GRP-D1. Nome novo na mensagem "renomeou o grupo" (STEP-GRP-03).**~~ **Resolvida pelo modelo de dados (DM-9, G6, 2026-12-25):** a mensagem `groupRenamed` guarda `name` (o nome novo). O texto fica completo: "{ator} renomeou o grupo para "{nome}"". Se `name` faltar (dado anômalo), o app mostra "{ator} renomeou o grupo".
36. ~~**P-GRP-D2. Prévia em Conversas quando a última mensagem é de sistema (STEP-GRP-03).**~~ **Respondida (A, 2026-12-25, "todas recomendadas"):** o app lê a mensagem pelo `lastMessageId` e mostra o texto do chat. O resumo da conversa guarda só `lastMessageType: 'system'` e `lastSenderUid`, sem o `event` nem o alvo; o app não tem como escrever "Diego Rocha saiu" só com ele.
    - **A (recomendada):** o app lê a mensagem pelo `lastMessageId` (uma leitura por mudança, guardada na memória) e mostra o mesmo texto do chat. Sem mudança de dados: é a mesma leitura por id que o modelo já prevê para os avisos de sistema (write-sets, "Leituras do grupo no app"). Enquanto lê, a linha fica vazia com a altura reservada.
    - **B:** um rótulo fixo, "Novidade no grupo", sem ler a mensagem.
    - **C:** o resumo passa a guardar `lastEvent` e `lastTargetUid` (mudança de dados e de regras).
    - O design e as imagens seguem a A.
37. ~~**P-GRP-D3. "Você" nas mensagens de sistema (STEP-GRP-03).**~~ **Respondida (A, 2026-12-25):** "Você"/"você" quando sou o ator ou o alvo. A BR-GRP-004 traz os textos com {ator} e {nome}; não diz o que mostrar quando sou eu.
    - **A (recomendada):** "Você criou o grupo", "Bruno adicionou você", "Você saiu" (como o aviso do app, "{ator} adicionou você.").
    - **B:** sempre o nome, inclusive o meu ("Ana Souza criou o grupo").
    - O design segue a A.
38. ~~**P-GRP-D4. Marcar as mensagens de quem eu bloqueei no grupo (STEP-GRP-03).**~~ **Respondida (A, 2026-12-25):** sem marca. A FR-GRP-005 só diz que continuo vendo as mensagens.
    - **A (recomendada):** sem marca; aparecem como as de qualquer membro que não é contato.
    - **B:** um ícone `ban-outline` pequeno ao lado do nome, só para mim, lembrando que bloqueei a pessoa.
    - O design segue a A.

39. ~~**P-GRP-D5. Dados do grupo para quem saiu (STEP-GRP-04).**~~ **Respondida (A, 2026-12-26, "todas recomendadas").** Com a Q-DM-8 = B, quem saiu só lê os membros que entraram antes da saída; a lista ficaria incompleta.
    - **A (recomendada):** só avatar, nome e "Você não faz mais parte deste grupo.", sem lista.
    - **B:** a lista dos membros que dá para ler, com o título "Membros quando você saiu".
    - O design segue a A.
40. ~~**P-GRP-D6. Mensagem da confirmação de saída (STEP-GRP-04).**~~ **Respondida (A, 2026-12-26, "todas recomendadas").** O requisito só dá o título "Sair do grupo {nome}?".
    - **A (recomendada):** acrescentar uma linha de consequência: "Você deixará de receber as mensagens deste grupo.", mais "{nome} passará a ser administrador." (último administrador) ou "Você é o último membro. O grupo será encerrado." (último membro).
    - **B:** só o título.
    - O design segue a A.
41. ~~**P-GRP-D7. Menos de 2 contatos ao abrir "Novo grupo" (STEP-GRP-04).**~~ **Respondida (A, 2026-12-26, "todas recomendadas").** O requisito não cobre.
    - **A (recomendada):** estado vazio "Contatos insuficientes" / "Para criar um grupo, você precisa de pelo menos 2 contatos." com "Adicionar contato".
    - **B:** esconder "Novo grupo" da folha "Nova conversa" enquanto houver menos de 2 contatos.
    - O design segue a A.
42. ~~**P-MSG-D2. "Editar" em conversa somente leitura (STEP-MSG-02).**~~ **Respondida (A, 2026-12-26, "todas recomendadas").** Contato removido, bloqueio, ou grupo de que saí: a regra de edição exige poder enviar, então a gravação seria recusada.
    - **A (recomendada):** "Editar" não aparece; se a conversa fica somente leitura durante a edição, a edição termina sem gravar.
    - **B:** "Editar" aparece e a tentativa mostra "Não foi possível editar a mensagem. Tente de novo.".
    - O design segue a A.
43. ~~**P-PRS-D3. Editar uma mensagem envia "digitando"? (STEP-PRS-02 com STEP-MSG-02)**~~ **Respondida (A, 2026-12-26, "todas recomendadas").** O requisito fala só de digitar uma mensagem.
    - **A (recomendada):** não; "digitando" anuncia mensagem nova, e a edição não gera mensagem nova.
    - **B:** sim, como qualquer digitação no campo.
    - O design segue a A.

44. **P-GRP-D8. Confirmar "Tornar administrador" (STEP-GRP-05).** O fluxo da FR-GRP-007 vai direto da folha à promoção, e a promoção não pode ser desfeita (BR-GRP-012).
    - **A (recomendada):** `Alert` "Tornar {nome} administrador?" / "{nome} poderá adicionar e remover membros, renomear o grupo e tornar outros administradores. Isso não pode ser desfeito." / "Cancelar" e "Tornar administrador".
    - **B:** sem confirmação; promove ao tocar no item.
    - O design segue a A.
45. **P-GRP-D9. Remover quando o grupo tem 3 membros (STEP-GRP-05).** A BR-GRP-001 fala de 3 a 20 membros, mas sair deixa o grupo com menos (até encerrar). Não está dito se remover pode deixar o grupo com 2.
    - **A (recomendada):** pode, como sair; o grupo continua com 2.
    - **B:** não pode; "Remover do grupo" some (ou mostra "Um grupo precisa ter pelo menos 3 membros.") quando há 3 membros.
    - O design segue a A.
46. **P-MSG-D3. "Apagar para todos" quando a conexão cai depois do toque (STEP-MSG-03).** A S-MSG-3 diz que esse caso é definido no STEP-MSG-03, que não o define.
    - **A (recomendada):** como a edição (Q-DM-9): o balão vira "Mensagem apagada" na hora; aos 10 s, "Sem conexão com a internet."; se o servidor recusar quando a conexão voltar, o conteúdo volta e aparece "O prazo para esta ação expirou." (ou a falha neutra, se o prazo não venceu).
    - **B:** o balão fica num estado "Apagando…" até o servidor confirmar.
    - O design segue a A.
47. **P-PRS-D4. ✓✓ em conversa somente leitura (STEP-PRS-03).** Contato removido, bloqueio ou grupo de que saí: o requisito não diz o que as minhas mensagens mostram.
    - **A:** 1:1 continua mostrando ✓✓ como as regras permitirem; grupo de que saí, só ✓.
    - **B (recomendada):** só ✓ em qualquer conversa somente leitura (sem listeners de `chatReads`), como a presença e o "digitando". Evita que quem bloqueei veja quando abro a conversa.
    - **C:** sem ícone de status em conversa somente leitura.
    - O design segue a B. Pede também a confirmação do `data-architect-nosql-senior` (regra de leitura de `chatReads` para quem saiu).

48. ~~**P-DEL-D1. Perfil do contato aberto quando a conta é excluída (STEP-DEL-01).**~~ **Respondida (A, 2026-12-27, "todas recomendadas"):** passa a "Usuário excluído" + "Esta conta foi excluída.", sem e-mail e sem ações ([screens.md §16.5](screens.md#165-perguntas-respondidas-em-2026-12-27-todas-recomendadas)).
49. ~~**P-DEL-D2. Subtítulo do cabeçalho da conversa com conta excluída (STEP-DEL-01).**~~ **Respondida (A):** sem subtítulo; o texto fica só no aviso. A presence §9 deve ser alinhada pelo `business-analyst-senior`.
50. ~~**P-DEL-D3. Grupos no texto "Será apagado" (STEP-DEL-02).**~~ **Respondida (A):** "…, sua lista de conversas e sua participação nos grupos." Protótipo e imagens atualizados.
51. ~~**P-DEL-D4. Conferência do resultado incerto que falha com internet (STEP-DEL-02).**~~ **Respondida (A):** continua na tela e tenta de novo na próxima volta da conexão ou abertura do app, sem botão.

**Suposições da onda 16 (seguem o padrão existente; confirmar com o `business-analyst-senior`):**
- Remover alguém que já saiu ou foi removido por outro administrador no mesmo instante: sem efeito e sem erro, como a S-GRP-1 e "adicionar quem já é membro" (§9).
- "Você não é mais administrador." vale para todas as ações de administrador (adicionar, remover, renomear, promover), não só para remover e promover.
- "Apagar para todos" não muda a data, a ordem nem o contador de não lidas da conversa (como a BR-MSG-009).
- Textos de retorno criados pelo design: "{nome} agora é administrador.", "Membro removido.", "Membro adicionado." / "{n} membros adicionados.", "Nome do grupo atualizado.", "Não foi possível renomear o grupo. Tente de novo.", "Não foi possível adicionar os membros. Tente de novo.", "Não foi possível remover o membro. Tente de novo.", "Não foi possível tornar {nome} administrador. Tente de novo.", "Os novos membros verão só as mensagens a partir da entrada.", "Nenhum contato para adicionar".
