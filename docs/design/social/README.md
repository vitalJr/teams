# Prosa: área social (fase 5) — design

> Responsável: `ui-designer-senior`. Criado em 2026-12-28 (STEP-SOC-00, parte de design). **Revisado em 2026-12-29** para a nova navegação principal (FR-SOC-018, BR-SOC-017, Q-SOC-3 a 8 = A): §3, §5 (SOC-02, 03, 04, 06 e o novo STEP-SOC-11), §6, §7, §9, §10, §11 e §12. **2026-12-30:** revisão do UI do STEP-SOC-10, parte 1 (§5, STEP-SOC-10) e §12.
> Requisitos: [`docs/requirements/social`](../../requirements/social/README.md) (FR-SOC-001 a 018, BR-SOC-001 a 018, S-SOC-1 a 19 confirmadas). Dados: `docs/data-model/` (DM-15, em paralelo; este documento não define dados).
> Base: design system do [design-refresh](../design-refresh/README.md) (tokens, componentes e padrões). Tokens novos: [`tokens/social.ts`](tokens/social.ts) (só tamanhos; **nenhuma cor nova**). Protótipo: [`prototype/index.html`](prototype/index.html) (`?s=<tela>&t=light|dark`). PDF para clientes: [social-design.pdf](social-design.pdf).

## 1. Visão geral

- **Objetivo:** uma área social "inspirada no Orkut, diferente do Instagram": perfil rico, recados, depoimentos, visitantes, postagens com 1 foto, curtidas e comentários, vistos só pelos contatos.
- **Usuários:** as mesmas pessoas que já conversam no Prosa, com seus contatos mútuos.
- **Plataformas:** iOS e Android no Expo Go, retrato, temas claro e escuro, textos em pt-BR, fonte do sistema e Ionicons.
- **Fora desta fase (sem nenhuma ação na UI):** editar recado, comentário ou postagem (S-SOC-2 e 3: apagar e escrever de novo). **Depoimento continua editável** pelo autor (11A, FR-SOC-005).

## 2. Direção visual

| Orkut (o que inspira) | Instagram (o que evitamos) | Como fica no Prosa |
|---|---|---|
| Página de perfil em "caixas" com seções | Grade de fotos quadradas como perfil | Perfil é uma coluna de **cartões de seção** (Sobre, Recados, Depoimentos, Fotos, Postagens), cada um com ícone, título e "Ver todos" |
| Foto de perfil retangular, "cartão de visita" | Avatar redondo com anel de stories | **Retrato** quadrado de cantos arredondados (96, `radius.lg`) ao lado do nome e do Humor entre aspas |
| Recados e depoimentos como texto | Foto em tela cheia, texto secundário | Texto primeiro; foto **dentro** do cartão, na proporção original, sem recorte, até 320 de altura |
| Nomes como links | Coração e toque duplo | **"Curtir" com polegar** e rótulo, sem toque duplo; contagens em texto ("12 curtidas · 3 comentários") |
| Depoimento com destaque | — | Citação com borda esquerda `primary` (cartão com o ícone `chatbox-ellipses-outline`) |

Mantém o roxo da marca (`primary`), superfícies neutras (60-30-10) e os cantos e sombras do design-refresh. Nenhuma cor nova.

## 3. Navegação e a aba Novidades

<img src="images/soc11-nav-flow.png" alt="Fluxo: Novidades, ícone de conversas, Conversas, Chat" width="640">

**Mapa de navegação depois do STEP-SOC-11 (BR-SOC-017):**

```
Tela inicial (login, app aberto do zero, sair e entrar) = aba Novidades
Abas: Novidades · Contatos · Pedidos · Conta            (Conversas sai da barra)
Novidades
  ├─ ícone de conversas (canto superior direito) ─► Conversas (pilha, sem abas)
  │     ├─ Buscar · Arquivadas ─► Arquivadas ─► Chat
  │     ├─ "Nova conversa" ─► ActionSheet: Novo grupo ─► Nome do grupo ─► Chat do grupo │ Adicionar contato
  │     └─ conversa ─► Chat ─► Voltar ─► Conversas ─► Voltar ─► Novidades
  ├─ "Nova postagem" (modal) │ Postagem (comentários) ─► Curtidas
  └─ avatar "Meu perfil" ─► Perfil social (meu)
Faixa de mensagem / pedido aceito (qualquer tela) ─► Chat direto ─► Voltar ─► tela de origem (S-SOC-16)
Contatos ─► "Enviar mensagem" / perfil ─► Chat (como hoje)
Voltar do Android: na aba Novidades → app vai para o segundo plano (S-SOC-15); em Conversas → Novidades
Perfil social (contato: Contatos, chat, nome numa postagem/recado; meu: avatar em Novidades; até o SOC-04, Conta ─► Ver meu perfil)
  ├─ Sobre (SOC-01) · Visitantes recentes (só o meu, SOC-08)
  ├─ Recados ─► Recados de {nome} | Meus recados (SOC-02)
  ├─ Depoimentos ─► Depoimentos de {nome} | Meus depoimentos (Aprovados/Pendentes) ─► Escrever / Editar depoimento (SOC-03)
  ├─ Fotos ─► Fotos de {nome} ─► visualizador ─► Ver postagem (SOC-07)
  └─ Postagens (lista no fim do perfil, SOC-04)
Conta ─► Editar perfil (SOC-01) · Privacidade ─► Compartilhar minhas visitas (SOC-08)
"…" ou toque longo em conteúdo de outra pessoa ─► Denunciar ─► Denunciar {tipo} (SOC-09)
```

**Barra de abas por fase (item 7):**

| Fase | Abas (da esquerda para a direita) | Tela inicial |
|---|---|---|
| Até o STEP-SOC-04 | Conversas · Contatos · Pedidos · Conta (sem mudança) | Conversas |
| STEP-SOC-04 até o SOC-11 | Conversas · **Novidades** · Contatos · Pedidos · Conta (5 abas) | Conversas |
| Depois do STEP-SOC-11 | **Novidades** · Contatos · Pedidos · Conta (4 abas) | Novidades |

- **Nome (Q-SOC-8 = A):** "Novidades" no rótulo da aba e no título grande do cabeçalho. Ícone `newspaper-outline` (inativa) / `newspaper` (ativa), no mesmo `TabBarIcon` das outras abas.
- **Posição provisória: 2ª, logo depois de Conversas** (antes era 4ª). No SOC-11 basta tirar a primeira aba: Novidades "escorrega" para a 1ª posição e Contatos, Pedidos e Conta mantêm a ordem relativa. Conversas continua a primeira até lá (FR-SOC-016).
- **Badge da aba:** `Badge` padrão com o número de depoimentos pendentes (S-SOC-9), some com 0, "99+" acima de 99; igual nas duas fases. Até o SOC-04, o mesmo número fica na linha "Ver meu perfil" da Conta.
- Com 4 abas, cada aba fica com ¼ da largura (rótulos sem corte em 200%, `maxFontScale.fixed`). Badge de Pedidos sem mudança.

## 4. Padrões comuns (valem para todos os passos)

