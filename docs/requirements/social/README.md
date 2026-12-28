# Área social (inspirada no Orkut)

> Pedido do usuário em 2026-12-28. Prefixo de IDs: `SOC`. Fase: **5**.
> Status: **requisitos escritos; suposições S-SOC-1 a S-SOC-14 aguardando confirmação (Q-SOC-2) e Q-SOC-1 aberta (bloqueia só o STEP-SOC-09)**. Nenhum passo iniciado. A fase 5 começa só depois do STEP-QLT-01 e do STEP-QLT-02 ([portfolio-and-ci](../portfolio-and-ci/README.md), decisão 13A).
> **Restrição (Q2 = B):** plano Spark (Auth + Realtime Database), Expo Go, sem Cloud Functions e sem Storage. Toda regra é aplicada pelo app e garantida pelas Security Rules; contadores, entradas do feed e limpezas são gravados pelo app em operações únicas, validadas pelas regras.

## 1. Visão geral

**Problema.** O Teams só tem conversa. O usuário quer uma área social com as funções do antigo Orkut (perfil rico, recados, depoimentos, visitantes) e postagens com foto que podem ser curtidas e comentadas. O visual não deve lembrar o Instagram (a forma visual é do `ui-designer-senior`; este documento define comportamento).
**Objetivo.** Cada pessoa tem uma página de perfil social, vista só pelos seus contatos, e uma aba nova com as novidades dos contatos.
**Sucesso.**
- Um contato abre o meu perfil social e vê perfil rico, recados, depoimentos aprovados, postagens e fotos em até 3 s com conexão 4G.
- Ninguém que não seja meu contato consegue ler nenhum conteúdo social meu (testado nas regras, caminho por caminho).
- Ao excluir a conta, nenhum conteúdo social do usuário fica no banco (exceto o que a Q-SOC-1 decidir para denúncias).
- O armazenamento de fotos de postagens não passa de 50 fotos por pessoa.

## 2. Glossário

| Termo | Significado |
|---|---|
| Perfil social | Página de uma pessoa com perfil rico, recados, depoimentos, postagens e fotos. |
| Perfil rico | "Sobre mim", "Humor" e "Interesses", além do nome e da foto do [profile](../profile/README.md). |
| Recado | Mensagem pública que um contato escreve no meu perfil (o "scrap" do Orkut). |
| Depoimento | Texto que um contato escreve sobre mim; só aparece depois que eu aprovo. |
| Postagem | Publicação com texto e/ou 1 foto, no meu perfil e nas Novidades dos meus contatos. |
| Novidades | Lista cronológica das postagens dos meus contatos e minhas, na aba nova. |
| Curtida | Marca de "gostei" numa postagem; uma por pessoa. |
| Comentário | Texto curto numa postagem. |
| Fotos | Seção do perfil com as fotos das minhas postagens (álbum automático). |
| Visitante | Contato que abriu o meu perfil social, quando os dois compartilham visitas. |
| Denúncia | Aviso ao dono do projeto sobre um conteúdo; esconde o conteúdo e bloqueia o autor. |
| Contato | Contato mútuo, como em [contact-management](../contact-management/README.md). |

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

**Incluído:** perfil rico; recados; depoimentos com aprovação; postagens com texto e até 1 foto; Novidades; curtidas; comentários; álbum automático; visitantes (opcional e recíproco); denúncia; aba nova; avisos no app; exclusão e exportação de todo o conteúdo social.

**Fora do escopo (decisões de 2026-12-28):** comunidades e fóruns (3A, reavaliar depois); avaliações confiável/legal/sexy e "fã" (4A); conteúdo visível para quem não é contato (1A); reações com emojis (12A; P-04 segue só como proposta); respostas a comentários (P-03 não aprovada); mais de 1 foto por postagem (6); álbuns separados (7A); vídeo, GIF, figurinhas; menções; compartilhar ou repostar; tela de moderação no app; push com o app fechado (PSH).

## 5. Fluxos

**Ver um perfil social:** Contatos (ou chat 1:1, ou um nome numa postagem de contato) → perfil (FR-PRF-004) → seções: perfil rico, Recados, Depoimentos, Postagens, Fotos. Meu perfil: aba nova → "Meu perfil" (e, até o STEP-SOC-04, Conta → "Ver meu perfil").

