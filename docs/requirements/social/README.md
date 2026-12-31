# Área social (inspirada no Orkut)

> Pedido do usuário em 2026-12-28. Prefixo de IDs: `SOC`. Fase: **5**.
> Status (2026-12-30): **fase 5 e área social concluídas.** STEP-SOC-00 a 09 e SOC-11 concluídos (PRs #83 a #95; SOC-09 no PR #95, merge `ffb5723`, regras publicadas em `teams-fc3ac` em 2026-12-30); STEP-SOC-10 concluído em 2026-12-30 (PR #96, merge `b96ef3a`). Histórico: **requisitos escritos; suposições S-SOC-1 a S-SOC-19 confirmadas (Q-SOC-2 e Q-SOC-9); Q-SOC-1 e Q-SOC-3 a Q-SOC-9 respondidas em 2026-12-29 ("todas recomendadas"); S-SOC-20 e S-SOC-21 confirmadas (Q-SOC-10 = A, 2026-12-29); nova ordem SOC-04 → 11 → 05 aprovada; sem perguntas em aberto**. **Mudança de 2026-12-28 (2ª rodada):** a área social passa a ser o foco e a tela inicial do app (aba Novidades), e as conversas passam a ser abertas por um ícone no cabeçalho dela (FR-SOC-018, BR-SOC-017, STEP-SOC-11). O design do STEP-SOC-00 precisa ser revisto pelo UI para a nova navegação (§13, STEP-SOC-00). A fase 5 começava só depois do STEP-QLT-01 e do STEP-QLT-02 ([portfolio-and-ci](../portfolio-and-ci/README.md), decisão 13A).
> **Restrição (Q2 = B):** plano Spark (Auth + Realtime Database), Expo Go, sem Cloud Functions e sem Storage. Toda regra é aplicada pelo app e garantida pelas Security Rules; contadores, entradas do feed e limpezas são gravados pelo app em operações únicas, validadas pelas regras.

## 1. Visão geral

**Problema.** O Teams só tem conversa. O usuário quer uma área social com as funções do antigo Orkut (perfil rico, recados, depoimentos, visitantes) e postagens com foto que podem ser curtidas e comentadas. O visual não deve lembrar o Instagram (a forma visual é do `ui-designer-senior`; este documento define comportamento).
**Objetivo.** Cada pessoa tem uma página de perfil social, vista só pelos seus contatos, e uma aba Novidades com as novidades dos contatos. **A área social passa a ser o foco principal do app** (decisão do usuário em 2026-12-28): ela é a tela inicial, e as conversas deixam de ser o centro e passam a ser abertas por um ícone de navegação (FR-SOC-018). Todas as funções de conversa continuam como estão.
**Sucesso.**
- Depois do STEP-SOC-11, ao abrir o app logado, a primeira tela é a aba Novidades, e chego à lista de conversas com 1 toque a partir dela (ícone de conversas).
- Um contato abre o meu perfil social e vê perfil rico, recados, depoimentos aprovados, postagens e fotos em até 3 s com conexão 4G.
- Ninguém que não seja meu contato consegue ler nenhum conteúdo social meu (testado nas regras, caminho por caminho).
- Ao excluir a conta, nenhum conteúdo social do usuário fica no banco (exceto o registro das denúncias, sem a cópia do conteúdo e sem quem denunciou; BR-SOC-011).
- O armazenamento de fotos de postagens não passa de 50 fotos por pessoa.

## 2. Glossário

| Termo | Significado |
|---|---|
| Perfil social | Página de uma pessoa com perfil rico, recados, depoimentos, postagens e fotos. |
| Perfil rico | "Sobre mim", "Humor" e "Interesses", além do nome e da foto do [profile](../profile/README.md). |
| Recado | Mensagem pública que um contato escreve no meu perfil (o "scrap" do Orkut). |
| Depoimento | Texto que um contato escreve sobre mim; só aparece depois que eu aprovo. |
| Postagem | Publicação com texto e/ou 1 foto, no meu perfil e nas Novidades dos meus contatos. |
| Novidades | Lista cronológica das postagens dos meus contatos e minhas, na aba Novidades. |
| Aba Novidades ("aba nova") | A aba criada no STEP-SOC-04, com o nome "Novidades" (Q-SOC-8 = A): mostra a lista Novidades, "Nova postagem" e "Meu perfil". Neste documento, "aba nova" = aba Novidades. |
| Curtida | Marca de "gostei" numa postagem; uma por pessoa. |
| Comentário | Texto curto numa postagem. |
| Fotos | Seção do perfil com as fotos das minhas postagens (álbum automático). |
| Visitante | Contato que abriu o meu perfil social, quando os dois compartilham visitas. |
| Denúncia | Aviso ao dono do projeto sobre um conteúdo; esconde o conteúdo e bloqueia o autor. |
| Contato | Contato mútuo, como em [contact-management](../contact-management/README.md). |
| Tela inicial | A primeira tela depois de entrar ou de abrir o app logado. Hoje é a aba Conversas; depois do STEP-SOC-11, a aba Novidades (Q-SOC-3 = A). |
| Ícone de conversas | Botão com ícone de conversa que abre a lista de conversas (a atual aba Conversas, com tudo o que ela tem) e mostra o número de conversas com não lidas (BR-UNR-003). Fica no canto superior direito do cabeçalho da aba Novidades (Q-SOC-4 = A). |

## 3. Usuários e permissões

| Quem | Vê | Faz |
|---|---|---|
| Eu (dono do perfil) | Tudo do meu perfil, inclusive depoimentos pendentes e meus visitantes (se compartilho visitas) | Edito o perfil rico; apago qualquer recado, depoimento ou comentário no meu perfil ou nas minhas postagens; aprovo depoimentos; publico e apago postagens |
| Contato | Perfil rico, recados, depoimentos aprovados, postagens, fotos, curtidas e comentários | Escreve recado e depoimento; curte e comenta; apaga o que ele mesmo escreveu; denuncia |
| Autor de um depoimento | O próprio depoimento, pendente ou aprovado | Edita (volta a pendente) e apaga |
| Quem tem pedido pendente comigo | Só nome e foto (BR-PRF-005) | Nada da área social |
| Bloqueado / quem me bloqueou | Nada da área social do outro | Nada |
| Qualquer outra pessoa | Nada | Nada |
| Dono do projeto | Denúncias, pelo console do Firebase | Lê e apaga denúncias pelo console (fora do app) |

## 4. Escopo

**Incluído:** perfil rico; recados; depoimentos com aprovação; postagens com texto e até 1 foto; Novidades; curtidas; comentários; álbum automático; visitantes (opcional e recíproco); denúncia; aba Novidades; avisos no app; exclusão e exportação de todo o conteúdo social; área social como tela inicial e conversas abertas por um ícone (FR-SOC-018); cache das prévias de fotos no aparelho (BR-SOC-018).

**Não muda com a nova navegação:** nenhuma função de conversa (lista, busca, Arquivadas, nova conversa, novo grupo, chat, imagens, status, presença, gerenciar mensagens); só o caminho até a lista de conversas.

**Fora do escopo (decisões de 2026-12-28):** comunidades e fóruns (3A, reavaliar depois); avaliações confiável/legal/sexy e "fã" (4A); conteúdo visível para quem não é contato (1A); reações com emojis (12A; P-04 segue só como proposta); respostas a comentários (P-03 não aprovada); mais de 1 foto por postagem (6); álbuns separados (7A); vídeo, GIF, figurinhas; menções; compartilhar ou repostar; tela de moderação no app; push com o app fechado (PSH).

## 5. Fluxos

**Abrir o app (depois do STEP-SOC-11):** entrar (ou abrir o app logado) → aba Novidades. Antes do STEP-SOC-11 nada muda: a tela inicial continua sendo Conversas.

**Conversar (depois do STEP-SOC-11):** aba Novidades → ícone de conversas (com o número de conversas com não lidas) → lista de conversas (igual à aba Conversas de hoje, com "Voltar") → chat → voltar → lista de conversas → voltar → aba Novidades. Os outros caminhos até um chat não mudam: faixa de aviso (FR-PSH-001), "Enviar mensagem" no perfil, conversa a partir de Contatos.

**Ver um perfil social:** Contatos (ou chat 1:1, ou um nome numa postagem de contato) → perfil (FR-PRF-004) → seções: perfil rico, Recados, Depoimentos, Postagens, Fotos. Meu perfil: aba Novidades → "Meu perfil" (e, até o STEP-SOC-04, Conta → "Ver meu perfil").

**Recado:** perfil do contato → Recados → escrever → enviar → o recado aparece no topo; o dono recebe aviso no app.

**Depoimento:**
```
Autor escreve ─► pendente (só dono e autor veem) ─┬─ dono aprova ─► aprovado (contatos do dono veem)
                                                  └─ dono apaga ─► some
Autor edita aprovado ─► volta a pendente ─► ...
```

**Postagem:** aba Novidades → "Nova postagem" → texto e/ou foto (galeria ou câmera, como na BR-ATT) → publicar → aparece no meu perfil e nas Novidades dos meus contatos.

**Curtir / comentar:** numa postagem → "Curtir" (alterna) ou "Comentar" → texto → enviar.

**Visitantes:** Conta → Privacidade → "Compartilhar minhas visitas" (desligado por padrão) → ligado: as minhas visitas a perfis de contatos que também compartilham ficam registradas, e eu vejo quem visitou o meu → "Visitantes recentes" no meu perfil.

**Denúncia:** segurar (ou "…") um conteúdo de outra pessoa → "Denunciar" → escolher o motivo → confirmar → conteúdo escondido para mim, autor bloqueado, denúncia gravada.

## 6. Requisitos funcionais

**FR-SOC-001 — Perfil rico** (BR-SOC-001, BR-SOC-002) — *STEP-SOC-01.*
Como usuário, quero escrever "Sobre mim", "Humor" e "Interesses", para que meus contatos me conheçam.
- Dado que estou em Conta → Perfil, quando preencho "Sobre mim" com 300 caracteres e salvo com conexão, então vejo "Perfil atualizado." e meus contatos veem o texto no meu perfil social.
- Dado um campo acima do limite (por exemplo "Humor" com 61 caracteres), então o campo não aceita mais caracteres e o contador mostra "60/60".
- Dado que apago todo o texto de um campo e salvo, então a seção correspondente some do meu perfil (campo vazio não aparece).
- Dado que estou sem conexão ao salvar, então vejo "Sem conexão com a internet." e nada é gravado.
- Dado que salvo com conexão e só a gravação do perfil rico falha, então vejo "Não foi possível salvar. Tente de novo." e o texto continua nos campos.
- Dado que salvo com conexão e falham a gravação do nome ou da foto e também a do perfil rico, então vejo a mensagem de hoje do nome ou da foto seguida de "Não foi possível salvar Humor, Sobre mim e Interesses. Tente de novo." (decisão 2A de 2026-12-29).
- Dado que alguém tem só um pedido pendente comigo, quando abre o meu perfil, então vê só nome e foto, sem perfil rico.

**FR-SOC-002 — Perfil social de um contato** (BR-SOC-001, BR-SOC-012) — *STEP-SOC-01, seções completadas nos passos seguintes.*
Como contato, quero abrir o perfil social de alguém, para ver o que ele compartilha.
- Dado que Ana é minha contato, quando abro o perfil dela, então vejo nome, foto, perfil rico e as seções já disponíveis; o e-mail dela não aparece no cabeçalho do perfil social (decisão 1A de 2026-12-29, como no design). Na tela de um ex-contato (somente leitura), o e-mail continua como hoje.
- Dado que Ana me removeu ou bloqueou (ou eu a bloqueei) com o perfil aberto, então em até 5 s as seções sociais somem e aparece o estado da conta atual (somente leitura ou bloqueado, como no CON).
- Dado que Ana excluiu a conta, então vejo "Usuário excluído" sem seções sociais (FR-DEL, P-DEL-D1).
- Dado que não há conexão, então vejo o estado de erro do app com "Tentar de novo".

**FR-SOC-003 — Escrever recado** (BR-SOC-003, BR-SOC-012, BR-SOC-013) — *STEP-SOC-02.*
Como contato, quero escrever um recado no perfil de alguém, para falar com ele de forma pública aos contatos dele.
- Dado que estou no perfil de Ana, quando escrevo "Feliz aniversário!" e envio, então o recado aparece no topo da lista com meu nome e a hora, e Ana vê a faixa "Novo recado de Bruno" se estiver com o app aberto (texto final do UI).
- Dado que envio outro recado menos de 10 s depois do anterior, então vejo "Aguarde alguns segundos para enviar outro recado." e nada é gravado.
- Dado um recado vazio ou só com espaços, então "Enviar" fica desativado.
- Dado que Ana me bloqueou entre abrir o perfil e enviar, então vejo "Não foi possível enviar o recado." e nada é gravado.
- Dado o meu próprio perfil, então não existe campo para escrever recado (S-SOC-1).

**FR-SOC-004 — Ler e apagar recados** (BR-SOC-003, BR-SOC-012) — *STEP-SOC-02.*
- Dado um perfil com 45 recados, quando abro Recados, então vejo os 20 mais recentes e "Ver mais" carrega os próximos 20.
- Dado o meu perfil, quando seguro um recado qualquer → "Apagar" → confirmo, então ele some para todos.
- Dado um recado que eu escrevi no perfil de Ana, quando seguro → "Apagar", então ele some para todos.
- Dado um recado escrito por Carlos no perfil de Ana (eu não sou nem Carlos nem Ana), então não vejo "Apagar", só "Denunciar" (a partir do STEP-SOC-09).
- Dado que o autor de um recado não é meu contato, então vejo o nome dele com avatar de iniciais, sem foto e sem abrir o perfil dele (8A).
- Dado que o autor de um recado no perfil de Ana é alguém que eu bloqueei, então esse recado não aparece para mim; se foi o autor quem me bloqueou, o recado continua aparecendo (BR-SOC-012, Q-DM-19 = A).
- Dado que estou em Recados de Ana e ela me remove ou me bloqueia, então em até 5 s a lista some e vejo "Vocês não são mais contatos."; se a conta de Ana foi excluída, vejo "Esta conta foi excluída." (não há estado próprio de "bloqueado").
- Dado que chega um recado novo com a lista aberta, então ele entra no topo só com um esmaecimento (fade), sem animação de altura.

**FR-SOC-005 — Escrever depoimento** (BR-SOC-004, BR-SOC-013) — *STEP-SOC-03.*
Como contato, quero escrever um depoimento sobre alguém, para registrar o que penso dele.
- Dado que nunca escrevi depoimento para Ana, quando escrevo e envio, então vejo "Depoimento enviado. Ele aparece depois que Ana aprovar." e Ana vê a faixa de aviso e o número de pendentes.
- Dado que já tenho um depoimento (pendente ou aprovado) para Ana, então não vejo "Escrever depoimento", e sim "Editar meu depoimento".
- Dado que edito meu depoimento aprovado e salvo, então ele volta a pendente, some da lista pública de Ana e Ana precisa aprovar de novo (11A).
- Dado que apago meu depoimento, então ele some para todos.
- Dado o meu próprio perfil, então não posso escrever depoimento para mim.
- Dado que edito meu depoimento aprovado para Ana, então o aviso usa o nome dela, sem "dele(a)/ele(a)" (o app não sabe o gênero): "Ao salvar, o depoimento sai do perfil de Ana até Ana aprovar de novo.".
- Dado que edito meu depoimento várias vezes, então não há limite de edições; cada edição volta a pendente e avisa Ana (aceito em 2026-12-29).

**FR-SOC-006 — Aprovar e remover depoimentos** (BR-SOC-004) — *STEP-SOC-03.*
Como dono do perfil, quero aprovar depoimentos, para decidir o que meus contatos leem sobre mim.
- Dado um depoimento pendente de Bruno, quando toco em "Aprovar", então ele aparece para meus contatos e o número de pendentes diminui 1.
- Dado um depoimento pendente ou aprovado, quando toco em "Apagar" e confirmo, então ele some e Bruno pode escrever outro.
- Dado que Bruno apaga o depoimento enquanto eu estou aprovando, então vejo "Este depoimento não existe mais." e nada é gravado.
- Dado que Bruno deixa de ser meu contato, então o depoimento dele continua no meu perfil até eu apagar (S-SOC-11), com nome e avatar de iniciais para quem não é contato dele.
- Dado que Bruno edita um depoimento que eu já tinha aprovado, então em Pendentes ele aparece com a marca "Editado" (texto final do UI); um depoimento pendente que nunca foi aprovado não tem a marca. Ao aprovar de novo, a marca some (o depoimento passa a aprovado).
- Dado que estou em Depoimentos do meu perfil e chega um pendente, então ele entra com esmaecimento (fade) e a marca "Novo", e "Pendentes (n)" é atualizado; não há aviso "1 novo" na lista.

**FR-SOC-007 — Publicar postagem** (BR-SOC-005, BR-SOC-006) — *STEP-SOC-04.*
Como usuário, quero publicar texto e/ou uma foto, para compartilhar com meus contatos.
- Dado que escrevo um texto e escolho uma foto, quando toco em "Publicar" com conexão, então a postagem aparece no topo do meu perfil e das Novidades dos meus contatos.
- Dado uma postagem sem texto e sem foto, então "Publicar" fica desativado.
- Dado que já tenho 50 postagens com foto, quando tento escolher uma foto, então vejo "Você chegou ao limite de 50 fotos. Apague uma postagem com foto para publicar outra." e posso publicar só texto.
- Dado que publico menos de 30 s depois da postagem anterior, então vejo "Aguarde alguns segundos para publicar de novo." e nada é gravado.
- Dado que a conexão cai durante a publicação ou ela demora mais de 15 s, então vejo "Não foi possível publicar. Tente de novo.", o texto e a foto continuam na tela e nada fica gravado pela metade (operação única).
- Dado uma foto que, comprimida, não cabe nos limites da BR-SOC-005, então vejo a mesma mensagem de imagem grande da BR-ATT e a postagem não é publicada.

**FR-SOC-008 — Novidades** (BR-SOC-006, BR-SOC-012) — *STEP-SOC-04.*
Como usuário, quero ver as postagens dos meus contatos em ordem, para acompanhar o que eles publicam.
- Dado que abro a aba Novidades, então vejo as 20 postagens mais recentes (minhas e dos contatos), da mais nova para a mais antiga, e ao rolar até o fim carregam as próximas 20.
- Dado que não há nenhuma postagem, então vejo o estado vazio com "Nova postagem".
- Dado que um contato publica com a aba aberta, então aparece um aviso "Novas postagens" no topo, e as postagens só entram quando toco nele (a lista não pula sozinha).
- Dado uma postagem de alguém que deixou de ser meu contato ou que eu bloqueei, então ela não aparece mais.
- Dado uma postagem com foto, então a lista mostra a prévia (BR-SOC-005) e a foto completa só é baixada ao tocar.

**FR-SOC-009 — Apagar postagem** (BR-SOC-005) — *STEP-SOC-04.*
- Dado a minha postagem, quando toco em "…" → "Apagar" → confirmo, então ela, a foto, as curtidas e os comentários somem para todos e, se tinha foto, o meu contador de fotos diminui 1.
- Dado a postagem de outra pessoa, então não vejo "Apagar".
- Dado que estou sem conexão, então vejo "Sem conexão com a internet." e nada muda.

**FR-SOC-010 — Curtir** (BR-SOC-007) — *STEP-SOC-05.*
Como contato, quero curtir uma postagem, para mostrar que gostei.
- Dado uma postagem que não curti, quando toco em "Curtir", então o botão fica marcado e o número sobe 1.
- Dado uma postagem que curti, quando toco de novo, então a curtida sai e o número desce 1.
- Dado que toco em "Curtir" 5 vezes rápido, então o resultado final é o do último toque e o número no servidor fica certo (sem curtida duplicada).
- Dado que toco no número de curtidas, então vejo a lista de quem curtiu (contatos com foto; não contatos só com nome e iniciais; bloqueados não aparecem).
- Dado que estou sem conexão, então vejo "Sem conexão com a internet." e o botão volta ao estado anterior.

**FR-SOC-011 — Comentar** (BR-SOC-008, BR-SOC-013) — *STEP-SOC-06.*
- Dado uma postagem, quando escrevo "Que foto linda!" e envio, então o comentário aparece no fim da lista, o número de comentários sobe 1 e o dono da postagem vê a faixa de aviso.
- Dado uma postagem com 70 comentários, então vejo os 30 mais antigos e "Ver mais comentários" carrega os próximos 30.
- Dado um comentário vazio, então "Enviar" fica desativado; acima de 500 caracteres, o campo não aceita mais.
- Dado que comento menos de 5 s depois do meu comentário anterior, então vejo "Aguarde alguns segundos para comentar de novo."
- Dado que a postagem foi apagada enquanto eu escrevia, então vejo "Esta postagem não existe mais." e nada é gravado.

**FR-SOC-012 — Apagar comentários** (BR-SOC-008) — *STEP-SOC-06.*
- Dado um comentário meu em qualquer postagem, quando seguro → "Apagar", então ele some e o número desce 1.
- Dado um comentário de outra pessoa na minha postagem, quando seguro → "Apagar" → confirmo, então ele some para todos.
- Dado um comentário de outra pessoa numa postagem que não é minha, então não vejo "Apagar".

**FR-SOC-013 — Fotos (álbum automático)** (BR-SOC-009) — *STEP-SOC-07.*
- Dado que tenho 12 postagens com foto, quando abro Fotos no meu perfil, então vejo as 12 prévias, da mais nova para a mais antiga.
- Dado que toco numa foto, então ela abre em tela cheia (visualizador do ATT) com o atalho para a postagem.
- Dado que apago uma postagem com foto, então a foto some de Fotos.
- Dado um perfil sem fotos, então a seção mostra o estado vazio.

**FR-SOC-014 — Visitantes recentes** (BR-SOC-010) — *STEP-SOC-08.*
Como usuário, quero ver quem visitou meu perfil, desde que eu também mostre as minhas visitas, para que seja justo para os dois lados (5B).
- Dado que eu e Ana compartilhamos visitas, quando Ana abre o meu perfil social, então Ana aparece em "Visitantes recentes" com a data e a hora da visita.
- Dado que Ana não compartilha visitas, quando ela abre o meu perfil, então nada é gravado e ela não aparece.
- Dado que eu não compartilho visitas, então não vejo "Visitantes recentes", e as minhas visitas não são gravadas.
- Dado que ligo "Compartilhar minhas visitas", então vejo "Suas visitas a perfis de contatos passam a ser mostradas a quem também compartilha. Você verá quem visitou o seu perfil." antes de confirmar.
- Dado que desligo, então todas as visitas que eu fiz e a minha lista de visitantes são apagadas, e vejo "Visitas apagadas.".
- Dado que Ana abre o meu perfil 4 vezes em 1 hora, então aparece uma só visita, com a hora da primeira.
- Dado uma visita de mais de 30 dias, então ela não aparece e é apagada quando abro a lista.

**FR-SOC-015 — Denunciar** (BR-SOC-011) — *STEP-SOC-09.*
Como usuário, quero denunciar um conteúdo ofensivo, para não vê-lo mais e avisar o dono do projeto.
- Dado um recado, depoimento, postagem ou comentário de outra pessoa, quando escolho "Denunciar" → motivo "Assédio" → "Denunciar e bloquear", então o conteúdo some para mim, o autor fica bloqueado (FR-CON de bloquear, mesmas consequências) e vejo "Denúncia enviada. {nome} foi bloqueado.".
- Dado um conteúdo meu, então "Denunciar" não aparece.
- Dado que o autor já está bloqueado (por exemplo, o conteúdo apareceu antes do bloqueio chegar), então a denúncia é gravada e vejo só "Denúncia enviada.".
- Dado que já denunciei este conteúdo e depois desbloqueei o autor, quando escolho "Denunciar" → motivo → "Denunciar e bloquear", então o autor é bloqueado de novo (mesmas consequências), nenhuma denúncia nova é gravada (vale a primeira, com o motivo dela) e vejo "Você já denunciou este conteúdo. {nome} foi bloqueado." (BR-SOC-011, Q-SOC-11 = A).
- Dado que já denunciei este conteúdo e o autor continua bloqueado, quando escolho "Denunciar e bloquear", então nada é gravado e vejo "Você já denunciou este conteúdo." (BR-SOC-011, Q-SOC-11 = A).
- Dado que estou sem conexão, então vejo "Sem conexão com a internet." e nada é gravado.
- Dado qualquer usuário do app, então nenhuma tela mostra denúncias; só o dono do projeto as lê no console.
- Dado que Ana denunciou um recado de Bruno e depois Bruno (ou Ana) exclui a conta, então a denúncia continua no console só com tipo, motivo e data, na chave de Bruno; a cópia (quem denunciou, dono, conteúdo, texto e prévia) é apagada (BR-SOC-011, Q-SOC-1 = C).

**FR-SOC-016 — Aba nova e avisos** (BR-SOC-013) — *STEP-SOC-04 (aba); avisos nos passos de cada conteúdo.*
- Dado que entro no app depois do STEP-SOC-04, então vejo a aba "Novidades" (Q-SOC-8 = A) com a lista Novidades, "Nova postagem" e "Meu perfil". Até o STEP-SOC-11, as 4 abas atuais continuam e a posição da aba Novidades na barra é a do design (14A); a partir do STEP-SOC-11, ela é a primeira aba e a tela inicial (FR-SOC-018).
- Dado que tenho 2 depoimentos pendentes, então a aba mostra o número 2; ao aprovar ou apagar um, mostra 1; com 0, não mostra número.
- Dado que recebo um recado, um depoimento ou um comentário na minha postagem com o app aberto, então vejo a faixa de aviso no app (regras da PSH: 4 s, sem faixa nas condições da BR-PSH-006, 007 e 009), e o toque abre o lugar do conteúdo.
- Dado que estou em Recados do meu perfil e Bruno escreve um recado, então não vejo faixa e o recado aparece no topo da lista em até 5 s, sem eu recarregar (BR-SOC-013, Q-SOC-7 = A); o mesmo vale para Depoimentos do meu perfil (depoimento pendente) e para a minha postagem aberta (comentário novo).
- Dado que estou em Depoimentos do meu perfil no segmento Aprovados e chega um depoimento pendente, então não vejo faixa e só o número "Pendentes (n)" sobe 1.
- Dado que estou noutra tela (por exemplo, no perfil de Carla) quando Bruno escreve um recado no meu perfil, então vejo a faixa normalmente.
- Dado uma curtida, uma visita ou uma postagem nova de contato, então não há faixa.

**FR-SOC-017 — Exclusão de conta e exportação** (BR-SOC-014, BR-SOC-015) — *em cada passo SOC.*
- Dado que excluo a conta (FR-DEL), então somem: perfil rico, recados no meu perfil e os que escrevi, depoimentos recebidos e escritos, postagens com fotos, curtidas e comentários delas, minhas curtidas e comentários em postagens de outros (com os números ajustados), visitas feitas e recebidas e minha configuração de visitas (10A).
- Dado que um contato abre as Novidades depois disso, então as minhas postagens não aparecem (entradas apagadas na exclusão ou limpas quando ele as encontrar).
- Dado que uso "Baixar meus dados" (FR-DEL-003), então o arquivo traz, além do que já traz: perfil rico, minhas postagens (texto, data, número de curtidas e comentários), meus comentários e recados escritos, recados e depoimentos recebidos, depoimentos escritos, configuração e visitas que eu fiz.

**FR-SOC-018 — Área social como tela inicial e conversas por ícone** (BR-SOC-017) — *STEP-SOC-11 (Q-SOC-3 a Q-SOC-6 = A).*
Como usuário, quero que o app abra na área social e que as conversas fiquem a um toque, para que o foco seja o que meus contatos compartilham, sem perder o acesso rápido ao chat.
> Decidido em 2026-12-29 (Q-SOC-3 a Q-SOC-6 = A): tela inicial = aba Novidades; a aba Conversas sai da barra (abas: Novidades, Contatos, Pedidos, Conta); ícone de conversas no canto superior direito do cabeçalho da aba Novidades, e só ele mostra o número de conversas com não lidas.
- Dado que entro no app (login ou app já logado aberto do zero) depois do STEP-SOC-11, então a primeira tela é a aba Novidades, não a lista de conversas; a barra tem 4 abas: Novidades, Contatos, Pedidos, Conta.
- Dado a tela inicial, então vejo o ícone de conversas no canto superior direito do cabeçalho; quando toco nele, então abre a lista de conversas com tudo o que a aba Conversas tem hoje (busca, Arquivadas, "Nova conversa", novo grupo, estados carregando / vazio / erro / sem conexão) e um botão "Voltar".
- Dado que 3 conversas têm não lidas, então o ícone de conversas mostra "3" (nenhum outro lugar mostra esse número; mesma contagem da BR-UNR-003: conversas, não mensagens; arquivadas fora; silenciadas fora a partir do STEP-MUT-01 (BR-MUT-004); "99+" acima de 99); com 0, não mostra número. Rótulos acessíveis: "Conversas" (0), "Conversas, 1 não lida" (1), "Conversas, N não lidas" (2 a 99, por exemplo "Conversas, 3 não lidas"), "Conversas, mais de 99 não lidas" ("99+").
- Dado que abro um chat e leio as mensagens, então o número do ícone diminui em até 1 s, como o badge de hoje (FR-UNR-002).
- Dado que estou em qualquer tela e chega uma mensagem de Ana, então a faixa de aviso aparece como hoje (FR-PSH-001) e o toque abre o chat com Ana direto, sem passar pela lista; ao voltar do chat, volto à tela onde eu estava (S-SOC-16).
- Dado que estou no chat com Ana e chega mensagem dela, então não há faixa (como hoje).
- Dado que meu pedido foi aceito por Bruno, então o toque na faixa abre o chat com Bruno, como hoje (FR-PSH-002).
- Dado que estou na lista de conversas e toco em "Voltar" (ou no voltar do Android), então volto à aba Novidades.
- Dado que estou na aba Novidades e uso o voltar do Android, então o app vai para o segundo plano, como hoje na aba Conversas (S-SOC-15).
- Dado que o app volta do segundo plano, então continuo na tela em que estava (não volta para a tela inicial) (S-SOC-15).
- Dado que meu e-mail não está confirmado, então o aviso "Confirme seu e-mail" (D18) aparece na aba Novidades e na aba Conta (S-SOC-17).
- Dado que as Novidades não carregam (erro ou sem conexão), então o ícone de conversas continua visível e funcionando, e a lista de conversas abre normalmente (S-SOC-18).
- Dado que o STEP-SOC-11 ainda não foi publicado, então nada muda: a aba Conversas continua sendo a primeira e a tela inicial.
- Dado que saio da conta e entro de novo, então a primeira tela é a aba Novidades.
- Dado a aba Contatos, Pedidos ou Conta, então não há ícone de conversas no cabeçalho; chego às conversas pela aba Novidades, pelas faixas ou por "Enviar mensagem" (como hoje).

## 7. Regras de negócio

- **BR-SOC-001 — Quem vê (1A).** O conteúdo social de X (perfil rico, recados, depoimentos aprovados, postagens, fotos, curtidas, comentários) só é legível por X e pelos contatos mútuos de X que não bloquearam X nem foram bloqueados por X, e nunca por conta marcada como excluída (BR-DEL-011). Quem só tem pedido pendente vê nome e foto (BR-PRF-005), nada mais. Exemplo: Bruno é contato de Ana mas não de Carlos; Carlos, contato de Ana, lê o recado de Bruno no perfil de Ana, mas não lê o perfil social de Bruno.
- **BR-SOC-002 — Perfil rico.** "Sobre mim": 0 a 500 caracteres. "Humor": 0 a 60. "Interesses": 0 a 200. Todos opcionais, texto livre com emojis do teclado (contagem como na L-DLV-4), sem espaços nas pontas. Gravar exige conexão.
- **BR-SOC-003 — Recados.** Texto de 1 a 500 caracteres, sem imagem. Só um contato do dono do perfil escreve; não no próprio perfil (S-SOC-1). Sem edição (S-SOC-2). Intervalo mínimo de 10 s entre dois recados do mesmo autor (em qualquer perfil), conferido pelas regras com `now`. Ordem: mais recente primeiro; páginas de 20. Apagam: o dono do perfil (qualquer recado) e o autor (o próprio). O nome do autor é guardado junto (como na BR-PRF-006) para quem não é contato dele.
- **BR-SOC-004 — Depoimentos (11A).** Texto de 1 a 1000 caracteres. Um por autor por perfil. Estados: `pendente` → `aprovado` (só o dono aprova); editar um aprovado o devolve a `pendente`; não existe estado "recusado" (o dono apaga). Pendente: só dono e autor leem. Apagam: o dono e o autor. Ordem dos aprovados: aprovados mais recentemente primeiro. Sem limite de pendentes além de 1 por autor.
- **BR-SOC-005 — Postagens e fotos (6).** Texto de 0 a 1000 caracteres e no máximo 1 foto; pelo menos um dos dois. Foto completa: até 1024 px no lado maior e 150 KB, como na BR-ATT-002; prévia para listas: até 480 px e 40 KB (S-SOC-5); ambas `data:image/jpeg;base64,`. No máximo **50 postagens com foto existentes por pessoa** (apagar uma libera uma vaga); postagens só de texto não têm limite. Intervalo mínimo de 30 s entre postagens. Postagem, fotos, contador de fotos e entradas nas Novidades são gravados numa única operação. Sem edição (S-SOC-3). Só o autor apaga; apagar remove fotos, curtidas e comentários.
- **BR-SOC-006 — Novidades (2A).** Mostra as minhas postagens e as dos meus contatos atuais, por data de publicação (horário do servidor), mais nova primeiro, páginas de 20. Postagens de quem deixou de ser contato, de bloqueados (nos dois sentidos) e de contas excluídas não aparecem e são limpas aos poucos. Uma pessoa que vira contato depois vê nas Novidades só as postagens publicadas a partir daí; as anteriores aparecem no perfil dela (S-SOC-4).
- **BR-SOC-007 — Curtidas (12A).** Uma curtida por pessoa por postagem, alternável; pode curtir a própria postagem. O número mostrado é o contador gravado junto com a curtida, na mesma operação (+1 ao curtir, −1 ao descurtir), conferido pelas regras; nunca menor que 0. A lista de quem curtiu esconde bloqueados (nos dois sentidos), mas o número os inclui (S-SOC-8).
- **BR-SOC-008 — Comentários.** Texto de 1 a 500 caracteres, sem imagem, sem respostas encadeadas. Comenta quem pode ver a postagem (BR-SOC-001). Intervalo mínimo de 5 s entre comentários do mesmo autor. Ordem: mais antigo primeiro; páginas de 30. Apagam: o autor do comentário e o dono da postagem. Sem edição (S-SOC-2). Contador de comentários gravado na mesma operação. Comentários de bloqueados ficam escondidos para quem bloqueou ou foi bloqueado, mas entram no número.
- **BR-SOC-009 — Fotos (7A).** A seção Fotos é a lista das prévias das postagens com foto do dono do perfil, mais nova primeiro, sem gravação própria (não existe enviar direto para Fotos). Quem vê é quem vê as postagens.
- **BR-SOC-010 — Visitantes (5B).**
  - Configuração "Compartilhar minhas visitas": **desligada por padrão** (opt-in, como consentimento da LGPD, art. 7º, I); exige conexão para mudar, como na BR-PRS-010.
  - Uma visita = abrir o perfil social de um contato (não o próprio). Só é gravada se **visitante e dono** estão com a configuração ligada (recíproco); as regras conferem as duas.
  - No máximo 1 visita por visitante por perfil a cada 1 hora (dentro dela, a hora não muda). Cada visitante ocupa no máximo uma entrada por perfil (a mais recente).
  - Só o dono lê os próprios visitantes. A lista mostra no máximo os 20 mais recentes dos últimos 30 dias; as mais antigas são apagadas pelo app do dono ao abrir a lista (limpeza tardia).
  - Ao desligar: o app apaga numa só operação as visitas que eu fiz e a minha lista de visitantes. Visitas de quem deixou de ser contato, bloqueados e contas excluídas não aparecem e são limpas aos poucos.
  - Exemplo: eu e Ana ligadas; Ana abre meu perfil às 10:00 e às 10:40 → uma visita às 10:00; às 11:05 → a visita passa a 11:05.
- **BR-SOC-011 — Denúncia (9B).** Disponível em recado, depoimento, postagem e comentário de outra pessoa. Motivos: "Assédio ou ofensa", "Conteúdo impróprio", "Spam", "Outro". Efeito, numa operação: grava a denúncia (quem denunciou, autor, tipo e id do conteúdo, cópia do texto e, se houver, da prévia da foto, motivo, data do servidor) e bloqueia o autor (BR-CON de bloqueio, mesmas consequências). Nenhum usuário lê denúncias pelo app (regras negam leitura); o dono do projeto lê e apaga no console. Uma denúncia por pessoa por conteúdo: se já existe denúncia minha para o conteúdo, a operação só bloqueia o autor (se ele não estiver bloqueado); a denúncia não é gravada de novo nem atualizada (Q-SOC-11 = A). Exemplo: Ana denunciou um recado de Bruno por "Spam", desbloqueou Bruno e denuncia o mesmo recado por "Assédio" → Bruno é bloqueado, a denúncia continua "Spam" e Ana vê "Você já denunciou este conteúdo. Bruno foi bloqueado.". **Exclusão de conta (Q-SOC-1 = C):** a denúncia fica até o dono do projeto apagá-la no console. Ela é guardada em duas partes com a mesma chave (autor + id): o **registro** (tipo, motivo, data), que fica, e a **cópia** (quem denunciou, dono, id do conteúdo, texto e prévia), apagada na exclusão da conta de quem foi denunciado ou de quem denunciou (S-SOC-21). **Apagar uma denúncia no console:** o dono do projeto apaga as duas partes (registro e cópia, mesma chave). Exemplo: Ana denuncia um comentário de Bruno por "Spam"; Ana exclui a conta → fica "comentário · Spam · 2027-01-10" na chave de Bruno, sem texto, sem dono e sem Ana.
- **BR-SOC-012 — Bloqueio, remoção de contato e conta excluída.** **Bloqueio (Q-DM-19 = A, assimétrico):** em qualquer sentido, nenhum dos dois lê o perfil social do outro (BR-SOC-001) e as regras impedem novas gravações entre os dois (recado, depoimento, curtida e comentário na postagem do outro). **Em perfis e postagens de terceiros**, quem bloqueou deixa de ver o que o bloqueado escreveu (recados, depoimentos, comentários, nome nas curtidas); quem foi bloqueado continua vendo o que quem o bloqueou escreveu ali, antigo e novo, porque o app não sabe quem o bloqueou (o bloqueio é secreto, Q-DM-2). Exemplo: Bruno bloqueia Carol; no perfil de Ana, Bruno não vê os recados de Carol, e Carol continua vendo os recados de Bruno; Carol não lê o perfil de Bruno nem escreve nele, e Bruno também não lê o de Carol nem escreve nele. Remover contato: o acesso ao perfil social acaba na hora, nos dois sentidos; recados, depoimentos e comentários já escritos continuam onde estão (S-SOC-11), e o dono pode apagá-los. Conta excluída: BR-SOC-014.
- **BR-SOC-013 — Avisos.** Faixa no app (FR-PSH, com BR-PSH-006, 007 e 009) para: recado novo no meu perfil, depoimento novo ou editado pendente, comentário novo numa postagem minha. Sem faixa para curtida, visita, postagem de contato ou conteúdo de bloqueado. **Faixa com a tela de destino já aberta (Q-SOC-7 = A):** sem faixa quando a tela que o toque abriria é a tela visível: Recados do meu perfil (recado novo), Depoimentos do meu perfil (depoimento pendente) ou a minha postagem com os comentários (comentário novo). **Obrigatório:** essas três telas mostram o item novo em até 5 s, sem o usuário recarregar (recado e depoimento no topo; comentário no fim da lista carregada). Depoimentos do meu perfil conta como visível em qualquer segmento: com o segmento Aprovados aberto, chega um pendente → sem faixa, só o número "Pendentes (n)" sobe. Com a tela atrás de outra (por exemplo, um ActionSheet aberto) valem a BR-PSH-007 e a contagem normal. Exemplo: estou em Recados do meu perfil; Bruno escreve "oi" → sem faixa, "oi" aparece no topo em até 5 s; estou no perfil de Carla → faixa. Número na aba Novidades = depoimentos pendentes (até o STEP-SOC-04, no item "Ver meu perfil" da aba Conta) (S-SOC-9).
- **BR-SOC-014 — Exclusão de conta (10A).** A operação única da exclusão (W30, FR-DEL) passa a apagar todo o conteúdo social do usuário listado na FR-SOC-017, inclusive o que ele escreveu nos perfis e postagens dos outros, ajustando contadores. O que não couber na operação (por exemplo, entradas das Novidades dos contatos) é escondido pelas regras (BR-DEL-011 e postagem inexistente) e limpo aos poucos pelo app de cada um. Cada passo SOC inclui a sua parte desta regra.
- **BR-SOC-015 — Exportação.** "Baixar meus dados" (FR-DEL-003) inclui os itens da FR-SOC-017, inclusive os recados recebidos de autores que eu bloqueei (são dados sobre mim). Fotos: mesmo tratamento que o arquivo dá às imagens do chat. Conteúdo dos outros entra só quando é sobre mim (recados e depoimentos recebidos), com o autor pelo nome exibido (Q-DM-15 = A). **Dono do perfil ou da postagem onde escrevi** (recados e comentários que escrevi): o nome como o app mostra ("Você", nome do contato, "Usuário excluído"); quando o app não tem o nome (ex-contato sem conversa 1:1 comigo), o arquivo usa o texto fixo "Perfil de outra pessoa" para recados e "Postagem de outra pessoa" para comentários, sem uid (S-SOC-20). Exemplo: escrevi um recado para Carla, que me removeu e com quem nunca conversei → "Recado em: Perfil de outra pessoa".
- **BR-SOC-017 — Navegação principal (decisão do usuário, 2026-12-28).** Depois do STEP-SOC-11: (a) a tela inicial do app é a aba Novidades (Q-SOC-3 = A), que passa a ser a primeira aba; (b) a aba Conversas sai da barra (abas: Novidades, Contatos, Pedidos, Conta; Q-SOC-5 = A) e a lista de conversas é aberta pelo ícone de conversas no canto superior direito do cabeçalho da aba Novidades, por cima, com "Voltar" para a aba Novidades (Q-SOC-4 = A); (c) o número de conversas com não lidas aparece só no ícone de conversas, com a contagem da BR-UNR-003 (Q-SOC-6 = A); (d) os avisos no app continuam abrindo o chat direto (FR-PSH-001, 002); (e) nenhuma função de conversa muda. Antes do STEP-SOC-11, nada muda. Exemplo: Ana abre o app → vê Novidades; toca no ícone de conversas com "2" → vê a lista de conversas → abre o chat com Bruno → volta → lista → volta → Novidades.
- **BR-SOC-018 — Cache das prévias no aparelho (BA-SOC-1).** Obrigatório a partir do STEP-SOC-04. A prévia de uma postagem nunca muda; o app a guarda no aparelho pelo id da postagem e não a baixa de novo enquanto ela estiver guardada, inclusive depois de fechar e abrir o app. A foto completa é guardada só durante a sessão (até fechar o app). Limite do cache: 50 MB no aparelho; acima disso saem primeiro as prévias usadas há mais tempo (S-SOC-19). O cache é apagado ao sair da conta (BR-ACS-005) e na exclusão (S-DEL-6); a prévia de uma postagem que o app encontra apagada sai do cache. Exemplo: abro Novidades às 9:00 e baixo 20 prévias; às 18:00 abro de novo com 2 postagens novas → baixo só 2 prévias.
- **BR-SOC-016 — Textos.** Todos os textos do app em pt-BR (Q-PRF-1). Datas no formato da BR-UNR-004 / S-UNR-1.

## 8. Dados

Fonte técnica: `docs/data-model/` (DM-15, a fazer pelo `data-architect-nosql-senior`). Entidades de negócio:

| Entidade | Campos (obrigatório *) | Validações |
|---|---|---|
| Perfil rico | aboutMe, mood, interests, updatedAt* | BR-SOC-002 |
| Recado | id*, ownerUid*, authorUid*, authorName*, text*, createdAt* | BR-SOC-003 |
| Depoimento | ownerUid*, authorUid* (chave única do par), authorName*, text*, status* (`pendente`/`aprovado`), createdAt*, updatedAt*, approvedAt, wasApproved (obrigatório quando um aprovado é editado: marca "Editado") | BR-SOC-004 (BA-SOC-2) |
| Postagem | id*, authorUid*, text, photo (completa), preview, createdAt*, likeCount*, commentCount* | BR-SOC-005 (sem authorName: quem lê já é contato do autor e o nome vem do perfil; BA-SOC-2) |
| Contador de fotos | uid*, count* (0–50) | BR-SOC-005 |
| Entrada de Novidades | uid do leitor*, postId*, authorUid*, createdAt* | BR-SOC-006 |
| Curtida | postId*, uid*, authorName*, createdAt* | BR-SOC-007 (authorName porque a FR-SOC-010 mostra o nome de não contatos; BA-SOC-2) |
| Comentário | id*, postId*, authorUid*, authorName*, text*, createdAt* | BR-SOC-008 |
| Configuração de visitas | uid*, shareVisits* (bool, padrão false) | BR-SOC-010 |
| Visita | ownerUid*, visitorUid*, visitedAt* | BR-SOC-010 |
| Denúncia (duas partes, mesma chave autor + id) | **Registro:** authorUid* (na chave), id*, contentType*, reason*, createdAt*; fica após exclusão. **Cópia:** reporterUid*, ownerUid*, contentId*, postId (comentário), text, preview; apagada na exclusão de qualquer uma das duas contas | BR-SOC-011, S-SOC-21 |
| Marcas de tempo de envio | uid*, último recado/postagem/comentário | BR-SOC-003, 005, 008 |
| Índices "o que eu escrevi" | recados, comentários, curtidas, visitas feitas | BR-SOC-010, 014, 015 |

Relações: perfil 1–N recados, 1–N depoimentos (1 por autor), 1–N postagens; postagem 1–N curtidas e comentários. Retenção: enquanto a conta existir (BA-8), exceto visitas (30 dias) e denúncias (até o dono do projeto apagar no console, sem cópia do conteúdo depois de uma exclusão; BR-SOC-011).

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Sem conexão ao gravar qualquer conteúdo social | "Sem conexão com a internet."; nada é gravado (sem fila, como S-MSG-3) |
| Gravação sem resposta em 15 s | "Não foi possível {ação}. Tente de novo."; o texto digitado continua no campo |
| Conteúdo apagado enquanto está aberto | Some da tela em até 5 s; ação sobre ele: "Este conteúdo não existe mais." |
| Perda de acesso (remoção, bloqueio, exclusão) com o perfil aberto | FR-SOC-002 |
| Limite de 50 fotos | FR-SOC-007 |
| Gravações rápidas demais | Mensagens das FR-SOC-003, 007 e 011 |
| Duas curtidas simultâneas da mesma pessoa (dois aparelhos) | Uma só vale; contador conferido pelas regras |
| Dono apaga comentário enquanto o autor apaga | Sem erro para nenhum dos dois |
| Foto não carrega | Espaço da prévia com "Tentar de novo" (como no ATT) |
| Autor de conteúdo com conta excluída | Conteúdo já apagado na exclusão; sobras não aparecem |
| Depoimento editado enquanto o dono aprova | As regras só aprovam se o texto não mudou desde a leitura do dono; senão a aprovação é recusada e o dono vê "Este depoimento foi alterado. Confira de novo." |
| Recado, depoimento ou comentário novo com a tela de destino aberta | Sem faixa; o item aparece em até 5 s sem recarregar (BR-SOC-013) |
| Lista de conversas sem conexão ou com erro, aberta pelo ícone | Os mesmos estados de hoje da aba Conversas; "Voltar" leva à aba Novidades (FR-SOC-018) |
| Lista vazia (recados, depoimentos, Novidades, Fotos, visitantes) | Estado vazio com texto e, quando couber, ação |

## 10. Integrações

Nenhuma nova. Usa Firebase Auth e Realtime Database (Spark), a câmera e a galeria pelo mesmo caminho do ATT (Expo Go) e os avisos no app da PSH. Denúncias: leitura manual no console do Firebase pelo dono do projeto.

## 11. Requisitos não funcionais

- **Desempenho:** perfil social e primeira página das Novidades em até 3 s em 4G; prévias, não as fotos completas, nas listas.
- **Cota (Spark):** 50 fotos × ≈ 255 KB (completa ≈ 200 KB + prévia ≈ 55 KB, em base64) ≈ 12,8 MB por pessoa; 50 pessoas no limite ≈ 640 MB, dividindo o 1 GB com as imagens do chat (estimativa do DADOS, BA-SOC-1; antes 190 KB, 9,5 MB e 475 MB). O cache de prévias no aparelho (BR-SOC-018) é obrigatório para não gastar a cota de download. O DADOS confirma o tamanho das escritas (Novidades com 500 contatos ≈ 500 caminhos por postagem; W30 ampliado).
- **Segurança:** toda regra de leitura e gravação do §7 garantida pelas Security Rules e coberta por testes de regras (positivos e negativos por caminho), inclusive BR-DEL-011.
- **Privacidade (LGPD):** visitas opt-in, recíprocas, apagáveis a qualquer momento e com 30 dias de retenção; conteúdo social apagado na exclusão; exportação completa; denúncias sem leitura no app.
- **Acessibilidade:** mesmos critérios do design-refresh (área de toque 48, leitores de tela, escala de fonte).
- **Plataformas:** iOS e Android no Expo Go, temas claro e escuro.

## 12. Suposições

Propostas pela analista em 2026-12-28; **S-SOC-1 a 14 confirmadas pelo usuário em 2026-12-28 (Q-SOC-2, opção A); S-SOC-15 a 19 confirmadas em 2026-12-29 (Q-SOC-9 = A); S-SOC-20 e 21 confirmadas em 2026-12-29 (Q-SOC-10 = A).** A S-SOC-4 continua dependendo da forma escolhida pelo DADOS, como diz o seu texto.

| ID | Suposição |
|---|---|
| S-SOC-1 | Não é possível escrever recado ou depoimento no próprio perfil. |
| S-SOC-2 | Nesta primeira fase, recados e comentários não são editáveis (apagar e escrever de novo). A edição pode voltar como proposta numa fase futura. |
| S-SOC-3 | Nesta primeira fase, postagens não são editáveis (apagar e publicar de novo). A edição pode voltar como proposta numa fase futura. |
| S-SOC-4 | Quem vira contato depois só vê nas Novidades as postagens publicadas a partir daí; as anteriores ficam no perfil (depende da forma escolhida pelo DADOS; se ele escolher ler sob demanda, a suposição cai). |
| S-SOC-5 | Prévia das fotos para listas: até 480 px e 40 KB. |
| S-SOC-6 | Limites de texto: Sobre mim 500, Humor 60, Interesses 200, recado 500, depoimento 1000, postagem 1000, comentário 500. |
| S-SOC-7 | Intervalos mínimos: recado 10 s, postagem 30 s, comentário 5 s. |
| S-SOC-8 | Curtidas e comentários de bloqueados entram nos números, mas não nas listas. |
| S-SOC-9 | O número na aba Novidades conta só depoimentos pendentes. |
| S-SOC-10 | Visitas: 1 por hora por visitante, lista com até 20 dos últimos 30 dias. |
| S-SOC-11 | Ao remover um contato, o que ele escreveu no meu perfil e nas minhas postagens continua até eu apagar. |
| S-SOC-12 | Páginas: recados 20, Novidades 20, comentários 30. |
| S-SOC-13 | Ações sociais exigem conexão no toque (como a S-MSG-3), sem fila. |
| S-SOC-14 | Não há aviso quando um depoimento é aprovado ou apagado pelo dono. |
| S-SOC-15 | Depois do STEP-SOC-11, o voltar do Android na aba Novidades (tela inicial) leva o app ao segundo plano (como hoje na aba Conversas), e ao voltar do segundo plano continuo na tela em que estava (FR-SOC-018). |
| S-SOC-16 | Depois do STEP-SOC-11, o toque numa faixa de mensagem ou de pedido aceito abre o chat direto, sem passar pela lista de conversas, e o voltar do chat leva à tela onde eu estava (FR-SOC-018, FR-PSH-001, 002). |
| S-SOC-17 | O aviso "Confirme seu e-mail" (D18), hoje na aba Conversas, aparece na aba Novidades (tela inicial) e na aba Conta depois do STEP-SOC-11 (FR-SOC-018). |
| S-SOC-18 | Se as Novidades não carregam (erro ou sem conexão), o ícone de conversas continua visível e funcionando e a lista de conversas abre normalmente (FR-SOC-018). |
| S-SOC-19 | O cache de prévias no aparelho tem limite de 50 MB; acima disso saem primeiro as prévias usadas há mais tempo (BR-SOC-018). |
| S-SOC-20 | Na exportação, o recado ou comentário que escrevi no perfil ou na postagem de um ex-contato sem conversa 1:1 comigo aparece com o texto fixo "Perfil de outra pessoa" (recado) ou "Postagem de outra pessoa" (comentário), sem uid (BR-SOC-015, BA-SOC-3 do DADOS). |
| S-SOC-21 | Na opção C da Q-SOC-1, depois da exclusão de qualquer uma das duas contas a denúncia guarda só tipo, motivo e data, mais a referência técnica ao autor do conteúdo (na chave da denúncia, sem texto e sem nome); sem ela o registro do abuso não diria de quem é. Dono, conteúdo e quem denunciou saem junto com a cópia. A referência a uma conta excluída não leva a nenhum dado (BR-SOC-011; DM-15 do DADOS). Confirmada em 2026-12-29 (Q-SOC-10 = A); texto ajustado no mesmo dia ao desenho final do DADOS, que guarda menos do que a versão confirmada. |

## 13. Ordem de implementação

Pré-requisito: STEP-QLT-01 e STEP-QLT-02 concluídos (13A), Q-SOC-2 respondida (2026-12-28, feito), Q-SOC-1 e Q-SOC-3 a 9 respondidas (2026-12-29, feito), DM-15 do DADOS e direção visual do UI (STEP-SOC-00, com a revisão da navegação) prontos. Cada passo deixa o app funcionando e pode ser publicado sozinho; regras e app do mesmo passo são publicados juntos. **Cada passo inclui a sua parte da exclusão de conta (BR-SOC-014) e da exportação (BR-SOC-015)**: nenhum passo cria dado que a exclusão não apague.

| Passo | Título | FR / BR | Depende de | Agentes | Paralelo com |
|---|---|---|---|---|---|
| STEP-SOC-00 | Modelo de dados e direção visual da fase 5 — **concluído** (PR #83) | todos (desenho) | QLT-01, QLT-02, Q-SOC-2 (respondida em 2026-12-28) | DADOS, UI | — |
| STEP-SOC-01 | Perfil rico e perfil social — **concluído** (PR #84) | FR-SOC-001, 002, 017; BR-SOC-001, 002, 012, 014, 015 | SOC-00 | DADOS, MOB | — |
| STEP-SOC-02 | Recados — **concluído** (PR #85) | FR-SOC-003, 004, 017; BR-SOC-003, 012, 013 | SOC-01 | DADOS, MOB | SOC-03 (merges em sequência) |
| STEP-SOC-03 | Depoimentos — **concluído** (PR #86) | FR-SOC-005, 006, 017; BR-SOC-004, 013 | SOC-01 | DADOS, MOB | SOC-02 |
| STEP-SOC-04 | Postagens, Novidades e aba Novidades — **concluído** (PR #87) | FR-SOC-007, 008, 009, 016, 017; BR-SOC-005, 006, 013 | SOC-01 | DADOS, MOB | — |
| STEP-SOC-11 | Área social como tela inicial e conversas por ícone — **concluído** (PR #88) | FR-SOC-018; BR-SOC-017; S-SOC-15 a 18 | SOC-04 | UI (no SOC-00), MOB | SOC-05 a 08 (merges em sequência) |
| STEP-SOC-05 | Curtidas — **concluído** (PR #89) | FR-SOC-010, 017; BR-SOC-007 | SOC-04 | DADOS, MOB | SOC-07, SOC-08, SOC-11 |
| STEP-SOC-06 | Comentários — **concluído** (PR #90) | FR-SOC-011, 012, 017; BR-SOC-008, 013 | SOC-04 | DADOS, MOB | SOC-07, SOC-08 |
| STEP-SOC-07 | Fotos (álbum automático) — **concluído** (PR #92) | FR-SOC-013; BR-SOC-009 | SOC-04 | MOB | SOC-05, 06, 08 |
| STEP-SOC-08 | Visitantes recentes — **concluído** (PR #93) | FR-SOC-014, 017; BR-SOC-010 | SOC-01 | DADOS, MOB | SOC-02 a 07 (merges de regras em sequência) |
| STEP-SOC-09 | Denúncia — **concluído** (PR #95) | FR-SOC-015; BR-SOC-011 | SOC-02, 03, 04, 06; Q-SOC-1 (= C) e S-SOC-21 | DADOS, MOB | — |
| STEP-SOC-10 | Revisão visual final e README — **concluído** (PR #96, merge `b96ef3a`) | — | SOC-01 a 09 e SOC-11 | UI, MOB | — |

```
QLT-01 ─┐
QLT-02 ─┴─ SOC-00 ── SOC-01 ─┬─ SOC-02 ─┐
                             ├─ SOC-03 ─┤
                             ├─ SOC-08  │
                             └─ SOC-04 ─┼─ SOC-11 ───────────────┐
                                        ├─ SOC-05                │
                                        ├─ SOC-06 ─┴─ SOC-09 ────┴─ SOC-10
                                        └─ SOC-07
```

**Ordem sequencial recomendada** (um passo por vez): SOC-00 → 01 → 02 → 03 → 04 → 11 → 05 → 06 → 07 → 08 → 09 → 10. Motivo: primeiro o perfil (base de todas as seções), depois os conteúdos só de texto (recados e depoimentos, menor risco nas regras), depois as postagens com fotos e o feed (maior mudança de dados e cota), depois o que se apoia nelas; visitas e denúncia por último por serem as mais sensíveis. O SOC-11 vem logo depois do SOC-04 porque a tela inicial (Novidades) já existe e a área social ser o foco é a decisão de maior valor do usuário; ele não mexe em dados.

**Regressão em todo passo (RG):** a da §4.1 do índice, mais o que cada passo lista.

### STEP-SOC-00 — Modelo de dados e direção visual da fase 5
- **Escopo:** DADOS: DM-15 (caminhos, regras, escritas únicas, índices, contadores, estratégia das Novidades, W30 ampliado, estimativa de cota). UI: direção visual "inspirada no Orkut, diferente do Instagram" e telas de todos os passos SOC. **Revisão pedida em 2026-12-29 (FR-SOC-018, BR-SOC-013, FR-SOC-016):** (1) mapa de navegação com a aba Novidades como tela inicial e primeira aba; (2) barra de 4 abas Novidades, Contatos, Pedidos, Conta, sem Conversas (ícone, rótulo e badge de pendentes da aba Novidades); (3) ícone de conversas no canto superior direito do cabeçalho da aba Novidades, com número (0 sem número, "99+"), rótulo acessível "Conversas, N não lidas" e área de toque 48; (4) lista de conversas como tela empilhada com título "Conversas" e "Voltar", mantendo busca, Arquivadas, "Nova conversa" e novo grupo (dizer onde ficam as ações que hoje estão no cabeçalho da aba); (5) aviso "Confirme seu e-mail" (D18) na aba Novidades; (6) nome "Novidades" na aba e no título da tela; (7) posição da aba Novidades na barra entre o SOC-04 e o SOC-11 (5 abas); (8) entrada do item novo nas telas de Recados, Depoimentos e postagem aberta sem faixa (BR-SOC-013). Sem código no app.
- **O que deve continuar funcionando:** nada muda no app.
- **Como verificar:** documentos em `docs/data-model/` e `docs/design/` cobrem todos os FR/BR deste documento; perguntas do DADOS e do UI respondidas; a analista confere que não contradizem as regras.
- **Riscos e rollback:** só documentos.

### STEP-SOC-01 — Perfil rico e perfil social
- **Escopo:** campos do perfil rico em Conta → Perfil; o perfil do contato (FR-PRF-004) ganha o perfil rico e o espaço das seções; "Ver meu perfil" em Conta. Regras de leitura BR-SOC-001 (base para todos os passos). Exclusão e exportação do perfil rico.
- **O que deve continuar funcionando:** RG; editar nome e foto (PRF); perfil a partir de chat, contatos e pedido (FR-PRF-004), com pedido pendente vendo só nome e foto; remover, bloquear e conta excluída; Baixar meus dados e exclusão de conta.
- **Como verificar:** critérios da FR-SOC-001 e 002; testes de regras (contato lê; pedido pendente, bloqueado nos dois sentidos, não contato e marcado não leem; limites da BR-SOC-002); W30 apaga o perfil rico; arquivo exportado traz os campos; teste do dono.
- **Riscos e rollback:** erro nas regras de leitura pode expor ou esconder perfis; rollback padrão (campos novos são opcionais, versões antigas ignoram).

### STEP-SOC-02 — Recados
- **Escopo:** escrever, listar, paginar e apagar recados; nome copiado do autor; intervalo de 10 s; aviso no app; exclusão e exportação de recados.
- **O que deve continuar funcionando:** RG; STEP-SOC-01; avisos no app da PSH (mensagens e grupos); bloqueio e remoção.
- **Como verificar:** critérios das FR-SOC-003 e 004; testes de regras (só contato escreve; não no próprio perfil; intervalo; apagar por dono e autor e por mais ninguém; bloqueado não escreve nem lê); exclusão apaga recados recebidos e escritos; teste do dono com 3 contas.
- **Riscos e rollback:** abuso por volume (mitigado pelo intervalo); rollback padrão; recados já gravados ficam sem tela (escondidos) se o código voltar.

### STEP-SOC-03 — Depoimentos
- **Escopo:** escrever, editar (volta a pendente), aprovar, apagar; número de pendentes em "Ver meu perfil"; aviso no app; exclusão e exportação.
- **O que deve continuar funcionando:** RG; SOC-01 e SOC-02; aba Conta.
- **Como verificar:** critérios das FR-SOC-005 e 006 e do caso "editado enquanto o dono aprova" (§9); testes de regras (1 por autor; só o dono aprova; pendente legível só por dono e autor; edição zera a aprovação); teste do dono.
- **Riscos e rollback:** um erro pode publicar pendente; rollback padrão.

### STEP-SOC-04 — Postagens, Novidades e aba Novidades
- **Escopo:** nova postagem com texto e/ou 1 foto (compressão como no ATT + prévia), limite de 50 fotos, intervalo de 30 s, Novidades com paginação e aviso "Novas postagens", apagar postagem, aba Novidades com "Nova postagem", "Meu perfil" e o número de pendentes (passa de "Ver meu perfil" para a aba), seção Postagens no perfil; exclusão (postagens, fotos, contador, entradas das Novidades) e exportação.
- **O que deve continuar funcionando:** RG com a aba Novidades (as 4 abas atuais continuam iguais e Conversas continua a primeira até o SOC-11); envio de imagem no chat (ATT); SOC-01 a 03; badge da aba Conversas.
- **Como verificar:** critérios das FR-SOC-007, 008, 009 e 016; testes de regras (tamanho e formato das fotos; limite de 50 com contador; intervalo; entrada de Novidades só para contatos e só com a postagem; só o autor apaga); W30 com 50 postagens e 500 contatos dentro do limite; teste do dono em iOS e Android.
- **Riscos e rollback:** escrita grande por postagem e cota de download (o DADOS mede); rollback esconde a aba; dados ficam sem tela.

### STEP-SOC-05 — Curtidas
- **Escopo:** curtir e descurtir com contador conferido, lista de quem curtiu; exclusão (minhas curtidas em postagens de outros, contadores ajustados).
- **O que deve continuar funcionando:** RG; SOC-04 (publicar, apagar, Novidades).
- **Como verificar:** critérios da FR-SOC-010; testes de regras (+1/−1 junto com a curtida; sem curtida dupla; contador ≥ 0; bloqueado não curte); teste do dono com toques rápidos.
- **Riscos e rollback:** contador fora de sincronia; rollback padrão.

### STEP-SOC-06 — Comentários
- **Escopo:** comentar, paginar, apagar (autor e dono da postagem), contador, intervalo de 5 s, aviso ao dono; exclusão e exportação.
- **O que deve continuar funcionando:** RG; SOC-04 e 05.
- **Como verificar:** critérios das FR-SOC-011 e 012; testes de regras (quem pode comentar e apagar; contador; intervalo; postagem inexistente); teste do dono.
- **Riscos e rollback:** como no SOC-05.

### STEP-SOC-07 — Fotos (álbum automático)
- **Escopo:** seção Fotos no perfil, visualizador, atalho para a postagem. Sem dado novo.
- **O que deve continuar funcionando:** RG; SOC-04; visualizador de imagens do chat.
- **Como verificar:** critérios da FR-SOC-013; testes unitários; teste do dono.
- **Riscos e rollback:** baixo; rollback padrão.

### STEP-SOC-08 — Visitantes recentes
- **Escopo:** chave "Compartilhar minhas visitas" em Conta → Privacidade (desligada), registro recíproco a cada 1 h, lista com 20 dos últimos 30 dias, limpeza tardia, desligar apaga tudo; exclusão e exportação.
- **O que deve continuar funcionando:** RG; Privacidade (online e confirmação de leitura, PRS); abrir perfis (SOC-01).
- **Como verificar:** critérios da FR-SOC-014; testes de regras (gravação só com os dois ligados; leitura só pelo dono; 1 por hora; visitante só grava a própria visita); desligar apaga visitas feitas e recebidas; teste do dono com 2 contas.
- **Riscos e rollback:** privacidade; rollback esconde a chave e para de gravar; visitas gravadas expiram em 30 dias ou são apagadas no rollback pelo app.

### STEP-SOC-09 — Denúncia
- **Escopo:** "Denunciar" em recados, depoimentos, postagens e comentários de outros; motivos; operação única denúncia + bloqueio; leitura negada no app; na exclusão de conta, Q-SOC-1 = C (apaga a cópia, inclusive quem denunciou, na exclusão de qualquer uma das contas; S-SOC-21), com a sua parte do marcador da exclusão.
- **O que deve continuar funcionando:** RG; bloquear e desbloquear (CON) e Usuários bloqueados; SOC-02 a 06.
- **Como verificar:** critérios da FR-SOC-015; testes de regras (só grava quem pode ver o conteúdo; ninguém lê; 1 por conteúdo); teste do dono e conferência da denúncia no console.
- **Riscos e rollback:** uso como bloqueio rápido (aceitável); rollback esconde a opção.

### STEP-SOC-11 — Área social como tela inicial e conversas por ícone
- **Requisitos e regras:** FR-SOC-018; BR-SOC-017; S-SOC-15 a 18; contagem da BR-UNR-003.
- **Depende de:** STEP-SOC-04 (aba Novidades pronta) e da revisão do design do STEP-SOC-00 (itens 1 a 7). Não depende de dados novos.
- **Agentes:** UI (design revisto no SOC-00, sem trabalho novo neste passo além de conferir), MOB.
- **Escopo:** a aba Novidades passa a ser a primeira aba e a tela inicial (login, app aberto do zero, sair e entrar); a aba Conversas sai da barra (Novidades, Contatos, Pedidos, Conta); ícone de conversas no canto superior direito do cabeçalho da aba Novidades com o número de conversas com não lidas (só ali), rótulo acessível e área de toque 48; a lista de conversas vira tela empilhada, igual à de hoje, com "Voltar" (e voltar do Android) para a aba Novidades; chat aberto da lista volta à lista; faixas continuam abrindo o chat direto e voltam à tela de onde saí (S-SOC-16); voltar do Android na aba Novidades leva o app ao segundo plano (S-SOC-15); aviso D18 na aba Novidades e na Conta (S-SOC-17); ícone funciona com as Novidades em erro ou sem conexão (S-SOC-18). Nenhuma função de conversa muda e nenhum dado muda.
- **O que deve continuar funcionando:** RG; lista de conversas completa (busca, Arquivadas, "Nova conversa", novo grupo, estados carregando / vazio / erro / sem conexão); chat 1:1 e de grupo; não lidas e marca de lida (FR-UNR, número diminui em até 1 s); avisos no app (FR-PSH-001, 002; sem faixa no chat da própria conversa; BR-PSH-006 a 009); "Enviar mensagem" no perfil e conversa a partir de Contatos; abas Contatos, Pedidos (com o seu número) e Conta; aviso D18; SOC-01 a 04 (Novidades, "Meu perfil", número de depoimentos pendentes na aba).
- **Como verificar:** todos os critérios da FR-SOC-018; testes unitários da navegação (tela inicial, 4 abas, ícone e número 0 / 3 / "99+", "Voltar", voltar do Android, faixa → chat → volta) e do número contra a BR-UNR-003; teste do dono em iOS e Android: entrar, sair e entrar, abrir do zero, voltar do segundo plano, ler um chat e ver o número cair, faixa de mensagem e de pedido aceito, Novidades sem conexão.
- **Riscos e rollback:** costume do usuário (conversas a um toque a mais); caminhos até o chat quebrados ou número diferente do da lista. Rollback: publicar de novo a navegação anterior (aba Conversas primeira e tela inicial, aba Novidades mantida); nada a desfazer nos dados.

### STEP-SOC-10 — Revisão visual final e README
- **Escopo:** revisão do UI de todas as telas SOC contra o design; correções pequenas; README do projeto atualizado com a área social (em inglês, P-01).
- **O que deve continuar funcionando:** RG completa e todos os passos SOC.
- **Como verificar:** relatório do UI sem desvios abertos; teste do dono no aparelho.
- **Riscos e rollback:** baixo.
- **Situação (2026-12-30):** revisão do UI com 11 desvios (R-SOC-1 a 11), todos corrigidos (R-SOC-5 = A; escopo = A; resposta do usuário: "fazer o recomendado"); README atualizado; sem mudança de regras; teste do dono aprovado ("ja testei pode abrir o PR"); concluído com o PR #96 (merge `b96ef3a`, 2026-12-30).

## 14. Registro de decisões

| Data | Pergunta / tema | Decisão |
|---|---|---|
| 2026-12-28 | Pedido do usuário | "Quero também adicionar uma parte em que as pessoas possam fazer postagens, onde as pessoas possam comentar e curtir a foto, mas queria um design um pouco diferente do instagram, ... funcionalidades mais parecidas com o ORKUT." Análise com as funções do Orkut (recados, depoimentos, comunidades, avaliações, fã, visitantes, perfil rico, álbuns) e postagens. |
| 2026-12-28 | Perguntas 1–14 da análise | Resposta do usuário: "1A 2A 3A 4A 5B 6A 7A 8A 9B 10A 12A 13A 14A"; depois "6 limite por pessoa 50 fotos." e "11A". 1A só contatos · 2A perfil + Novidades cronológicas · 3A sem comunidades agora · 4A sem avaliações e sem fã · 5B visitantes opt-in e recíprocos · 6: 1 foto por postagem e 50 fotos por pessoa · 7A álbum automático · 8A não contato com nome e iniciais · 9B denúncia esconde, bloqueia e grava para o console · 10A exclusão apaga todo o conteúdo social · 11A 1 depoimento por autor, edição pede nova aprovação · 12A curtidas só em postagens (P-04 decidida à parte) · 13A P-01 e P-02 antes da fase 5 · 14A aba nova "Comunidade/Novidades", layout do UI. |
| 2026-12-28 | Documento criado | FR-SOC-001 a 017, BR-SOC-001 a 016, STEP-SOC-00 a 10. Suposições S-SOC-1 a 14 a confirmar (Q-SOC-2); Q-SOC-1 aberta. |
| 2026-12-28 | Q-SOC-2 — confirmar as suposições S-SOC-1 a 14 | Resposta do usuário: "nesta primeira fase, não pode ser editado os comentarios, será preciso apagar e escrever novamente, postagens a mesma coisa." e "sim, as suposições são aceitas". Opção A: todas confirmadas como escritas. S-SOC-2 e S-SOC-3 valem nesta primeira fase (recados, comentários e postagens sem edição; apagar e escrever de novo); a edição pode voltar como proposta numa fase futura, sem requisito agora. S-SOC-4 continua dependendo do desenho do DADOS. Q-SOC-1 segue aberta. |
| 2026-12-28 | 2ª rodada: área social como foco | Decisão do usuário (resumo, sem a frase exata do usuário): a área social passa a ser o foco e a tela inicial do app, e as conversas passam a ser abertas por um ícone; todas as funções de conversa continuam. Gerou FR-SOC-018, BR-SOC-017, BR-SOC-018 (cache, BA-SOC-1), STEP-SOC-11 (a escrever) e as Q-SOC-3 a Q-SOC-8. |
| 2026-12-29 | Texto das Q-SOC-3 a Q-SOC-8 | As perguntas já citadas no documento (status, glossário, fluxos, FR-SOC-016, FR-SOC-018, BR-SOC-013, BR-SOC-017) foram escritas por completo na §15, com opções e recomendação. Nenhum requisito ou regra mudou. |
| 2026-12-29 | Lacunas apontadas pela analista (autorizado pelo usuário: "sim") | Escritas as S-SOC-15 a 19 (a confirmar pelo usuário) e citadas na FR-SOC-018; registrada a decisão da 2ª rodada; §11 atualizado com a estimativa do DADOS (BA-SOC-1); §8 atualizado (postagem sem authorName, curtida com authorName, depoimento com wasApproved; BA-SOC-2); cabeçalho da FR-SOC-018 cita a Q-SOC-7. STEP-SOC-11 fica para depois das Q-SOC-3 a 6. |
| 2026-12-29 | Q-SOC-1 e Q-SOC-3 a Q-SOC-9 | Resposta do usuário: "todas recomendadas". Q-SOC-1 = C (denúncias ficam; a exclusão apaga a cópia do conteúdo; ficam tipo, motivo e data; detalhe das referências técnicas em S-SOC-21, a confirmar) · Q-SOC-3 = A (tela inicial = Novidades) · Q-SOC-4 = A (ícone no cabeçalho da aba Novidades; "Voltar" para ela) · Q-SOC-5 = A (aba Conversas sai da barra) · Q-SOC-6 = A (número só no ícone) · Q-SOC-7 = A (sem faixa com a tela de destino aberta; essas telas passam a mostrar o item novo em até 5 s, sem recarregar) · Q-SOC-8 = A (aba "Novidades") · Q-SOC-9 = A (S-SOC-15 a 19 confirmadas). Atualizados: status, glossário, fluxos, FR-SOC-015, 016, 018, BR-SOC-011, 013, 017, §8, §9, §12 (S-SOC-20 e 21 novas, a confirmar), §13 (STEP-SOC-11 escrito; revisão do design no STEP-SOC-00; ordem SOC-04 → 11 → 05). |
| 2026-12-29 | Nova ordem (SOC-11 depois do SOC-04) e Q-SOC-10 | Resposta do usuário: "sim". Ordem SOC-04 → 11 → 05 aprovada; Q-SOC-10 = A (S-SOC-20 e 21 confirmadas). |
| 2026-12-29 | Ajustes vindos do DADOS e do UI (sem decisão nova do usuário) | DADOS (DM-15): denúncia em duas partes com a mesma chave (registro que fica; cópia apagada em qualquer exclusão), §8 e BR-SOC-011 atualizados; S-SOC-21 reescrita para o desenho final, que guarda menos (só tipo, motivo, data e a chave do autor); para apagar no console, o dono apaga as duas partes. UI: rótulos acessíveis do ícone de conversas na FR-SOC-018; Depoimentos do meu perfil no segmento Aprovados conta como tela visível (BR-SOC-013, FR-SOC-016). |
| 2026-12-29 | STEP-SOC-01: e-mail no perfil do contato e falha parcial ao salvar | Resposta do usuário: "1A 2A". 1A: o cabeçalho do perfil social do contato não mostra o e-mail (a tela de ex-contato continua mostrando). 2A: perfil rico falhando sozinho → "Não foi possível salvar. Tente de novo."; junto com falha do nome ou da foto → a mensagem deles seguida de "Não foi possível salvar Humor, Sobre mim e Interesses. Tente de novo.". FR-SOC-001 e 002 atualizados. |
| 2026-12-29 | STEP-SOC-02 (Recados): suposições do passo e Q-DM-19 | Resposta do usuário: "sim, todas as recomendadas, pode publicar o firebase real para que eu possa testar". (1) Recados sem acesso: "Vocês não são mais contatos." (remoção ou bloqueio) e "Esta conta foi excluída." (conta excluída), sem estado de bloqueado; (2) recado novo entra só com fade; (3) exportação inclui recados recebidos de autores que bloqueei. Q-DM-19 = A: bloqueio assimétrico em perfis de terceiros (quem foi bloqueado continua vendo o que quem o bloqueou escreveu ali). BR-SOC-012, FR-SOC-004 e BR-SOC-015 atualizados. |
| 2026-12-29 | STEP-SOC-03 (Depoimentos): suposições do passo | Resposta do usuário: "sim recomendadas, pode atualizar o firebase real". (1) Textos usam o nome da pessoa em vez de "dele(a)/ele(a)"; (2) ícone do cartão: balão de fala com reticências, sem aspas; (3) sem aviso "1 novo": o pendente que chega entra com fade e a marca "Novo", e "Pendentes (n)" é atualizado. Sem limite de edições de depoimento (cada edição avisa o dono), apontado pelo DADOS e aceito, porque nenhuma regra pede limite. FR-SOC-005 e 006 atualizados. |

| 2026-12-30 | STEP-SOC-09 (Denúncia): Q-SOC-11, conteúdo já denunciado com o autor desbloqueado depois | Resposta do usuário: "pode fazer o recomendado" (A). Denunciar de novo bloqueia o autor outra vez sem gravar nova denúncia (vale a primeira, com o motivo dela): "Você já denunciou este conteúdo. {nome} foi bloqueado."; com o autor ainda bloqueado, nada é gravado: "Você já denunciou este conteúdo.". FR-SOC-015 e BR-SOC-011 atualizados; o W48 (DADOS) precisa ser ajustado. |
| 2026-12-30 | STEP-SOC-09 concluído | PR #95 mergeado (merge `ffb5723`); regras publicadas em `teams-fc3ac` em 2026-12-30; teste do dono aprovado. Sem mudança de regra de negócio. |
| 2026-12-30 | STEP-SOC-10 implementado; área social e fase 5 concluídas | Revisão do UI: 11 desvios (R-SOC-1 a 11), todos corrigidos; R-SOC-5 = A e escopo = A (resposta do usuário: "fazer o recomendado"); README atualizado; sem mudança de regras; teste do dono aprovado ("ja testei pode abrir o PR"); PR em preparação. P-03 a P-10 continuam sem decisão. |
| 2026-12-30 | STEP-SOC-10 concluído | PR #96 mergeado (merge `b96ef3a`). Área social concluída. |

## 15. Perguntas em aberto

Nenhuma. Q-SOC-11 respondida em 2026-12-30 (A; §14).