| Situação | Comportamento |
|---|---|
| Carregando | Skeleton depois de `motion.skeletonDelayMs` (perfil: retrato + 2 cartões; listas: cartões de postagem ou itens). |
| Erro ao carregar (inclusive sem conexão na 1ª carga) | `ErrorState` com "Tentar de novo". |
| Sem conexão (S-SOC-13) | `ConnectionBanner` no topo das telas sociais; o que já carregou continua na tela. Toque numa ação: não grava, sem fila. Ações rápidas (curtir, apagar, aprovar, recado, comentário) → Snackbar "Sem conexão com a internet." (`cloud-offline-outline`); telas de formulário (Editar perfil, Nova postagem, Depoimento, Denunciar) → `InlineMessage` acima do botão. O texto digitado fica. |
| Sem resposta em 15 s | "Não foi possível {enviar o recado / publicar / comentar / salvar}. Tente de novo." no mesmo lugar acima; texto fica. |
| Intervalo mínimo (S-SOC-7) | Recado: Snackbar "Aguarde alguns segundos para enviar outro recado." · comentário: "Aguarde alguns segundos para comentar de novo." · postagem: `InlineMessage` warning "Aguarde alguns segundos para publicar de novo.". Sem contagem regressiva (como D51). |
| Limites de texto (S-SOC-6) | `maxLength` no campo (não aceita mais). Perfil rico: contador "n/limite" sempre visível. Recado, depoimento, postagem e comentário: contador a partir de 90% (`social.counterFrom`). No limite, o contador fica `onSurface` semibold (não é erro). Vazio ou só espaços: botão de envio desabilitado. |
| Ações de um item | "…" (`IconButton`, 48) no canto do item **e** toque longo abrem o mesmo `ActionSheet`, que mostra só o permitido: "Apagar {tipo}" (destrutivo), "Editar depoimento" (só autor), "Denunciar" (SOC-09). Sem itens, sem "…". As mesmas ações em `accessibilityActions`. **Sem título no `ActionSheet`** (decidido no STEP-SOC-09, vale para todos os itens): igual aos outros `ActionSheet` do app; o "Recado de {nome}" do protótipo é só ilustrativo. |
| Apagar | Sempre `Alert` destrutivo ("Apagar {tipo}?" · "Some para todos. Não é possível desfazer." · Cancelar / Apagar), inclusive o próprio conteúdo (sem desfazer, BR-DSG-004). Depois: Snackbar "{Tipo} apagado(a)." |
| Autor que não é meu contato (8A) | Avatar de iniciais, nome em `onSurface` (não tocável). Contato: foto, nome em `primary`, toque abre o perfil. Bloqueados (nos dois sentidos) não aparecem. |
| Conteúdo apagado com a tela aberta | Some em até 5 s; ação sobre ele → Snackbar "Este conteúdo não existe mais." (postagem: "Esta postagem não existe mais."; depoimento: "Este depoimento não existe mais."). |
| Perda de acesso com o perfil aberto (FR-SOC-002) | Em até 5 s os cartões somem e o perfil volta ao estado já existente: "Vocês não são mais contatos." (aviso `warning`), bloqueado, ou "Usuário excluído" (D58). Telas filhas abertas (Recados, Postagem…) mostram o mesmo estado. |
| Avisos no app (BR-SOC-013) | `InAppNotice` existente: "Novo recado de {nome}" + texto · "Novo depoimento de {nome}" / "{nome} editou o depoimento" + "Aguardando sua aprovação." · "{nome} comentou sua postagem" + texto. Toque abre Meus recados / Meus depoimentos (Pendentes) / a Postagem. Sem aviso para curtida, visita e postagem. **Sem faixa quando a tela de destino é a visível** (Q-SOC-7 = A): o item entra ao vivo, ver a linha abaixo. |
| Item novo com a tela de destino aberta (BR-SOC-013, item 8) | Em Meus recados, Meus depoimentos e na minha Postagem o item novo entra **em até 5 s, sem recarregar e sem faixa**. (1) **Onde:** recado e depoimento no topo; comentário no fim da lista carregada. (2) **Marca:** `StatusTag` `info` **"Novo"** ao lado da data (texto, não só cor), até a pessoa sair da tela. (3) **Entrada:** só fade, opacidade 0 → 1 em `motion.duration.normal`, sem animar a altura (vale para recados, depoimentos e comentários; aceito pelo usuário no STEP-SOC-02); com "Reduzir movimento", aparece sem animação. (4) **Posição da lista:** se o lugar onde o item entra está visível, ele entra ali e o resto desce (recado/depoimento) ou fica (comentário); se a pessoa rolou e o lugar não está visível, a lista **não pula** (depoimentos: sem pílula, ver SOC-03) (posição mantida) e aparece a pílula `NewPostsPill`: "1 novo recado" / "{n} novos recados" no topo (seta para cima) ou "1 novo comentário" / "{n} novos comentários" acima do composer (seta para baixo, padrão do `NewMessagesButton`); o toque rola até o item e a pílula some quando ele fica visível. (5) **Contadores:** "Pendentes ({n})" e "{n} comentários" atualizam junto. (6) **Teclado e foco:** nada muda no campo em edição; o foco não se move. (7) **Leitor de tela:** anúncio único e educado: "Novo recado de {nome}" / "Novo depoimento de {nome}" / "Novo comentário de {nome}". |
| Datas | Formato da BR-UNR-004: "Hoje, 10:12", "Ontem, 21:40", "12 de dez.". |

## 5. Telas por passo

### STEP-SOC-01 — Perfil rico e perfil social

<img src="images/soc01-profile-contact-light.png" alt="Perfil do contato" width="200"> <img src="images/soc01-profile-contact-dark.png" alt="Perfil do contato, escuro" width="200"> <img src="images/soc01-profile-loading-light.png" alt="Carregando" width="200"> <img src="images/soc01-profile-offline-light.png" alt="Erro sem conexão" width="200">

<img src="images/soc01-profile-lost-access-light.png" alt="Não são mais contatos" width="200"> <img src="images/soc01-my-profile-empty-light.png" alt="Meu perfil vazio" width="200"> <img src="images/soc01-account-view-my-profile-light.png" alt="Conta com Ver meu perfil" width="200">

**Perfil social** (substitui o conteúdo do Perfil do contato do PRF-03; mesma rota):
- **Topo (`SocialProfileHero`):** retrato 96 (foto ou iniciais), nome `headline`, Humor `body` itálico `onSurfaceVariant` entre aspas (some se vazio) e o botão principal: contato → "Enviar mensagem" (`filled sm`); meu → "Editar perfil" (`outline sm`). "Remover contato" e "Bloquear {nome}" vão para o "…" do cabeçalho (mesmas confirmações do CON), porque a página agora é longa.
- **Cartão "Sobre"** (`person-outline`): "Sobre mim" e "Interesses" com rótulo `caption` maiúsculo. Campo vazio não aparece; os dois vazios escondem o cartão. Contato com tudo vazio e sem outras seções: linha `bodySmall` "{nome} ainda não preencheu o perfil.". Meu perfil vazio: cartão "Conte um pouco sobre você" com "Preencher perfil".
- **Pedido pendente:** tela do PRF-04 sem mudança (só nome e foto). **Conta excluída:** "Usuário excluído" (D58).
- **Estados:** carregando (skeleton), erro/sem conexão (`ErrorState` "Não foi possível carregar o perfil" + "Tentar de novo"), perda de acesso (§4).
- **Conta → "Ver meu perfil"** (`person-circle-outline`, 1ª linha do grupo Conta) até o SOC-04, quando sai (o caminho passa a ser a aba).

<img src="images/soc01-edit-profile-light.png" alt="Editar perfil" width="200"> <img src="images/soc01-edit-profile-dark.png" alt="Editar perfil, escuro" width="200"> <img src="images/soc01-edit-profile-limit-offline-light.png" alt="Limite e sem conexão" width="200">

**Editar perfil** (tela do PRF-01/02 ampliada): abaixo de "Nome", `TextField` "Humor" (1 linha, 60), "Sobre mim" (multilinha, 500, 4 linhas visíveis) e "Interesses" (multilinha, 200), cada um com contador "n/limite". Placeholders: "Como você está hoje?", "Conte um pouco sobre você", "Do que você gosta?". "Salvar" habilitado quando qualquer campo muda; espaços nas pontas saem ao salvar; "Descartar alterações?" ao sair; sucesso "Perfil atualizado."; sem conexão: `InlineMessage` "Sem conexão com a internet.".

### STEP-SOC-02 — Recados

<img src="images/soc02-scraps-light.png" alt="Recados de Ana" width="200"> <img src="images/soc02-scraps-dark.png" alt="Recados, escuro" width="200"> <img src="images/soc02-scraps-empty-light.png" alt="Sem recados" width="200"> <img src="images/soc02-scraps-sending-light.png" alt="Enviando" width="200">