**Recado:** perfil do contato → Recados → escrever → enviar → o recado aparece no topo; o dono recebe aviso no app.

**Depoimento:**
```
Autor escreve ─► pendente (só dono e autor veem) ─┬─ dono aprova ─► aprovado (contatos do dono veem)
                                                  └─ dono apaga ─► some
Autor edita aprovado ─► volta a pendente ─► ...
```

**Postagem:** aba nova → "Nova postagem" → texto e/ou foto (galeria ou câmera, como na BR-ATT) → publicar → aparece no meu perfil e nas Novidades dos meus contatos.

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
- Dado que alguém tem só um pedido pendente comigo, quando abre o meu perfil, então vê só nome e foto, sem perfil rico.

**FR-SOC-002 — Perfil social de um contato** (BR-SOC-001, BR-SOC-012) — *STEP-SOC-01, seções completadas nos passos seguintes.*
Como contato, quero abrir o perfil social de alguém, para ver o que ele compartilha.
- Dado que Ana é minha contato, quando abro o perfil dela, então vejo nome, foto, perfil rico e as seções já disponíveis.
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
- Dado que o autor de um recado é alguém que eu bloqueei ou que me bloqueou, então esse recado não aparece para mim.

**FR-SOC-005 — Escrever depoimento** (BR-SOC-004, BR-SOC-013) — *STEP-SOC-03.*
Como contato, quero escrever um depoimento sobre alguém, para registrar o que penso dele.
- Dado que nunca escrevi depoimento para Ana, quando escrevo e envio, então vejo "Depoimento enviado. Ele aparece depois que Ana aprovar." e Ana vê a faixa de aviso e o número de pendentes.
- Dado que já tenho um depoimento (pendente ou aprovado) para Ana, então não vejo "Escrever depoimento", e sim "Editar meu depoimento".
- Dado que edito meu depoimento aprovado e salvo, então ele volta a pendente, some da lista pública de Ana e Ana precisa aprovar de novo (11A).
- Dado que apago meu depoimento, então ele some para todos.
- Dado o meu próprio perfil, então não posso escrever depoimento para mim.

**FR-SOC-006 — Aprovar e remover depoimentos** (BR-SOC-004) — *STEP-SOC-03.*
Como dono do perfil, quero aprovar depoimentos, para decidir o que meus contatos leem sobre mim.
- Dado um depoimento pendente de Bruno, quando toco em "Aprovar", então ele aparece para meus contatos e o número de pendentes diminui 1.
- Dado um depoimento pendente ou aprovado, quando toco em "Apagar" e confirmo, então ele some e Bruno pode escrever outro.
- Dado que Bruno apaga o depoimento enquanto eu estou aprovando, então vejo "Este depoimento não existe mais." e nada é gravado.
- Dado que Bruno deixa de ser meu contato, então o depoimento dele continua no meu perfil até eu apagar (S-SOC-11), com nome e avatar de iniciais para quem não é contato dele.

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
- Dado que abro a aba nova, então vejo as 20 postagens mais recentes (minhas e dos contatos), da mais nova para a mais antiga, e ao rolar até o fim carregam as próximas 20.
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
- Dado que estou sem conexão, então vejo "Sem conexão com a internet." e nada é gravado.
- Dado qualquer usuário do app, então nenhuma tela mostra denúncias; só o dono do projeto as lê no console.

**FR-SOC-016 — Aba nova e avisos** (BR-SOC-013) — *STEP-SOC-04 (aba); avisos nos passos de cada conteúdo.*
- Dado que entro no app depois do STEP-SOC-04, então vejo a aba "Comunidade" (nome final do UI, 14A) com Novidades e "Meu perfil".
- Dado que tenho 2 depoimentos pendentes, então a aba mostra o número 2; ao aprovar ou apagar um, mostra 1; com 0, não mostra número.
- Dado que recebo um recado, um depoimento ou um comentário na minha postagem com o app aberto, então vejo a faixa de aviso no app (regras da PSH: 4 s, sem faixa nas condições da BR-PSH-006, 007 e 009), e o toque abre o lugar do conteúdo.
- Dado uma curtida, uma visita ou uma postagem nova de contato, então não há faixa.