<img src="images/soc02-scraps-cooldown-light.png" alt="Intervalo" width="200"> <img src="images/soc02-my-scraps-light.png" alt="Meus recados" width="200"> <img src="images/soc02-my-scraps-sheet-light.png" alt="Ações do recado" width="200"> <img src="images/soc02-scrap-delete-confirm-dark.png" alt="Confirmar apagar, escuro" width="200"> <img src="images/soc02-inapp-notice-light.png" alt="Aviso no app" width="200">

<img src="images/soc02-my-scraps-live-light.png" alt="Recado novo ao vivo" width="200"> <img src="images/soc02-my-scraps-live-dark.png" alt="Recado novo ao vivo, escuro" width="200"> <img src="images/soc02-my-scraps-live-scrolled-light.png" alt="Recado novo com a lista rolada" width="200">

- **Cartão no perfil** (`chatbox-outline`): 2 recados mais recentes, "Escrever recado" (`tonal sm`, só contato; abre a tela com o campo em foco) e "Ver todos". Vazio: "Nenhum recado ainda.".
- **Tela "Recados de {nome}" / "Meus recados":** campo de recado **no topo** (a lista é do mais novo para o mais antigo): multilinha "Escreva um recado para {nome}…" + "Enviar" (`filled sm`, desabilitado vazio; "Enviando…" durante). No meu perfil não há campo (S-SOC-1). Itens (`SocialItem` variante `scrap`): avatar 48, nome, data, texto; "…" quando há ação. Fim da lista: "Ver mais recados" (`Button text`, páginas de 20).
- **Enviado:** o recado entra no topo e o campo limpa. **Erros:** intervalo, sem conexão, 15 s e "Não foi possível enviar o recado." (bloqueio no meio) em Snackbar; o texto fica.
- **Apagar:** dono apaga qualquer recado; autor o próprio; terceiros não veem "Apagar".
- **Recado novo com Meus recados aberta (BR-SOC-013):** sem faixa; entra no topo com a tag "Novo"; com a lista rolada, pílula "1 novo recado" (§4). Em Recados de {nome} (perfil de outra pessoa) a faixa aparece normalmente.

### STEP-SOC-03 — Depoimentos

<img src="images/soc03-my-testimonials-pending-light.png" alt="Pendentes" width="200"> <img src="images/soc03-my-testimonials-pending-dark.png" alt="Pendentes, escuro" width="200"> <img src="images/soc03-my-testimonials-approved-light.png" alt="Aprovados" width="200"> <img src="images/soc03-testimonial-changed-light.png" alt="Alterado enquanto aprovava" width="200">

<img src="images/soc03-testimonials-contact-light.png" alt="Visão do autor" width="200"> <img src="images/soc03-testimonials-empty-light.png" alt="Sem depoimentos" width="200"> <img src="images/soc03-testimonial-write-light.png" alt="Escrever" width="200"> <img src="images/soc03-testimonial-edit-light.png" alt="Editar" width="200">

<img src="images/soc03-my-profile-light.png" alt="Meu perfil com pendentes" width="200"> <img src="images/soc03-account-badge-light.png" alt="Badge em Ver meu perfil" width="200"> <img src="images/soc03-my-testimonials-live-light.png" alt="Depoimento novo ao vivo" width="200"> <img src="images/soc03-my-testimonials-live-dark.png" alt="Depoimento novo ao vivo, escuro" width="200">

- **Cartão no perfil** (`chatbox-ellipses-outline` do Ionicons; sem glifo de aspas, aceito no STEP-SOC-03): o aprovado mais recente em citação, botão "Escrever depoimento" ou "Editar meu depoimento" (contato) e "Ver todos". No meu, `StatusTag` warning "{n} pendentes" ao lado do título; "Ver todos" abre em Pendentes quando há algum.
- **Meus depoimentos:** `SegmentedControl` "Aprovados" | "Pendentes ({n})". Pendente: texto + "Aprovar" (`tonal sm`, `checkmark`) e "Apagar" (`text sm` destrutivo, com `Alert` "O depoimento some e {nome} poderá escrever outro."). Aprovado: "…" → "Apagar depoimento". Pendente, a partir do SOC-09: "Aprovar" e "Apagar" continuam na linha e o item ganha "…" só com "Denunciar" (também em `accessibilityActions`). Sucesso: Snackbar "Depoimento aprovado.". Recusas: "Este depoimento foi alterado. Confira de novo." (o texto novo aparece no item) e "Este depoimento não existe mais." (item sai). Tag "Editado" só se o DM-15 tiver essa informação; senão, não aparece.
- **Depoimento novo ou editado com Meus depoimentos aberta (BR-SOC-013):** sem faixa; entra no topo de Pendentes com a tag "Novo" e "Pendentes ({n})" soma 1 (o editado sai de Aprovados, se estava lá). Com o segmento Aprovados à vista, só o número de Pendentes muda (a tela é a mesma; sem faixa). **Sem pílula "{n} novos"** para depoimentos (aceito no STEP-SOC-03): a chegada ao vivo é só fade + tag "Novo" + "Pendentes ({n})" atualizado.
- **Textos:** sempre com o nome da pessoa ({nome}), nunca "dele(a)" / "ele(a)" (aceito no STEP-SOC-03).
- **Depoimentos de {nome} (contato):** meu depoimento no topo com `StatusTag` "Aguardando aprovação" e `InlineMessage` "Seu depoimento aparece para os contatos de {nome} depois que {nome} aprovar."; depois os aprovados. Botão no fim: "Escrever depoimento" ou "Editar meu depoimento". Vazio: "Nenhum depoimento ainda" + "Escrever depoimento".
- **Escrever / Editar depoimento** (modal): "Cancelar" | título | "Enviar"/"Salvar" (`filled sm`). Cabeçalho "Para {nome}" com "Aparece no perfil de {nome} depois que {nome} aprovar.". Edição: `InlineMessage` "Ao salvar, o depoimento sai do perfil de {nome} até {nome} aprovar de novo." e "Apagar depoimento" (`outline` destrutivo). Sucesso: Snackbar "Depoimento enviado. Ele aparece depois que {nome} aprovar.".

### STEP-SOC-04 — Postagens, Novidades e aba Novidades

<img src="images/soc04-feed-light.png" alt="Novidades (5 abas, Novidades na 2ª)" width="200"> <img src="images/soc04-feed-dark.png" alt="Novidades, escuro" width="200"> <img src="images/soc04-feed-loading-light.png" alt="Carregando" width="200"> <img src="images/soc04-feed-empty-light.png" alt="Vazio" width="200">

<img src="images/soc04-feed-error-light.png" alt="Erro" width="200"> <img src="images/soc04-feed-offline-dark.png" alt="Sem conexão, escuro" width="200"> <img src="images/soc04-feed-new-posts-light.png" alt="Novas postagens" width="200"> <img src="images/soc04-profile-posts-light.png" alt="Postagens no perfil" width="200">

- **Aba (até o SOC-11):** 2ª posição na barra de 5 abas (§3); Conversas continua a primeira e a tela inicial.
- **Novidades:** cabeçalho grande "Novidades" com `IconButton tonal` "Nova postagem" (`create-outline`) e o avatar 32 "Meu perfil" com um **ponto** de 10 (`badge`, borda 2 `surface`) quando há depoimentos pendentes; o número fica só no badge da aba (evita dois números lado a lado quando o ícone de conversas chegar no SOC-11). Rótulo acessível do avatar: "Meu perfil, {n} depoimentos pendentes". Primeiro item: cartão "O que há de novo?" (abre Nova postagem; o ícone de imagem abre já com a galeria). Depois os `PostCard`, mais novo primeiro, 20 por página com carregamento ao chegar no fim.
- **"Novas postagens":** pílula `primary` no topo (padrão do `NewMessagesButton`); a lista só muda ao tocar (volta ao topo). Sem animação com "Reduzir movimento".
- **`PostCard`:** avatar 48, nome (`primary`, abre o perfil), data, "…"; texto `body`; foto (§6); no SOC-04 ainda sem rodapé. "…" na minha: "Apagar postagem" → `Alert` "A postagem, a foto, as curtidas e os comentários somem para todos." → Snackbar "Postagem apagada.". Na de outra pessoa: sem "…" até o SOC-09.
- **Estados:** skeleton, vazio ("Nada por aqui ainda" + "Nova postagem"), erro com "Tentar de novo", sem conexão (faixa + lista carregada).
- **Perfil:** seção "Postagens" no fim do perfil, mesma lista de `PostCard` (paginada); vazio "Nenhuma postagem ainda." (meu: + "Nova postagem").

<img src="images/soc04-new-post-light.png" alt="Nova postagem" width="200"> <img src="images/soc04-new-post-photo-light.png" alt="Com foto" width="200"> <img src="images/soc04-new-post-photo-dark.png" alt="Com foto, escuro" width="200"> <img src="images/soc04-new-post-publishing-light.png" alt="Publicando" width="200">

<img src="images/soc04-new-post-limit-light.png" alt="Limite de 50 fotos" width="200"> <img src="images/soc04-new-post-cooldown-light.png" alt="Intervalo" width="200"> <img src="images/soc04-new-post-error-light.png" alt="Falha" width="200"> <img src="images/soc04-new-post-discard-light.png" alt="Descartar" width="200">

<img src="images/soc04-post-sheet-light.png" alt="Ações da minha postagem" width="200"> <img src="images/soc04-post-delete-confirm-light.png" alt="Confirmar apagar" width="200">

- **Nova postagem** (modal): "Cancelar" | "Nova postagem" | "Publicar" (`filled sm`, desabilitado sem texto e sem foto; "Publicando…" com campos desabilitados). Autor + "Seus contatos veem esta postagem."; campo multilinha "No que você está pensando?" (1000); "Galeria" e "Câmera" (`outline sm`, mesmo seletor e compressão do ATT, sem recorte). Foto escolhida: prévia com "Remover foto" (×, 40 visível, 48 de toque); os botões somem (1 foto).
- **Mensagens (`InlineMessage` acima dos botões):** 50 fotos (warning, ao tocar em Galeria/Câmera; publicar só texto continua possível): "Você chegou ao limite de 50 fotos. Apague uma postagem com foto para publicar outra." · imagem grande: "Não foi possível enviar esta imagem. Escolha outra." · intervalo · sem conexão · falha/15 s "Não foi possível publicar. Tente de novo." (texto e foto ficam). "Cancelar" com conteúdo: `Alert` "Descartar postagem?".
- **Sucesso:** fecha e a postagem aparece no topo de Novidades e do meu perfil.

### STEP-SOC-05 — Curtidas

<img src="images/soc05-feed-liked-light.png" alt="Curtida marcada" width="200"> <img src="images/soc05-feed-liked-dark.png" alt="Curtida, escuro" width="200"> <img src="images/soc05-likes-list-light.png" alt="Quem curtiu" width="200"> <img src="images/soc05-likes-list-dark.png" alt="Quem curtiu, escuro" width="200">

- O `PostCard` ganha o rodapé: linha de contagem ("12 curtidas"; some com 0) e a barra de ações com `LikeButton` "Curtir" (`thumbs-up-outline`; curtido: `thumbs-up` preenchido + `primary`; a forma muda, não só a cor).
- **Toque:** otimista; o estado visual segue o último toque (5 toques rápidos = resultado do último). Falha ou sem conexão: volta ao estado anterior + Snackbar.
- **Contagem tocável** → tela "Curtidas" (`ListItem`): contatos com foto e chevron (abrem o perfil); não contatos com iniciais, sem toque; bloqueados não aparecem (o número os inclui, S-SOC-8). Vazio: "Ninguém curtiu ainda.".

### STEP-SOC-06 — Comentários

<img src="images/soc06-feed-comments-light.png" alt="Curtir e Comentar" width="200"> <img src="images/soc06-post-detail-light.png" alt="Postagem com comentários" width="200"> <img src="images/soc06-post-detail-dark.png" alt="Postagem, escuro" width="200"> <img src="images/soc06-comment-cooldown-light.png" alt="Intervalo" width="200"> <img src="images/soc06-comment-sheet-light.png" alt="Ações do comentário" width="200"> <img src="images/soc06-post-gone-light.png" alt="Postagem apagada" width="200">

<img src="images/soc06-post-live-comment-light.png" alt="Comentário novo ao vivo" width="200"> <img src="images/soc06-post-live-comment-dark.png" alt="Comentário novo ao vivo, escuro" width="200"> <img src="images/soc06-post-live-scrolled-light.png" alt="Comentário novo com a lista acima" width="200">

- Rodapé do `PostCard`: "· 3 comentários" na contagem e "Comentar" (`chatbox-outline`) ao lado de "Curtir". "Comentar" ou a contagem abrem a tela **Postagem** (com o teclado aberto quando veio de "Comentar"); a foto na Postagem abre o visualizador.
- **Postagem:** o `PostCard` completo, cartão "Comentários" (mais antigos primeiro, 30 por vez, "Ver mais comentários" no fim) e o composer fixo embaixo (padrão do chat, sem anexo): "Escreva um comentário…" + enviar.
- **Comentário (`SocialItem` variante `comment`):** avatar 32, nome, data, texto, "…". "Apagar comentário": o autor (qualquer postagem) e o dono da postagem. O comentário enviado aparece no fim da lista carregada.
- **Comentário novo com a minha Postagem aberta (BR-SOC-013):** sem faixa; entra no fim da lista carregada com a tag "Novo" e a contagem soma 1; com a pessoa lendo mais acima, pílula "1 novo comentário" acima do composer (§4). O texto que estou digitando não é afetado. Na postagem de outra pessoa não há aviso (BR-SOC-013), então ela só atualiza a lista do mesmo jeito.
- **A partir do SOC-05/06 a navegação já é a final** (ordem SOC-04 → 11 → 05): as imagens do feed com curtidas e comentários mostram 4 abas e o ícone de conversas.
- **Estados:** vazio "Nenhum comentário ainda. Seja o primeiro."; postagem apagada → `StateView` "Esta postagem não existe mais" + "Voltar" (também ao abrir pelo aviso); intervalo, sem conexão e 15 s em Snackbar com o texto mantido.

### STEP-SOC-07 — Fotos (álbum automático)

<img src="images/profile-full-lower-light.png" alt="Cartão Fotos no perfil" width="200"> <img src="images/soc07-photos-light.png" alt="Fotos" width="200"> <img src="images/soc07-photos-dark.png" alt="Fotos, escuro" width="200"> <img src="images/soc07-photos-empty-light.png" alt="Sem fotos" width="200"> <img src="images/soc07-photo-viewer.png" alt="Visualizador" width="200">

- **Cartão no perfil** (`images-outline`): 6 prévias em 3 colunas e "Ver todas". Vazio: "Nenhuma foto ainda.".
- **Fotos de {nome}:** grade de **2 colunas, 4:3**, cantos `radius.md`, espaço `spacing.sm` (álbum, não grade quadrada). Mais nova primeiro. Vazio: "Nenhuma foto ainda".
- **Toque:** `ImageViewer` do ATT (prévia enquanto a completa baixa; erro com "Tocar para tentar de novo") com texto da postagem, autor e data, e o botão "Ver postagem" (abre a Postagem).

### STEP-SOC-08 — Visitantes recentes

<img src="images/soc08-privacy-light.png" alt="Privacidade" width="200"> <img src="images/soc08-privacy-dark.png" alt="Privacidade, escuro" width="200"> <img src="images/soc08-visits-on-confirm-light.png" alt="Ligar" width="200"> <img src="images/soc08-visits-off-confirm-light.png" alt="Desligar" width="200"> <img src="images/soc08-visits-deleted-light.png" alt="Visitas apagadas" width="200">

<img src="images/soc08-visitors-light.png" alt="Visitantes" width="200"> <img src="images/soc08-visitors-dark.png" alt="Visitantes, escuro" width="200"> <img src="images/soc08-visitors-empty-light.png" alt="Sem visitas" width="200">