**FR-SOC-017 — Exclusão de conta e exportação** (BR-SOC-014, BR-SOC-015) — *em cada passo SOC.*
- Dado que excluo a conta (FR-DEL), então somem: perfil rico, recados no meu perfil e os que escrevi, depoimentos recebidos e escritos, postagens com fotos, curtidas e comentários delas, minhas curtidas e comentários em postagens de outros (com os números ajustados), visitas feitas e recebidas e minha configuração de visitas (10A).
- Dado que um contato abre as Novidades depois disso, então as minhas postagens não aparecem (entradas apagadas na exclusão ou limpas quando ele as encontrar).
- Dado que uso "Baixar meus dados" (FR-DEL-003), então o arquivo traz, além do que já traz: perfil rico, minhas postagens (texto, data, número de curtidas e comentários), meus comentários e recados escritos, recados e depoimentos recebidos, depoimentos escritos, configuração e visitas que eu fiz.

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
- **BR-SOC-011 — Denúncia (9B).** Disponível em recado, depoimento, postagem e comentário de outra pessoa. Motivos: "Assédio ou ofensa", "Conteúdo impróprio", "Spam", "Outro". Efeito, numa operação: grava a denúncia (quem denunciou, autor, tipo e id do conteúdo, cópia do texto e, se houver, da prévia da foto, motivo, data do servidor) e bloqueia o autor (BR-CON de bloqueio, mesmas consequências). Nenhum usuário lê denúncias pelo app (regras negam leitura); o dono do projeto lê e apaga no console. Uma denúncia por pessoa por conteúdo. O que acontece com denúncias na exclusão de conta: Q-SOC-1.
- **BR-SOC-012 — Bloqueio, remoção de contato e conta excluída.** Bloqueio em qualquer sentido: cada um deixa de ver todo o conteúdo social do outro, em qualquer perfil, e as regras impedem novas gravações entre os dois (recado, depoimento, curtida e comentário na postagem do outro). Remover contato: o acesso ao perfil social acaba na hora, nos dois sentidos; recados, depoimentos e comentários já escritos continuam onde estão (S-SOC-11), e o dono pode apagá-los. Conta excluída: BR-SOC-014.
- **BR-SOC-013 — Avisos.** Faixa no app (FR-PSH, com BR-PSH-006, 007 e 009) para: recado novo no meu perfil, depoimento novo ou editado pendente, comentário novo numa postagem minha. Sem faixa para curtida, visita, postagem de contato ou conteúdo de bloqueado. Número na aba nova = depoimentos pendentes (até o STEP-SOC-04, no item "Ver meu perfil" da aba Conta) (S-SOC-9).
- **BR-SOC-014 — Exclusão de conta (10A).** A operação única da exclusão (W30, FR-DEL) passa a apagar todo o conteúdo social do usuário listado na FR-SOC-017, inclusive o que ele escreveu nos perfis e postagens dos outros, ajustando contadores. O que não couber na operação (por exemplo, entradas das Novidades dos contatos) é escondido pelas regras (BR-DEL-011 e postagem inexistente) e limpo aos poucos pelo app de cada um. Cada passo SOC inclui a sua parte desta regra.
- **BR-SOC-015 — Exportação.** "Baixar meus dados" (FR-DEL-003) inclui os itens da FR-SOC-017. Fotos: mesmo tratamento que o arquivo dá às imagens do chat. Conteúdo dos outros entra só quando é sobre mim (recados e depoimentos recebidos), com o autor pelo nome exibido (Q-DM-15 = A).
- **BR-SOC-016 — Textos.** Todos os textos do app em pt-BR (Q-PRF-1). Datas no formato da BR-UNR-004 / S-UNR-1.

## 8. Dados

Fonte técnica: `docs/data-model/` (DM-15, a fazer pelo `data-architect-nosql-senior`). Entidades de negócio:

| Entidade | Campos (obrigatório *) | Validações |
|---|---|---|
| Perfil rico | aboutMe, mood, interests, updatedAt* | BR-SOC-002 |
| Recado | id*, ownerUid*, authorUid*, authorName*, text*, createdAt* | BR-SOC-003 |
| Depoimento | ownerUid*, authorUid* (chave única do par), authorName*, text*, status* (`pendente`/`aprovado`), createdAt*, updatedAt*, approvedAt | BR-SOC-004 |
| Postagem | id*, authorUid*, authorName*, text, photo (completa), preview, createdAt*, likeCount*, commentCount* | BR-SOC-005 |
| Contador de fotos | uid*, count* (0–50) | BR-SOC-005 |
| Entrada de Novidades | uid do leitor*, postId*, authorUid*, createdAt* | BR-SOC-006 |
| Curtida | postId*, uid*, createdAt* | BR-SOC-007 |
| Comentário | id*, postId*, authorUid*, authorName*, text*, createdAt* | BR-SOC-008 |
| Configuração de visitas | uid*, shareVisits* (bool, padrão false) | BR-SOC-010 |
| Visita | ownerUid*, visitorUid*, visitedAt* | BR-SOC-010 |
| Denúncia | id*, reporterUid*, authorUid*, contentType*, contentId*, textCopy, previewCopy, reason*, createdAt* | BR-SOC-011 |
| Marcas de tempo de envio | uid*, último recado/postagem/comentário | BR-SOC-003, 005, 008 |
| Índices "o que eu escrevi" | recados, comentários, curtidas, visitas feitas | BR-SOC-010, 014, 015 |

Relações: perfil 1–N recados, 1–N depoimentos (1 por autor), 1–N postagens; postagem 1–N curtidas e comentários. Retenção: enquanto a conta existir (BA-8), exceto visitas (30 dias) e denúncias (Q-SOC-1).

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
| Lista vazia (recados, depoimentos, Novidades, Fotos, visitantes) | Estado vazio com texto e, quando couber, ação |

## 10. Integrações

Nenhuma nova. Usa Firebase Auth e Realtime Database (Spark), a câmera e a galeria pelo mesmo caminho do ATT (Expo Go) e os avisos no app da PSH. Denúncias: leitura manual no console do Firebase pelo dono do projeto.

## 11. Requisitos não funcionais

- **Desempenho:** perfil social e primeira página das Novidades em até 3 s em 4G; prévias, não as fotos completas, nas listas.
- **Cota (Spark):** 50 fotos × 190 KB (completa + prévia) ≈ 9,5 MB por pessoa; 50 pessoas no limite ≈ 475 MB, dividindo o 1 GB com as imagens do chat. O DADOS confirma a estimativa e o tamanho das escritas (Novidades com 500 contatos ≈ 500 caminhos por postagem; W30 ampliado).
- **Segurança:** toda regra de leitura e gravação do §7 garantida pelas Security Rules e coberta por testes de regras (positivos e negativos por caminho), inclusive BR-DEL-011.
- **Privacidade (LGPD):** visitas opt-in, recíprocas, apagáveis a qualquer momento e com 30 dias de retenção; conteúdo social apagado na exclusão; exportação completa; denúncias sem leitura no app.
- **Acessibilidade:** mesmos critérios do design-refresh (área de toque 48, leitores de tela, escala de fonte).
- **Plataformas:** iOS e Android no Expo Go, temas claro e escuro.

## 12. Suposições

Propostas pela analista em 2026-12-28; **a confirmar com a Q-SOC-2** (bloqueiam o início do STEP-SOC-01, não os passos QLT).

| ID | Suposição |
|---|---|
| S-SOC-1 | Não é possível escrever recado ou depoimento no próprio perfil. |
| S-SOC-2 | Recados e comentários não são editáveis (apagar e escrever de novo). |
| S-SOC-3 | Postagens não são editáveis (apagar e publicar de novo). |
| S-SOC-4 | Quem vira contato depois só vê nas Novidades as postagens publicadas a partir daí; as anteriores ficam no perfil (depende da forma escolhida pelo DADOS; se ele escolher ler sob demanda, a suposição cai). |
| S-SOC-5 | Prévia das fotos para listas: até 480 px e 40 KB. |
| S-SOC-6 | Limites de texto: Sobre mim 500, Humor 60, Interesses 200, recado 500, depoimento 1000, postagem 1000, comentário 500. |
| S-SOC-7 | Intervalos mínimos: recado 10 s, postagem 30 s, comentário 5 s. |
| S-SOC-8 | Curtidas e comentários de bloqueados entram nos números, mas não nas listas. |
| S-SOC-9 | O número na aba nova conta só depoimentos pendentes. |
| S-SOC-10 | Visitas: 1 por hora por visitante, lista com até 20 dos últimos 30 dias. |
| S-SOC-11 | Ao remover um contato, o que ele escreveu no meu perfil e nas minhas postagens continua até eu apagar. |
| S-SOC-12 | Páginas: recados 20, Novidades 20, comentários 30. |
| S-SOC-13 | Ações sociais exigem conexão no toque (como a S-MSG-3), sem fila. |
| S-SOC-14 | Não há aviso quando um depoimento é aprovado ou apagado pelo dono. |