- **Conta → Privacidade:** `SettingsSwitchRow` "Compartilhar minhas visitas" (`people-outline`), **desligado** por padrão, antes de "Usuários bloqueados"; rodapé do grupo: "… As visitas ficam guardadas por 30 dias.". Mesmos estados do PRS (não otimista, desabilitado salvando, sem conexão, recusa, 10 s, erro ao ler).
- **Ligar:** `Alert` "Compartilhar suas visitas?" com o texto da FR-SOC-014 · Cancelar / Compartilhar. **Desligar:** `Alert` destrutivo "Parar de compartilhar?" "As visitas que você fez e a sua lista de visitantes serão apagadas." · Cancelar / Parar e apagar → Snackbar "Visitas apagadas.".
- **Meu perfil:** cartão "Visitantes recentes" (`eye-outline`) só com o compartilhamento ligado: 3 mais recentes (avatar 32, nome, data) e "Ver todos". Vazio: "Nenhuma visita recente.". **Tela:** até 20 dos últimos 30 dias (`ListItem` com data e hora, toque abre o perfil) e o rodapé "Mostramos até 20 visitas dos últimos 30 dias.".

### STEP-SOC-09 — Denúncia

<img src="images/soc09-report-action-light.png" alt="Denunciar no menu" width="200"> <img src="images/soc09-report-sheet-light.png" alt="Denunciar recado" width="200"> <img src="images/soc09-report-sheet-dark.png" alt="Denunciar, escuro" width="200"> <img src="images/soc09-report-done-light.png" alt="Denúncia enviada" width="200">

- **Entrada:** item "Denunciar" (`flag-outline`, destrutivo) no `ActionSheet` de recado, depoimento, postagem e comentário **de outra pessoa** (com isso as postagens de outros ganham "…"). Nunca no meu conteúdo.
- **Tela modal "Denunciar {recado|depoimento|postagem|comentário}":** pergunta "Por que você está denunciando {este recado|este depoimento|esta postagem|este comentário} de {nome}?" (concordância de gênero), 4 opções em `RadioRow` (nenhuma pré-selecionada): "Assédio ou ofensa", "Conteúdo impróprio", "Spam", "Outro". `InlineMessage` warning: "{nome} será bloqueado: vocês deixam de ver o conteúdo um do outro e de conversar. Uma cópia do conteúdo é enviada para análise." Botão "Denunciar e bloquear" (`filled` na cor `error`), desabilitado até escolher.
- **Autor já bloqueado:** sem o aviso de bloqueio e o botão vira "Denunciar". **Resultado:** fecha, o conteúdo some e Snackbar "Denúncia enviada. {nome} foi bloqueado." (ou "Denúncia enviada."). Sem conexão / 15 s: `InlineMessage`, nada gravado. A Q-SOC-1 não muda a tela.

### STEP-SOC-11 — Área social como tela inicial e conversas por ícone

<img src="images/soc11-feed-light.png" alt="Novidades com 4 abas e ícone de conversas" width="200"> <img src="images/soc11-feed-dark.png" alt="Novidades, escuro" width="200"> <img src="images/soc11-feed-zero-light.png" alt="Sem não lidas e sem pendentes" width="200"> <img src="images/soc11-feed-99-light.png" alt="Mais de 99 conversas não lidas" width="200">

<img src="images/soc11-feed-unverified-light.png" alt="Aviso Confirme seu e-mail" width="200"> <img src="images/soc11-feed-unverified-dark.png" alt="Aviso Confirme seu e-mail, escuro" width="200"> <img src="images/soc11-feed-offline-light.png" alt="Sem conexão, ícone funciona" width="200"> <img src="images/soc11-feed-error-dark.png" alt="Erro nas Novidades, escuro" width="200">

- **Tela inicial e barra (itens 1, 2, 6):** Novidades é a 1ª aba e abre no login, no app aberto do zero e ao sair e entrar; ao voltar do segundo plano, fica onde estava. Barra: Novidades · Contatos · Pedidos · Conta. Título grande "Novidades".
- **Cabeçalho de Novidades (item 3), da esquerda para a direita:** título · "Nova postagem" (`IconButton tonal`) · avatar "Meu perfil" (com ponto) · **ícone de conversas** no canto direito. Contatos, Pedidos e Conta não têm o ícone.
- **Ícone de conversas (`ConversationsButton`, novo):** `IconButton` padrão (área 48×48, ícone `chatbubble-outline` 24 em `onSurface`, o mesmo da aba Conversas de hoje, para ser reconhecido). Número = conversas com não lidas (BR-UNR-003: conversas, não mensagens; arquivadas fora), no `Badge` da tab bar (18 de altura, borda 2 `surface`) preso ao canto superior direito do ícone; **0 = sem badge**; acima de 99, "99+". Cai em até 1 s ao ler (FR-UNR-002). Pressionado: camada `pressOv` circular. Foco visível: anel padrão do `IconButton`.
- **Leitor de tela:** `accessibilityRole="button"`; rótulo "Conversas" (0), "Conversas, 1 não lida", "Conversas, {n} não lidas", "Conversas, mais de 99 não lidas"; dica "Abre a lista de conversas.". Mudança do número sem anúncio (como o badge de hoje).
- **Aviso "Confirme seu e-mail" (item 5, D18, S-SOC-17):** o mesmo `NoticeBanner` do §11 do design-refresh, abaixo do cabeçalho de Novidades, na ordem cabeçalho → `ConnectionBanner` → `NoticeBanner` → lista. Fixo (não rola), empurra a lista, estado único com a aba Conta. Sai da lista de conversas (ela deixa de ser aba). Aparece também com Novidades vazia, em erro ou carregando.
- **Novidades em erro ou sem conexão (S-SOC-18):** o cabeçalho (com o ícone e o número) continua igual e tocável; só o conteúdo mostra `ErrorState` ou a faixa sem conexão. O texto do erro ganha "Suas conversas continuam no ícone acima.".
- **Badge da aba Novidades:** depoimentos pendentes, como no SOC-04.

<img src="images/soc11-conversations-light.png" alt="Conversas como tela empilhada" width="200"> <img src="images/soc11-conversations-dark.png" alt="Conversas, escuro" width="200"> <img src="images/soc11-conversations-new-light.png" alt="Nova conversa" width="200"> <img src="images/soc11-conversations-offline-dark.png" alt="Conversas sem conexão, escuro" width="200">

- **Conversas como tela empilhada (item 4):** rota de pilha por cima das abas (a barra some, como no Chat); transição padrão de empurrar da plataforma (com "Reduzir movimento", sem deslize).
  - **Cabeçalho:** "Voltar" à esquerda (`chevron-back` em `primary`, rótulo acessível "Voltar"; no iOS sem texto ao lado, como as outras telas do app), título **"Conversas"** centralizado e, à direita, o `IconButton tonal` **"Nova conversa"** (`create-outline`) que hoje fica no cabeçalho da aba: abre o mesmo `ActionSheet` "Novo grupo" / "Adicionar contato".
  - **Abaixo do cabeçalho, no mesmo fundo `surface`:** `SearchField` "Buscar" (antes no `TabHeader` da aba), depois `ConnectionBanner` quando sem internet.
  - **Lista:** igual à de hoje: linha "Arquivadas" (primeira, com o contador dela), conversas com prévia, data, badge e "digitando…"; toque longo com Arquivar / Apagar conversa; estados carregando, vazio, erro e sem conexão iguais aos de hoje.
  - **Voltar** (botão ou voltar do Android/gesto) → Novidades. Chat aberto daqui volta para a lista. Novo grupo criado → Chat do grupo; voltar leva à lista.
- **Faixas (S-SOC-16):** mensagem e pedido aceito abrem o Chat direto de qualquer tela; Voltar leva à tela de origem (não passa pela lista). Sem faixa com o chat da própria conversa aberto (como hoje).

### STEP-SOC-10 — Revisão visual final

<img src="images/profile-full-light.png" alt="Perfil completo" width="200"> <img src="images/profile-full-dark.png" alt="Perfil completo, escuro" width="200"> <img src="images/profile-full-lower-light.png" alt="Fotos e postagens" width="200">

Revisão das telas SOC contra este documento: tokens, estados, temas, fonte em 200%, leitor de tela e área de toque. Perfil completo na ordem: topo → Sobre → Visitantes (meu) → Recados → Depoimentos → Fotos → Postagens.

#### Revisão do UI, parte 1 (2026-12-30, leitura do código no `master` ffb5723, STEP-SOC-00 a 09 e 11)

Revisão feita lendo o código, sem rodar o app (regra do projeto), com o mesmo método das revisões STEP-DSG-10/11 (design-refresh §9). Telas: Novidades (cabeçalho, ícone de conversas, ponto "Meu perfil", "O que há de novo?", `PostCard`, "Novas postagens"), Nova postagem, Postagem e comentários, Curtidas, perfil social (meu e do contato) e os cartões, Recados, Depoimentos (lista e formulário), Fotos e visualizador, Visitantes, Denunciar, Conversas empilhada.

- **Segue o design:** nenhuma cor fora dos tokens (sem hex/`rgb` em `src/screens/social`, `src/components/social`, `src/screens/home`), temas claro e escuro só por `ColorTokens`; tipografia e espaçamentos dos tokens; barra de 4 abas, Novidades como tela inicial, `backBehavior="firstRoute"` (voltar do Android, S-SOC-15); ícone de conversas com área 48, `chatbubble-outline`, `Badge` com "99+" e `maxFontScale.fixed`, rótulos "Conversas" / "1 não lida" / "{n} não lidas" / "mais de 99 não lidas"; ponto do avatar sem número; aviso D18 em Novidades e Conta; skeleton com atraso, `ErrorState` com "Tentar de novo" e "Suas conversas continuam no ícone acima."; "…" (48) + toque longo + `accessibilityActions`; `ActionSheet` só com o permitido; "Curtir" com forma preenchida e `selected`; item ao vivo com fade, tag "Novo", sem animação com "Reduzir movimento", pílulas e anúncio; Nova postagem com "Publicando…", saída bloqueada e "Descartar postagem?"; Denunciar com radios sem pré-seleção, aviso de bloqueio e botão destrutivo desabilitado até escolher. Pares de contraste: os do §7, todos AA (nenhum par novo).
- **Desvios (nenhum bloqueia):**

| ID | Tela | Onde | O que está errado | Correção | Gravidade |
|---|---|---|---|---|---|
| R-SOC-1 | Meu perfil | `src/screens/account/MyProfileScreen.tsx:46-49` | Visitantes recentes é o último cartão; o design pede topo → Sobre → **Visitantes** → Recados → Depoimentos → Fotos → Postagens | Mover `<VisitorsCard />` para antes de `<ScrapsCard … />` | menor · **corrigido** |
| R-SOC-2 | Curtidas, Visitantes recentes | `src/screens/social/PostLikesScreen.tsx:36-76`, `src/screens/social/VisitorsScreen.tsx:34-82` | Sem `ConnectionBanner` (§4: faixa no topo das telas sociais) | Envolver o retorno num `View` (`flex: 1`) com `<ConnectionBanner isVisible={useIsOffline()} />` em cima, como `PhotosScreen.tsx:73-78` | menor · **corrigido** |
| R-SOC-3 | Novidades | `src/screens/home/FeedTab.tsx:104-114` | A pílula "Novas postagens" não é anunciada (§10: anunciar uma vez) | Quando `view.newPostsCount` passa de 0 para mais de 0, `AccessibilityInfo.announceForAccessibility(NEW_POSTS_LABEL)` uma vez | menor · **corrigido** |
| R-SOC-4 | Recados, Depoimentos, Postagem, Fotos (perda de acesso) | `src/components/social/AccessNote.tsx:18`; cópias locais em `src/screens/social/ScrapsScreen.tsx:103-116` e `TestimonialsScreen.tsx:135-148` | Só `accessibilityLiveRegion` (Android, e nem sempre num `View` recém-montado); no iOS "Vocês não são mais contatos." / "Esta conta foi excluída." não é anunciado (§4, §10). Mesmo caso do item 2 da DSG-11 | `AccessNote` anuncia a mensagem uma vez com `announceForAccessibility` quando aparece **com a tela já aberta** (não ao abrir já nesse estado), como `useContactProfile.ts:65-78`; trocar as duas cópias locais pelo `AccessNote` compartilhado | menor · **corrigido** |
| R-SOC-5 | `PostCard` (Novidades, perfil, Postagem) | `src/components/social/PostLikesFooter.tsx:96, 113-116` | Contagem "12 curtidas" / "3 comentários" com 24 de altura + `hitSlop` 12: no Android o toque fora da linha `counts` (24) não chega, área real 24. É o único caminho por toque para a lista de Curtidas | `countButton`: `minHeight: sizes.touchTarget`, sem `hitSlop`; `counts`: tirar o `marginBottom` (a linha fica com 48; o cartão cresce cerca de 20 quando há contagem) | menor · **corrigido** |
| R-SOC-6 | Denunciar, Escrever/Editar depoimento | `src/screens/social/ReportScreen.tsx:40-45`; `src/screens/social/TestimonialFormScreen.tsx:96-105` | Enviando, o voltar do Android e o gesto ainda fecham o modal (no Denunciar o "Cancelar" já fica desabilitado; no Depoimento nem isso). Padrão do app (Nova postagem, Editar perfil): saída bloqueada durante o envio | Nas duas telas: `usePreventRemove(isSending/isSaving, () => {})` e `gestureEnabled: !isSending`; no Depoimento, `cancelButtonFor(onClose, isSaving)` | menor · **corrigido** |
| R-SOC-7 | Recados, Nova postagem, Depoimento | `src/components/social/InlineComposer.tsx:67-69`; `NewPostScreen.tsx:128`; `TestimonialFormScreen.tsx:135` | No limite o contador não fica `onSurface` semibold (§4); nos formulários o contador vai no `helperText` (à esquerda e lido como dica) | `TextField`: `showsCounter` aceita `counterFrom?: number` (mostra a partir da fração) e usar `showsCounter counterFrom={social.counterFrom}` no lugar do `helperText`; `InlineComposer` recebe `isAtLimit` e aplica `color: onSurface`, `fontWeight: '600'` | cosmético · **corrigido** |
| R-SOC-8 | Escrever/Editar depoimento | `src/screens/social/TestimonialFormScreen.tsx:113-122` | Edição: `InlineMessage` `info`; o protótipo usa `warning` (o texto avisa que o depoimento sai do perfil). Escrever: falta o avatar 48 ao lado de "Para {nome}" | `tone="warning"` com `icon="information-circle-outline"`; `Avatar size="md"` (foto de `usePublicProfiles([ownerUid])`) em linha com o bloco "Para {nome}", `gap: spacing.ms` | cosmético · **corrigido** |
| R-SOC-9 | Perfil: cartões Fotos e Visitantes | `src/components/social/PhotosCard.tsx:84-89`; `src/components/social/VisitorsCard.tsx:67-72` | "Ver todas" / "Ver todos" ocupam a largura do cartão (centralizados); em Recados e Depoimentos ficam à direita | Envolver o botão num `View` com o mesmo estilo `actions` do `ScrapsCard.tsx:141-147` | cosmético · **corrigido** |
| R-SOC-10 | Perfil: cartão Visitantes | `src/components/social/VisitorsCard.tsx:88-89` | Nome em `body` e data em `bodySmall`; §8 pede nomes `labelSmall` e datas `caption` (como no protótipo) | `name`: `typography.labelSmall`; `date`: `typography.caption` | cosmético · **corrigido** |
| R-SOC-11 | Postagem, `SocialItem` | `src/components/social/CommentList.tsx:249`; `src/components/social/SocialItem.tsx:196`; `src/components/socialTokens.ts` | Pílula de comentários a `spacing.sm` do composer (token `social.live.pillOffset` = `spacing.ms`); borda da citação como constante local; `socialTokens.ts` sem `quoteBorderWidth` e `live` | Acrescentar `quoteBorderWidth: 3` e `live: { pillOffset: spacing.ms }` ao `socialTokens.ts`, usar nos dois lugares | cosmético · **corrigido** |