## 13. Ordem de implementação

Pré-requisito: STEP-QLT-01 e STEP-QLT-02 concluídos (13A), Q-SOC-2 respondida, DM-15 do DADOS e direção visual do UI (STEP-SOC-00) prontos. Cada passo deixa o app funcionando e pode ser publicado sozinho; regras e app do mesmo passo são publicados juntos. **Cada passo inclui a sua parte da exclusão de conta (BR-SOC-014) e da exportação (BR-SOC-015)**: nenhum passo cria dado que a exclusão não apague.

| Passo | Título | FR / BR | Depende de | Agentes | Paralelo com |
|---|---|---|---|---|---|
| STEP-SOC-00 | Modelo de dados e direção visual da fase 5 | todos (desenho) | QLT-01, QLT-02, Q-SOC-2 | DADOS, UI | — |
| STEP-SOC-01 | Perfil rico e perfil social | FR-SOC-001, 002, 017; BR-SOC-001, 002, 012, 014, 015 | SOC-00 | DADOS, MOB | — |
| STEP-SOC-02 | Recados | FR-SOC-003, 004, 017; BR-SOC-003, 012, 013 | SOC-01 | DADOS, MOB | SOC-03 (merges em sequência) |
| STEP-SOC-03 | Depoimentos | FR-SOC-005, 006, 017; BR-SOC-004, 013 | SOC-01 | DADOS, MOB | SOC-02 |
| STEP-SOC-04 | Postagens, Novidades e aba nova | FR-SOC-007, 008, 009, 016, 017; BR-SOC-005, 006, 013 | SOC-01 | DADOS, MOB | — |
| STEP-SOC-05 | Curtidas | FR-SOC-010, 017; BR-SOC-007 | SOC-04 | DADOS, MOB | SOC-07, SOC-08 |
| STEP-SOC-06 | Comentários | FR-SOC-011, 012, 017; BR-SOC-008, 013 | SOC-04 | DADOS, MOB | SOC-07, SOC-08 |
| STEP-SOC-07 | Fotos (álbum automático) | FR-SOC-013; BR-SOC-009 | SOC-04 | MOB | SOC-05, 06, 08 |
| STEP-SOC-08 | Visitantes recentes | FR-SOC-014, 017; BR-SOC-010 | SOC-01 | DADOS, MOB | SOC-02 a 07 (merges de regras em sequência) |
| STEP-SOC-09 | Denúncia | FR-SOC-015; BR-SOC-011 | SOC-02, 03, 04, 06; Q-SOC-1 | DADOS, MOB | — |
| STEP-SOC-10 | Revisão visual final e README | — | SOC-01 a 09 | UI, MOB | — |

```
QLT-01 ─┐
QLT-02 ─┴─ SOC-00 ── SOC-01 ─┬─ SOC-02 ─┐
                             ├─ SOC-03 ─┤
                             ├─ SOC-08  │
                             └─ SOC-04 ─┼─ SOC-05
                                        ├─ SOC-06 ─┴─ SOC-09 ── SOC-10
                                        └─ SOC-07
```

**Ordem sequencial recomendada** (um passo por vez): SOC-00 → 01 → 02 → 03 → 04 → 05 → 06 → 07 → 08 → 09 → 10. Motivo: primeiro o perfil (base de todas as seções), depois os conteúdos só de texto (recados e depoimentos, menor risco nas regras), depois as postagens com fotos e o feed (maior mudança de dados e cota), depois o que se apoia nelas; visitas e denúncia por último por serem as mais sensíveis.

**Regressão em todo passo (RG):** a da §4.1 do índice, mais o que cada passo lista.

### STEP-SOC-00 — Modelo de dados e direção visual da fase 5
- **Escopo:** DADOS: DM-15 (caminhos, regras, escritas únicas, índices, contadores, estratégia das Novidades, W30 ampliado, estimativa de cota). UI: direção visual "inspirada no Orkut, diferente do Instagram" e telas de todos os passos SOC. Sem código no app.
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