- **Ficam como estão (aceitos):**
  1. Barras dos skeletons com alturas locais (`PostListSkeleton.tsx:61-66`, `SocialProfileSkeleton.tsx:70-71`): geometria de carregamento, sem cor nem texto; igual ao `SkeletonList`.
  2. "Remover foto" com círculo de 36 (`IconButton sm`) em vez de 40: reuso do componente existente; o toque é 48 e fica dentro da prévia.
  3. Contador do comentário fica `error` no limite (`MessageComposer`, o mesmo do chat): manter igual ao chat; o número aparece, então não depende só da cor.
  4. Nome do autor (`PostCard`, `SocialItem`) tocável só na altura do texto, e avatar 32 nos comentários: é link em linha (exceção da WCAG 2.5.8), o avatar 48 do cartão também abre o perfil e o leitor de tela tem a ação "Ver perfil".
  5. Fotos carregando com `SkeletonList` (linhas) e fundo `surface`: a grade não tem cartões; §4 aceita itens para listas.
  6. Formulário de depoimento carregando com `LoadingView`: modal curto, só espera o texto atual.
  7. `Button sm` com `hitSlop` dentro dos cartões: o cartão tem padding, então o toque não sai do pai no Android.
  8. "Nova postagem" do perfil vazio (`ProfilePostsList.tsx:74-80`) na largura do cartão: ação única do cartão vazio, como "Preencher perfil".
- **Lacunas de regra de negócio:** nenhuma.
- **Decisões do dono (2026-12-30, "fazer o recomendado"):** (1) A: R-SOC-5 com a linha das contagens de 48 (o cartão cresce cerca de 20 quando há contagem); (2) A: corrigir R-SOC-1 a 11 agora, num commit só.
- **Conferência das correções (2026-12-30, diff não commitado no `feat/social-final-review-step-soc-10`, 2828 testes):** as 11 seguem a correção pedida. Escolhas do desenvolvedor aceitas: R-SOC-4 tira a região viva do `AccessNote` e anuncia com `announceForAccessibility` nos dois sistemas (evita anúncio duplo no Android), só quando a perda acontece com a tela aberta (`useBecameTrueWhileOpen`, `useOwnerAccess`; abrir já nesse estado não anuncia); R-SOC-3 anuncia a cada vez que o número passa de 0 para mais de 0; R-SOC-8 com avatar `md` (48); R-SOC-6 fecha o modal num efeito depois de soltar o bloqueio (mesmo padrão da Nova postagem).
- **Situação:** **sem desvios abertos**. Pode fechar depois da verificação do dono no aparelho: perfil completo (ordem), Curtidas e Visitantes sem internet, toque na contagem no Android, voltar do Android durante o envio em Denunciar e Depoimento, VoiceOver em "Novas postagens" e na perda de acesso, temas claro e escuro, fonte a 200%.

## 6. Componentes

**Reutilizados sem mudança:** `Button`, `IconButton`, `Avatar`, `Badge`, `ListItem`, `ActionSheet`, `Alert` nativo, `Snackbar`, `InlineMessage`, `StateView` (`EmptyState`/`ErrorState`), `ConnectionBanner`, `SegmentedControl`, `SettingsGroup`/`SettingsSwitchRow`, `InAppNotice`, `TabHeader`, `TabBarIcon`, `NoticeBanner` (D18), `SearchField`, `ArchivedRow`, `ConversationListItem` e a lista de conversas inteira (só mudam de tela).
**Reutilizados com mudança pequena:** `TextField` (prop `counter` e `multiline`), `MessageComposer` (placeholder e limite por prop, sem anexo, para comentários), `ImageViewer` (ação opcional "Ver postagem"), `SkeletonList` (variantes `post` e `profile`), `Avatar` (variante `portrait`).

| Novo | Variantes / props | Passo |
|---|---|---|
| `SocialProfileHero` | `own` · contato; com/sem Humor; foto/iniciais | 01 |
| `SectionCard` | ícone, título, `extra` (tag), corpo, rodapé com ações, estado vazio | 01 |
| `SocialItem` | `scrap` (avatar 48) · `testimonial` (citação) · `comment` (avatar 32); autor contato/não contato; com/sem "…"; `tag`; ações inline | 02, 03, 06 |
| `InlineComposer` | campo multilinha + "Enviar" (recados) | 02 |
| `StatusTag` | `warning` (pendente) · `info` (editado) | 03 |
| `PostCard` | `footer`: nenhum (04) · curtidas (05) · curtidas+comentários (06); minha/de outro | 04 |
| `PostPhoto` | carregando · carregada · erro ("Tocar para tentar de novo"), proporção original até 320 | 04 |
| `NewPostsPill` | igual ao `NewMessagesButton`, no topo (ampliado abaixo) | 04 |
| `LikeButton` | desmarcado · marcado · desabilitado | 05 |
| `PhotoGrid` | 2 colunas (tela) · 3 colunas (cartão) | 07 |
| `RadioRow` | marcado · desmarcado · desabilitado | 09 |
| `ConversationsButton` | sem número · 1–99 · "99+"; normal · pressionado · foco | 11 |
| `NewPostsPill` (ampliado) | `position` topo (seta ↑) · fundo acima do composer (seta ↓); texto por prop ("Novas postagens", "{n} novos recados", "{n} novos comentários") | 02, 06 |
| `StatusTag` (variante a mais) | `info` "Novo" (item que entrou ao vivo) | 02, 03, 06 |

## 7. Cores e contraste

Nenhum token de cor novo. Pares usados pela área social (claro | escuro), conferidos na WCAG 2.2 AA:

| Par | Uso | Claro | Escuro |
|---|---|---|---|
| `onSurface` / `surface` | texto de recados, depoimentos, postagens, comentários | 17,12 | 14,67 |
| `onSurfaceVariant` / `surface` | datas, rótulos "Sobre mim", Humor, contagens | 6,38 | 9,81 |
| `primary` / `surface` | nomes tocáveis, "Ver todos", "Curtir" marcado, borda da citação | 6,19 | 7,60 |
| `onPrimaryContainer` / `primaryContainer` | ícone do cartão, botões `tonal`, tag "Editado" | 10,34 | 8,17 |
| `onWarningContainer` / `warningContainer` | tag "pendentes", avisos de limite e intervalo | 9,22 | 10,77 |
| `error` / `surface` | "Apagar", "Denunciar" | 5,80 | 10,03 |
| `onError` / `error` | botão "Denunciar e bloquear" | 5,80 | 7,66 |
| `onBadge` / `badge` | badge da aba, do ícone de conversas e da linha Arquivadas | 5,80 | 7,66 |
| `badge` / `surface` | ponto do avatar "Meu perfil" (componente, ≥ 3:1) | 5,80 | 10,03 |
| `onSurface` / `surface` | ícone de conversas (componente, ≥ 3:1) | 17,12 | 14,67 |
| `primary` / `primaryContainer` | ações "Já confirmei" / "Reenviar e-mail" do aviso D18 | 4,89 | 4,59 |
| `onPrimaryContainer` / `primaryContainer` | texto do aviso D18 e tag "Novo" | 10,34 | 8,17 |
| `outline` / `surface` | borda de campos e botões `outline`, radio (≥ 3:1) | 4,47 | 5,16 |
| `inverseOnSurface` / `inverseSurface` | Snackbar | 12,46 | 14,67 |
| `onSurface` / `surfaceVariant` | skeleton e campos sobre variante | 14,67 | 11,52 |
| branco / `media.background` | visualizador | 21,0 | 21,0 |

O estado "curtido" não depende da cor: o ícone fica preenchido. "Pendente" tem ícone e texto. A borda dos cartões é decorativa (`outlineVariant`); o limite real vem da superfície.

## 8. Tipografia, espaçamento, raio e elevação