### STEP-SOC-04 — Postagens, Novidades e aba nova
- **Escopo:** nova postagem com texto e/ou 1 foto (compressão como no ATT + prévia), limite de 50 fotos, intervalo de 30 s, Novidades com paginação e aviso "Novas postagens", apagar postagem, aba nova com "Meu perfil" e o número de pendentes (passa de "Ver meu perfil" para a aba), seção Postagens no perfil; exclusão (postagens, fotos, contador, entradas das Novidades) e exportação.
- **O que deve continuar funcionando:** RG com a aba nova (as 4 abas atuais continuam iguais); envio de imagem no chat (ATT); SOC-01 a 03; badge da aba Conversas.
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
- **Escopo:** "Denunciar" em recados, depoimentos, postagens e comentários de outros; motivos; operação única denúncia + bloqueio; leitura negada no app; tratamento conforme Q-SOC-1.
- **O que deve continuar funcionando:** RG; bloquear e desbloquear (CON) e Usuários bloqueados; SOC-02 a 06.
- **Como verificar:** critérios da FR-SOC-015; testes de regras (só grava quem pode ver o conteúdo; ninguém lê; 1 por conteúdo); teste do dono e conferência da denúncia no console.
- **Riscos e rollback:** uso como bloqueio rápido (aceitável); rollback esconde a opção.

### STEP-SOC-10 — Revisão visual final e README
- **Escopo:** revisão do UI de todas as telas SOC contra o design; correções pequenas; README do projeto atualizado com a área social (em inglês, P-01).
- **O que deve continuar funcionando:** RG completa e todos os passos SOC.
- **Como verificar:** relatório do UI sem desvios abertos; teste do dono no aparelho.
- **Riscos e rollback:** baixo.

## 14. Registro de decisões

| Data | Pergunta / tema | Decisão |
|---|---|---|
| 2026-12-28 | Pedido do usuário | "Quero também adicionar uma parte em que as pessoas possam fazer postagens, onde as pessoas possam comentar e curtir a foto, mas queria um design um pouco diferente do instagram, ... funcionalidades mais parecidas com o ORKUT." Análise com as funções do Orkut (recados, depoimentos, comunidades, avaliações, fã, visitantes, perfil rico, álbuns) e postagens. |
| 2026-12-28 | Perguntas 1–14 da análise | Resposta do usuário: "1A 2A 3A 4A 5B 6A 7A 8A 9B 10A 12A 13A 14A"; depois "6 limite por pessoa 50 fotos." e "11A". 1A só contatos · 2A perfil + Novidades cronológicas · 3A sem comunidades agora · 4A sem avaliações e sem fã · 5B visitantes opt-in e recíprocos · 6: 1 foto por postagem e 50 fotos por pessoa · 7A álbum automático · 8A não contato com nome e iniciais · 9B denúncia esconde, bloqueia e grava para o console · 10A exclusão apaga todo o conteúdo social · 11A 1 depoimento por autor, edição pede nova aprovação · 12A curtidas só em postagens (P-04 decidida à parte) · 13A P-01 e P-02 antes da fase 5 · 14A aba nova "Comunidade/Novidades", layout do UI. |
| 2026-12-28 | Documento criado | FR-SOC-001 a 017, BR-SOC-001 a 016, STEP-SOC-00 a 10. Suposições S-SOC-1 a 14 a confirmar (Q-SOC-2); Q-SOC-1 aberta. |

## 15. Perguntas em aberto

- **Q-SOC-1 — Denúncias na exclusão de conta** (bloqueia só o STEP-SOC-09). A regra 10A apaga todo o conteúdo social; a denúncia guarda uma cópia do conteúdo denunciado e os ids de quem denunciou e de quem foi denunciado. A) as denúncias ficam até o dono do projeto apagá-las no console, mesmo que uma das contas seja excluída (interesse legítimo de segurança); B) a exclusão de qualquer uma das duas contas apaga as denúncias ligadas a ela; C) ficam, mas a exclusão apaga a cópia do conteúdo e mantém só tipo, motivo e data. **Recomendada: C** (preserva o registro do abuso sem manter conteúdo pessoal, coerente com a 10A).
- **Q-SOC-2 — Confirmar as suposições S-SOC-1 a S-SOC-14 (§12)** (bloqueia o STEP-SOC-01). A) confirmar todas; B) confirmar com mudanças (indicar quais). **Recomendada: A.**