Só a escala existente: nome no perfil `headline`; título do cartão `title`; nomes nos itens `labelSmall` (semibold); textos `body`; datas `caption`; rótulos de seção `caption` maiúsculo. Humor: `body` itálico. Grade de 4: cartões com margem `spacing.md`, espaço entre cartões `spacing.ms`, padding `spacing.md`. Raio: cartões `radius.lg`, foto `radius.md`, retrato `radius.lg`, botões `radius.pill`. Elevação: cartões `level0` com borda; pílula "Novas postagens" `level2`. Tamanhos novos em [`tokens/social.ts`](tokens/social.ts).

## 9. Decisões principais

| ID | Decisão | Por quê |
|---|---|---|
| D-SOC-1 | Perfil em cartões de seção, cada um com prévia e "Ver todos" | Lembra as "caixas" do Orkut, foge da grade do Instagram e deixa cada passo acrescentar um cartão sem mexer no resto. |
| D-SOC-2 | Retrato quadrado arredondado só no topo do perfil social | Identidade "cartão de visita" do Orkut; nas listas o avatar continua redondo. |
| D-SOC-3 | Foto dentro do cartão, proporção original, máx. 320, sem toque duplo | Texto em primeiro lugar; evita o feed de fotos em tela cheia. |
| D-SOC-4 | "Curtir" com polegar e rótulo | Coração e toque duplo são a marca do Instagram; o rótulo é mais claro e acessível. |
| D-SOC-5 | Aba "Novidades"; **revisada em 2026-12-29:** 2ª posição até o SOC-11 e 1ª depois; badge = depoimentos pendentes | Nome escolhido (Q-SOC-8 = A). A 2ª posição faz a troca do SOC-11 ser só "tirar Conversas": nenhuma outra aba muda de lugar. |
| D-SOC-6 | Campo de recado no topo da lista | A lista é do mais novo para o mais antigo: o recado enviado aparece logo abaixo de onde foi escrito. |
| D-SOC-7 | Comentários em tela própria (Postagem) com composer fixo | Lista longa paginada e teclado sem empurrar o feed. |
| D-SOC-8 | "…" visível + toque longo para ações; "Apagar" sempre confirmado | Descoberta e acessibilidade; nada tem desfazer. |
| D-SOC-9 | Sem "Editar" em recado, comentário e postagem | Decisão do usuário (S-SOC-2/3). Depoimento mantém "Editar" (11A). |
| D-SOC-10 | Remover/Bloquear vão para o "…" do perfil | O perfil virou página longa; a ação principal é "Enviar mensagem". |
| D-SOC-11 | Erros de ação rápida em Snackbar; de formulário em `InlineMessage` | Mesmo padrão do app (pergunta 33 = A do design-refresh). |
| D-SOC-12 | Ícone de conversas = `chatbubble-outline`, o mesmo da aba Conversas, no canto direito do cabeçalho de Novidades | Reconhecimento imediato para quem já usa o app; canto direito é onde iOS e Android põem ações de cabeçalho (Q-SOC-4 = A). |
| D-SOC-13 | Lista de conversas empilhada com o cabeçalho de pilha padrão e as ações de hoje ("Nova conversa" à direita, busca logo abaixo) | Nada muda para quem já sabe usar a lista; só o "Voltar" é novo. |
| D-SOC-14 | Avatar "Meu perfil" passa de número para ponto; número só na aba | Evita dois números vermelhos lado a lado no cabeçalho (pendentes e não lidas), que confundiriam. |
| D-SOC-15 | Item ao vivo: tag "Novo" + entrada suave + pílula quando fora de vista | Substitui a faixa (Q-SOC-7 = A) sem pular a lista nem tirar o foco; padrão das "Novas postagens" e do chat. |

## 10. Acessibilidade

- Toque mínimo 48 em todos os botões, "…", ×, radio e linhas; o × da foto tem 40 visíveis e `hitSlop` até 48.
- Título de cada cartão com `accessibilityRole="header"`. Cada item é um elemento só: "Recado de Bruno Lima, hoje às 10:12: {texto}" (depoimento: "Depoimento de…, aguardando aprovação"), com `accessibilityActions` (Ver perfil, Apagar, Editar, Denunciar).
- `LikeButton`: rótulo "Curtir", `accessibilityState={{ selected }}`; a contagem é um botão "12 curtidas, ver quem curtiu". Foto: "Foto da postagem de {nome}"; retrato: "Foto de {nome}".
- Fonte em 200%: textos quebram linha; botões de rodapé dos cartões quebram para a linha de baixo; "Curtir" e "Comentar" continuam lado a lado (cada um com metade da largura); tab bar e badge com `maxFontScale.fixed`.
- Mudanças ao vivo (perda de acesso, conteúdo apagado, "Novas postagens", recado/depoimento/comentário novo com a tela aberta) anunciadas uma vez; com "Reduzir movimento", sem animação de entrada.
- Ícone de conversas: área 48×48, rótulo com o número ("Conversas, 3 não lidas"), badge com `maxFontScale.fixed`; em fonte 200% o título "Novidades" corta com "…" antes de empurrar os ícones (os 3 botões nunca saem da tela).
- Ordem de foco do cabeçalho de Novidades: título → Nova postagem → Meu perfil → Conversas → aviso D18 → lista.
- Cor nunca é o único sinal (polegar preenchido, ícones nas tags, texto nos avisos).

## 11. Notas para desenvolvedores

- Tokens: acrescentar [`tokens/social.ts`](tokens/social.ts) ao `src/components/theme.ts` (ou `src/components/socialTokens.ts`) no STEP-SOC-01; usar só papéis de `ColorTokens`.
- Componentes novos em `src/components/social/`; reaproveitar os da §6. Cada passo entrega o seu cartão e as suas telas; o perfil é uma `FlatList` cujo cabeçalho são os cartões e cujos itens são as postagens (SOC-04).
- O `PostCard` recebe o rodapé por prop, para o SOC-04 sair sem curtidas e o SOC-05/06 só ligarem as partes.
- Rotas novas (nomes sugeridos): `SocialProfile` (substitui o conteúdo do Perfil do contato), `Scraps`, `Testimonials`, `TestimonialForm` (modal), `Feed` (aba), `NewPost` (modal), `Post`, `PostLikes`, `Photos`, `Visitors`, `Report` (modal).
- **SOC-04:** a aba `Feed` entra na 2ª posição do `HomeScreen` (depois de Conversas). **SOC-11:** a configuração das abas perde Conversas; a lista vira a rota de pilha `Conversations` (mesmo componente de lista, cabeçalho de pilha com "Nova conversa" em `headerRight` e o `SearchField` no topo da lista); `hasEmailNotice` passa da aba Conversas para a aba Novidades (Conta continua); o `ConversationsButton` lê o mesmo contador do badge atual da aba Conversas. Rota inicial do `HomeScreen` = `Feed`.
- Itens ao vivo: escutar a primeira página em tempo real nas três telas; inserir com `maintainVisibleContentPosition` (ou equivalente) para a lista não pular; `NewPostsPill` com `position` e texto por prop.
- Textos: todos os desta página, em pt-BR; datas com o utilitário da BR-UNR-004.
- O protótipo gera as imagens: `prototype/index.html?s=<id>&t=light|dark` (ids no fim do arquivo). Telas do SOC-11: `soc11-*`; itens ao vivo: `scraps-own-live*`, `testimonials-owner-live`, `post-detail-live*`.
- Tokens novos de tamanho em [`tokens/social.ts`](tokens/social.ts) (`social.nav`, `social.live`); nenhuma cor nova.

## 12. Pendências e perguntas

Resolvidas em 2026-12-29: nome da aba (Q-SOC-8 = A, "Novidades") e faixa com o destino aberto (Q-SOC-7 = A, BR-SOC-013; desenhado no §4).

Atualizado em 2026-12-30 (STEP-SOC-10): os três itens abaixo estão resolvidos.

1. ~~Tag "Editado"~~: o DM-15 guarda `wasApproved`; a tag aparece (`TestimonialItem`).
2. ~~Q-SOC-10~~: respondida (A) em 2026-12-29.
3. ~~Rótulo acessível do ícone de conversas~~: registrado na FR-SOC-018 (ajustes do UI, 2026-12-29) e implementado assim.
