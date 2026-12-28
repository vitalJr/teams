# Exclusão de conta

> Proposta aprovada: **#1**. Prefixo de IDs: `DEL`. Fase: **4** (rebaixada: o app é de portfólio e não vai para as lojas).
> Status: **todos os passos de DEL concluídos.** STEP-DEL-01 em 2026-12-27 (PR #75, merge f5f9154); STEP-DEL-02 e 03 em 2026-12-28 (PR #76, merge e42598e); regras no ar em `teams-fc3ac` iguais ao `master`. STEP-DSG-11 (revisão visual da fase 4) implementado em 2026-12-28, com os desvios corrigidos e o teste do dono aprovado; a fase 4 fica concluída com o merge do PR. Depois, STEP-DSG-12 (com o aval do usuário). Sem perguntas em aberto. Antes: Modelo de dados e design da fase 4 feitos; Q-DM-14, Q-DM-15 e P-DEL-D1 a D4 respondidas ("todas recomendadas"). Q8, Q12, Q13 e Q15 respondidas; Q14 encerrada (só exclusão imediata). Ordem de implementação na §13 (STEP-DEL-01 a 03). Q-DEL-1 a Q-DEL-7 respondidas e S-DEL-3 a S-DEL-11 confirmadas em 2026-12-27 ("seguir todas as recomendados"). Sem perguntas em aberto.
> **Restrição (Q2 = B):** sem Cloud Functions e sem Storage. Toda a limpeza é feita pelo próprio app, protegida pelas Security Rules.

## 1. Visão geral

**Problema.** Não existe exclusão de conta (lacuna G1). Como o app não será publicado nas lojas, a exigência deixa de ser obrigatória. Mesmo assim, a funcionalidade é boa prática (LGPD, art. 18, VI) e demonstra domínio de regras de segurança.
**Objetivo.** O usuário exclui a própria conta pelo app. Depois disso perde todo acesso, e as mensagens que enviou continuam no histórico de quem conversou com ele (decisão da Q8).
**Sucesso.**
- Exclusão concluída em até 10 segundos após a confirmação.
- Nenhum dado pessoal do usuário excluído fica legível para outros, exceto as mensagens enviadas e as referências da BR-DEL-007, que são limpas aos poucos.

## 2. Glossário

| Termo | Significado |
|---|---|
| Usuário excluído | Conta apagada. Não consegue mais entrar. |
| Participante | Pessoa que conversou com o usuário excluído. |
| Marcador de exclusão | Registro `deletedUsers/{uid}` sem dados pessoais. Indica às regras e aos outros apps que a conta foi excluída. |
| Limpeza tardia | O app de cada participante apaga, da própria lista, as referências a um usuário excluído quando as encontra. |
| Exportar dados | Gerar no aparelho um arquivo com os dados do usuário antes da exclusão (Q12 = A). |

## 3. Usuários e permissões

- Só o próprio usuário exclui a própria conta, sempre com a senha atual.
- Durante a exclusão, as regras permitem que ele apague **as entradas que se referem a ele** nas listas dos outros (contatos, pedidos, resumos de conversa), e nada além disso.

## 4. Escopo

**Inclui:**
- fluxo em Minha conta e reautenticação;
- exclusão em uma única operação;
- marcador de exclusão e limpeza tardia;
- efeitos para os participantes;
- exportar dados ("Baixar meus dados").

**Fora do escopo:** prazo para desistir (Q14 encerrada); link web de exclusão (não vai para as lojas); desativação temporária.

## 5. Fluxos

1. Minha conta → "Excluir conta".
2. Tela informativa:
   - o que é apagado: "seu perfil, contatos, pedidos, bloqueios, sua lista de conversas e sua participação nos grupos." (P-DEL-D3 = A, 2026-12-27);
   - o que permanece: "suas mensagens e imagens, para quem conversou com você" (S-DEL-10);
   - a ação não pode ser desfeita;
   - "Baixar meus dados".
3. O usuário toca em "Continuar", digita a senha atual e toca em "Excluir minha conta definitivamente".
4. O app:
   - a) reautentica;
   - b) grava, numa única operação, todas as remoções da BR-DEL-002 e o marcador de exclusão;
   - c) exclui o login.
5. O login aparece com "Sua conta foi excluída."

Alternativos:
- "Cancelar" em qualquer passo não muda nada.
- Falha no passo 4c: ver BR-DEL-005.
- Sem resposta do servidor no passo 4b: ver BR-DEL-013.
- Outro aparelho logado na mesma conta: ver BR-DEL-012.

## 6. Requisitos funcionais

**FR-DEL-001 — Excluir a própria conta** (BR-DEL-001 a BR-DEL-005, BR-DEL-012, BR-DEL-013)
- Dado a senha correta, quando confirmo, então a conta é excluída, saio do app e vejo "Sua conta foi excluída."
- Dado a senha errada, então vejo "Senha incorreta." e nada é excluído.
- Dado que estou sem internet, então vejo "Sem conexão com a internet." e nada é excluído.
- Dado que a operação de dados (passo 4b) falha, então nada é apagado (é uma única operação) e vejo "Não foi possível excluir sua conta. Tente novamente."
- Dado que os dados foram apagados, mas a exclusão do login (passo 4c) falhou, quando entro de novo, então o app reconhece o marcador e mostra "A exclusão da sua conta não foi concluída." com o único botão "Concluir exclusão" (BR-DEL-005).
- Dado que a conta foi excluída, quando tento entrar com o mesmo e-mail e senha, então vejo "E-mail ou senha incorretos."
- Dado que a senha foi aceita e a conexão cai antes da resposta do passo 4b, quando passam 10 s, então vejo "Não foi possível confirmar a exclusão da sua conta. Conecte-se à internet e abra o app de novo." e o app fica só nessa tela; quando a conexão volta ou abro o app de novo, ele confere: com o marcador e o login apagado → Login com "Sua conta foi excluída."; com o marcador e o login ainda ativo → "Concluir exclusão" (BR-DEL-005); sem o marcador → volta à tela de confirmação, com "Não foi possível excluir sua conta. Tente novamente." (BR-DEL-013).
- Dado que estou logado em outro aparelho, quando a conta é excluída, então esse aparelho, assim que tiver conexão, sai da conta em até 10 s e mostra o Login com "Sua conta foi excluída." (BR-DEL-012).
- Dado que errei a senha muitas vezes, então vejo "Muitas tentativas. Tente novamente em alguns minutos." e nada é excluído (S-DEL-8).
- Dado que havia texto devolvido de mensagens pendentes na memória do app (STEP-DLV-03), quando a conta é excluída, então ele é descartado e não volta (BR-DLV-005; adiado para cá em 2026-12-11).

**FR-DEL-002 — Efeitos para os participantes** (BR-DEL-002, BR-DEL-003, BR-DEL-007, BR-DEL-011, BR-GRP-007)
- Dado que conversei com o usuário excluído, quando abro a conversa, então vejo todo o histórico, com o aviso "Esta conta foi excluída." e sem campo de envio.
- Dado que ele era meu contato ou havia pedido pendente entre nós, então ele some das listas imediatamente.
- Dado que eu o tinha bloqueado, então, na próxima vez que abro "Usuários bloqueados", ele some da lista (limpeza tardia).
- Na aba Conversas e no cabeçalho do chat, o nome passa a ser "Usuário excluído", sem e-mail e com avatar genérico (Q13 = A).
- Dado um grupo de que ele era membro, então ele some da lista de membros de "Dados do grupo" e, nas mensagens antigas e nas de sistema, aparece como "Usuário excluído" (BR-GRP-007, Q-DEL-1 = A, S-DEL-4). Se ele era o único administrador, o membro ativo mais antigo vira administrador, sem mensagem de sistema (S-DEL-5).
- Dado que estou com o perfil dele aberto quando a conta é excluída, então a tela passa a mostrar "Usuário excluído" e "Esta conta foi excluída.", sem e-mail e sem ações (P-DEL-D1 = A).
- Dado que estou com o chat 1:1 aberto ou o abro depois, então o cabeçalho mostra só "Usuário excluído", sem subtítulo; "Esta conta foi excluída." aparece só no aviso no lugar do campo de envio (P-DEL-D2 = A).
- Dado que um pedido ou aceite dele chegou à minha lista durante a exclusão, então a entrada não aparece e é apagada pelo meu app (BR-DEL-007, Q-DM-14 = A).
- Dado que eu o tinha bloqueado ou removido, então o aviso é "Esta conta foi excluída.", sem "Desbloquear" nem "Enviar pedido" (S-DEL-3).

**FR-DEL-003 — Exportar meus dados** (BR-DEL-006, BR-DEL-014)
- Dado que estou na tela informativa da exclusão (o único lugar do botão, Q-DEL-7 = A), quando toco em "Baixar meus dados", então o app gera no aparelho um arquivo `.json` com o conteúdo da BR-DEL-014 e abre o menu de compartilhamento do sistema.
- Dado uma mensagem de imagem, então o arquivo traz a miniatura e a legenda, não a imagem completa (Q-DEL-5 = B).
- Dado que apaguei mensagens "para mim" ou usei "Apagar conversa", então essas mensagens não entram no arquivo; num grupo de que saí, entram só as últimas 100 até a saída (Q-DEL-6 = A).
- Dado que gerei o arquivo, quando gero outro, saio da conta ou excluo a conta, então o arquivo anterior é apagado do aparelho (BR-DEL-014, Q-DEL-8 = B).
- Dado que a geração falha (por exemplo, sem internet), então vejo "Não foi possível gerar o arquivo. Tente novamente."

**FR-DEL-004 — Novo cadastro com o mesmo e-mail** (BR-DEL-009)
- Dado o e-mail de uma conta excluída, quando alguém se cadastra com ele, então nasce uma conta nova (novo uid), sem contatos e sem acesso ao histórico antigo.

## 7. Regras de negócio

- **BR-DEL-001.** Excluir exige digitar a senha atual no momento (reautenticação).
- **BR-DEL-002.** Uma única operação atômica apaga:
  - o perfil, o perfil público (nome e foto), o índice de e-mail e as listas próprias (contatos, conversas, pedidos enviados e recebidos, bloqueios, recusas, presença e preferências);
  - nas listas dos outros, as entradas `contacts/{outro}/{eu}`, `contactRequests/{outro}/{eu}` e `sentRequests/{outro}/{eu}`;
  - a saída de todos os grupos.

  A mesma operação também:
  - grava `deletedUsers/{eu}`;
  - apaga `name` e `email` de `conversations/{outro}/{chatId}` (da conversa 1:1 com ele). O app exibe "Usuário excluído" sempre que existir `deletedUsers/{uid}` (Q13 = A).

  O app sabe quais são os "outros" pelas próprias listas, que espelham as dos outros.
- **BR-DEL-003.** Com o marcador gravado, as regras rejeitam qualquer pedido ou mensagem para o usuário excluído e qualquer gravação feita com o uid dele, exceto a conclusão da exclusão (BR-DEL-005).
- **BR-DEL-004.** As mensagens enviadas (`messages`) são mantidas e continuam legíveis só pelos participantes da conversa. Em 1:1, a leitura depende de ser um dos dois uids do `chatId`; em grupos, de `chatMembers`. A entrada do usuário excluído em `chatMembers` de cada grupo fica com `leftAt` preenchido, sem mensagem de sistema (BR-GRP-007).
- **BR-DEL-005.** Se o login não for excluído após a limpeza, o app só oferece "Concluir exclusão" (reautenticação + exclusão do login) para quem tem o marcador; não há uso normal da conta.
- **BR-DEL-006.** A exportação é gerada e guardada só no aparelho; nada é enviado a terceiros.
- **BR-DEL-007.** As referências que o usuário não consegue listar (quem o bloqueou: `blocks/{outro}/{eu}`) são apagadas pelo app do dono da lista quando ele encontra um uid com marcador de exclusão (limpeza tardia). Até lá, o nome e o e-mail do excluído continuam nessa lista privada, visível só para quem o bloqueou. A mesma limpeza vale para sobras em `contacts/{outro}/{excluído}`, `contactRequests/{outro}/{excluído}` e `sentRequests/{outro}/{excluído}` (pedido ou aceite que chegou durante a exclusão): o app do dono da lista as esconde e apaga quando encontra o marcador (Q-DM-14 = A, 2026-12-27). Exemplo: Bruno aceita o pedido de Ana no mesmo segundo em que ela exclui a conta → a entrada de Ana na lista de Bruno não aparece e é apagada pelo app dele.
- **BR-DEL-008.** A exclusão é sempre imediata.
- **BR-DEL-011.** O uid com marcador de exclusão não lê nada no banco, além do próprio marcador (Q-DEL-2 = A). Exemplo: o login de Ana ainda existe por falha do passo 4c → um app modificado com o login dela não lê nenhuma conversa.
- **BR-DEL-012.** Todo aparelho logado ouve o próprio marcador. Quando ele aparece, o app sai da conta em até 10 s com conexão, aplica a limpeza local (S-DEL-6) e mostra o Login com "Sua conta foi excluída." (Q-DEL-3 = A). Exemplo: Ana exclui a conta no celular; o tablet dela, aberto, volta ao Login.
- **BR-DEL-013.** Resultado incerto (Q-DEL-4 = A): se a senha foi aceita e não há resposta do servidor ao passo 4b em 10 s, o app mostra "Não foi possível confirmar a exclusão da sua conta. Conecte-se à internet e abra o app de novo." e só sai dessa tela depois de conferir o marcador (FR-DEL-001). Se a conferência falhar mesmo com conexão, o app continua na tela e confere de novo na próxima volta da conexão ou abertura do app, sem botão "Tentar de novo" (P-DEL-D4 = A, 2026-12-27). Sem internet antes ou durante a reautenticação continua "Sem conexão com a internet.".
- **BR-DEL-014.** Conteúdo do arquivo exportado: perfil (nome, e-mail, foto compacta), contatos, bloqueados, pedidos enviados e recebidos e, por conversa (1:1 e grupo), as mensagens que o usuário vê no app (Q-DEL-6 = A): sem as escondidas "para mim", sem as com `createdAt` ≤ `clearedAt`; em grupos, só dentro da janela de participação e, nos que saiu, as últimas 100 até a saída. Cada mensagem: autor (o nome como o app mostra: "Você", o nome atual ou "Usuário excluído"; sem uid e sem e-mail, Q-DM-15 = A), data e hora, texto ou legenda; imagem com a miniatura, não a completa (Q-DEL-5 = B); apagada para todos só como "Mensagem apagada"; mensagem de sistema sem autor, com os nomes já no texto (S-DEL-12). O arquivo fica só na área privada do app e é apagado na próxima exportação, ao sair da conta ou na exclusão da conta (Q-DEL-8 = B). Exemplo: 1.000 mensagens com 100 imagens → arquivo de ~0,5 MB.
- **BR-DEL-010.** Retenção: as mensagens e imagens mantidas (Q8), inclusive as de contas excluídas, ficam guardadas enquanto o projeto de portfólio existir e são apagadas junto com o banco quando o projeto for encerrado. Finalidade: preservar o histórico dos demais participantes da conversa.
- **BR-DEL-009.** O e-mail de uma conta excluída fica livre para um novo cadastro, que gera um novo uid sem relação com a conta antiga (Q15 = A). Nada do e-mail antigo é guardado. Bloqueios feitos contra a conta antiga não valem para a nova (confirmado em 2026-12-27). Exemplo: ana@x.com excluída em 01/03; novo cadastro com ana@x.com em 02/03 → conta nova, sem contatos nem conversas, e quem bloqueou a conta antiga pode receber pedido da nova.

## 8. Dados

| Caminho | Mudança |
|---|---|
| `deletedUsers/{uid}` (novo) | `deletedAt` (horário do servidor). Leitura para qualquer usuário logado. Gravado só pelo próprio uid, junto com a limpeza. |
| `contacts/{outro}/{eu}`, `contactRequests/{outro}/{eu}`, `sentRequests/{outro}/{eu}` | As regras passam a permitir que `{eu}` apague a própria entrada. |
| `conversations/{outro}/{chatId}` | `name` e `email` apagados pelo próprio usuário na operação de exclusão. "Usuário excluído" é texto do app, mostrado quando existe `deletedUsers/{uid}` (Q13 = A). |
| `messages/...` | Mantidas (Q8). |

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Participante com o chat aberto no momento da exclusão | O campo de envio some e aparece "Esta conta foi excluída." |
| Mensagem enviada no instante da exclusão | Rejeitada: "Não foi possível enviar. Esta conta foi excluída." |
| Logado em dois aparelhos | O outro aparelho, com conexão, sai da conta em até 10 s e mostra "Sua conta foi excluída." (BR-DEL-012). Sem conexão, ao voltar a ela. |
| Conexão cai depois de a senha ser aceita | "Não foi possível confirmar a exclusão da sua conta. Conecte-se à internet e abra o app de novo." até conferir (BR-DEL-013). |
| Último administrador de um grupo | O membro ativo mais antigo vira administrador, sem mensagem de sistema (S-DEL-5). |
| Muitos contatos (por exemplo, 500) | Continua sendo uma única operação; o limite de tamanho do Realtime Database não é atingido. |

## 10. Integrações

- Firebase Auth: reautenticação e exclusão.
- Realtime Database.
- Menu de compartilhamento do sistema, para a exportação (compatível com o Expo Go).

## 11. Requisitos não funcionais

- Testes de regras:
  - o usuário só apaga entradas que se referem a ele nas listas dos outros;
  - o usuário excluído não lê nem grava;
  - os participantes continuam lendo o histórico;
  - um terceiro não consegue gravar um marcador falso para outra pessoa.
- Custo zero: só Auth e Realtime Database (plano Spark).

## 12. Suposições

As antigas S-DEL-1 e S-DEL-2 foram retiradas porque o app não será publicado. Suposições novas do planejamento da fase 4, **confirmadas pelo usuário em 2026-12-27** ("seguir todas as recomendados"):

| ID | Suposição |
|---|---|
| S-DEL-3 | Ordem dos avisos no lugar do campo de envio de uma conversa 1:1: conta excluída vem antes de bloqueio e de contato removido. Exemplo: eu tinha bloqueado Ana e ela exclui a conta → vejo "Esta conta foi excluída.", sem "Desbloquear". |
| S-DEL-4 | Em toda tela, o marcador de exclusão vence qualquer outra fonte de nome: autor de mensagem, mensagens de sistema ("Usuário excluído saiu", "Ana adicionou Usuário excluído"), prévia da aba Conversas ("Usuário excluído: …" em grupo) e resultado da busca. A conversa não é encontrada pelo nome antigo. |
| S-DEL-5 | Se o último administrador de um grupo excluir a conta, o membro ativo mais antigo vira administrador, como na saída (BR-GRP-005), sem mensagem de sistema (BR-GRP-007). Grupo em que ele era o único membro ativo fica sem membros ativos; ninguém mais o vê. |
| S-DEL-6 | Na exclusão, o app apaga do aparelho tudo o que guardou do usuário: texto devolvido (BR-DLV-005), mensagens pendentes e com falha, índice da busca, imagens em cache e preferências locais. |
| S-DEL-7 | "Excluir conta" só existe em Minha conta (aba Conta). As telas de perfil incompleto ou com erro continuam só com "Sair". |
| S-DEL-8 | Excesso de tentativas de senha na confirmação mostra "Muitas tentativas. Tente novamente em alguns minutos." (texto que já existe, account-security §9), e nada é excluído. A exclusão não exige e-mail verificado. |
| S-DEL-9 | Tentativas dos outros de agir sobre a conta excluída com uma tela antiga (adicionar ao grupo, enviar pedido, bloquear) são recusadas pelas regras e mostram a mensagem de falha que a ação já tem (por exemplo, "Não foi possível adicionar os membros. Tente de novo."). |
| S-DEL-10 | O texto "Continua visível" da tela informativa passa a citar imagens: "suas mensagens e imagens, para quem conversou com você." (imagens são mantidas, BR-ATT-004). |
| S-DEL-11 | Entre a publicação do STEP-DEL-02 e a do STEP-DEL-03, a tela informativa não tem "Baixar meus dados". Aceitável porque o app não está nas lojas e só o dono usa contas de teste; recomendação: publicar os dois em sequência. Vale porque a Q-DEL-7 = A. |
| S-DEL-12 | No arquivo exportado, a mensagem de sistema não tem campo de autor: o texto já traz os nomes como o app mostra (por exemplo, "Ana adicionou Usuário excluído"). Complementa a BR-DEL-014 e a Q-DM-15. **Confirmada** em 2026-12-27 ("seguir as recomendações"). |
| S-DEL-13 | Como o DEL-02 e o DEL-03 são publicados juntos (decisão de 2026-12-27), a S-DEL-11 deixa de ter efeito: a tela informativa já nasce com "Baixar meus dados". |

## 13. Ordem de implementação

> Planejada em 2026-12-27 (pedido do usuário: "quero dar inicio a fase 4"). Agentes: **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`. **RG** = regressão do [índice §4.1](../README.md#41-ordem-de-implementação-da-fase-1). **DM-14** = passo 14 do [data-model §11](../../data-model/README.md) (`deletedUsers`, W30, limpeza tardia de `blocks`). Regras do banco e app do mesmo passo são publicados juntos. Rollback padrão: reverter o commit do passo e, se ele mudou `database.rules.json`, publicar a versão anterior das regras. Ordem entre funcionalidades: [índice §4.5](../README.md#45-ordem-de-implementação-da-fase-4).

### Revisão contra o que existe após as fases 1 a 3 (2026-12-27)

| Ponto | Situação |
|---|---|
| Listas próprias, entradas nos outros, grupos, `chatReads`, `hiddenMessages`, `presence`, `privacySettings` | Cobertos pelo W30 do DADOS ([write-sets](../../data-model/write-sets.md) "Exclusão de conta"). `typing/{chat}/{eu}` não está no W30: o DADOS decide (N-DEL-1; apagar no W30 ou depender do `onDisconnect`). |
| Mensagens e imagens em conversas dos outros | Mantidas (Q8, BR-DEL-004, BR-ATT-004, BR-DEL-010). Ninguém edita nem apaga para todos (BR-MSG-006). Os outros podem "Apagar para mim" e "Apagar conversa". |
| Confirmação de leitura | Conversa com conta excluída é somente leitura: só ✓ (BR-PRS-011). Em grupo, o excluído tem `leftAt` e deixa de contar (BR-PRS-008). Sem pergunta. |
| Presença e "digitando" | Nó `presence` apagado; o cabeçalho mostra "Esta conta foi excluída." (presence §9). |
| Grupos | Saída sem mensagem de sistema (BR-GRP-007), promoção automática (S-DEL-5). **Contradição:** BR-GRP-007 diz que ele aparece "na lista de membros" como "Usuário excluído", mas com `leftAt` ele deixa de ser membro ativo e a lista só mostra ativos (BR-GRP-011) → Q-DEL-1 = A: some da lista; BR-GRP-007 reescrita. |
| Leitura pelo próprio excluído | §11 exige "o usuário excluído não lê", mas as regras de hoje só bloqueiam gravações («ALIVE»); com o login ainda ativo (outro aparelho por até 1 h, ou falha do passo 4c, BR-DEL-005) ele ainda leria mensagens → Q-DEL-2 = A (BR-DEL-011). |
| Outro aparelho logado | §9 diz "na próxima ação ou em até 1 hora" → Q-DEL-3 = A (BR-DEL-012). |
| Queda de conexão durante a gravação | A operação única pode ficar na fila do Firebase e ser aplicada depois (como a L-MSG-1); a FR-DEL-001 não cobre esse resultado incerto → Q-DEL-4 = A (BR-DEL-013). |
| Exportação | Não define imagens, mensagens escondidas, conversas apagadas nem grupos de que saí → Q-DEL-5 = B e Q-DEL-6 = A (BR-DEL-014). Ponto de entrada → Q-DEL-7 = A. |
| Prazo para desistir | Encerrado (Q14, BR-DEL-008: sempre imediata). Não reaberto. |
| LGPD | Mensagens mantidas por decisão (Q8) com finalidade e retenção (BR-DEL-010); a tela informativa avisa antes (S-DEL-10). Exportação só no aparelho (BR-DEL-006). Cópias não alcançadas: `blocks` dos outros (BR-DEL-007). |

### Resumo

| Passo | Título | Requisitos e regras | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-DEL-01 | Conta excluída vista pelos outros | FR-DEL-002, BR-DEL-003, BR-DEL-004, BR-DEL-007, BR-GRP-007, BR-MSG-006, FR-CON-004 (conta excluída), presence §9, contact-requests §9 (exibição), BR-DEL-011, S-DEL-3, S-DEL-4, S-DEL-9; DM-14 (parte) | fase 3 | DADOS, UI, MOB | **Concluído** em 2026-12-27 (PR #75, merge f5f9154; regras publicadas) |
| STEP-DEL-02 | Excluir a própria conta | FR-DEL-001, FR-DEL-004, BR-DEL-001, 002, 003, 005, 008, 009, BR-DLV-005, BR-GRP-005, item "Excluir conta" (account-security §5), perfil público apagado (profile §9), BR-DEL-012, BR-DEL-013, S-DEL-5 a 8, S-DEL-10, S-DEL-11; DM-14 (W30) | STEP-DEL-01 | DADOS, UI, MOB | **Concluído** em 2026-12-28 (PR #76, merge e42598e; regras publicadas) |
| STEP-DEL-03 | Baixar meus dados | FR-DEL-003, BR-DEL-006, BR-DEL-014 | STEP-DEL-02 (o botão fica na tela informativa); o código pode ser feito em paralelo ao STEP-DEL-02 | DADOS (leituras), UI, MOB | **Concluído** em 2026-12-28 (PR #76, merge e42598e; regras publicadas) |
| STEP-DSG-11 | Partes visuais da fase 4 | ver [design-refresh §13](../design-refresh/README.md#step-dsg-11--partes-visuais-da-fase-4) | STEP-DEL-01 a 03 | UI, MOB | **Implementado** em 2026-12-28; concluído com o merge do PR |

```
fase 3 ── DEL-01 ── DEL-02 ── DEL-03 ── (DSG-11: revisão) ── DSG-12
                      └─ DEL-03 pode ser construído em paralelo; merge depois do DEL-02
```

### STEP-DEL-01 — Conta excluída vista pelos outros

- **Escopo:**
  - **Dados:** `deletedUsers/{uid}` legível por qualquer logado (hoje `.read: false`; nota técnica N-DEL-2 para o DADOS); gravação ainda fechada (só o STEP-DEL-02 a abre). Toda leitura negada ao uid com marcador (BR-DEL-011, Q-DEL-2 = A). Testes de regras: participante continua lendo o histórico; o marcado não grava (já existe «ALIVE») nem lê.
  - **App:** um ponto único que diz se um uid está excluído (lê o marcador, com cache na sessão). Com o marcador: conversa 1:1 com "Usuário excluído", avatar genérico (D22), sem e-mail e sem "…"; `ReadOnlyNotice` "Esta conta foi excluída." sem ação (S-DEL-3); cabeçalho sem presença, sem subtítulo e sem abrir perfil (P-DEL-D2 = A); perfil aberto passa a "Usuário excluído" sem ações (P-DEL-D1 = A); sobras em contatos e pedidos escondidas e apagadas pelo dono (BR-DEL-007, Q-DM-14 = A); só ✓ (BR-PRS-011); menu das mensagens dele sem editar e apagar para todos (BR-MSG-006); em grupo, autor e mensagens de sistema como "Usuário excluído" (S-DEL-4) e o excluído fora da lista de membros (BR-GRP-007, Q-DEL-1 = A); envio recusado com "Não foi possível enviar. Esta conta foi excluída." (§9); limpeza tardia da lista "Usuários bloqueados" ao abri-la (BR-DEL-007).
  - Sem o STEP-DEL-02, ninguém consegue gravar um marcador pelo app: o passo é testado com marcador gravado no emulador ou nos testes. Nada muda para os usuários atuais.
- **O que deve continuar funcionando:** RG; chat 1:1 e em grupo (texto, imagem, editar, apagar, lida, digitando, presença); contatos, remover e bloquear, Usuários bloqueados; pedidos; busca; avisos no app; conversa somente leitura por contato removido ou bloqueio (textos e ações atuais); lista de membros e "Dados do grupo".
- **Como verificar:** testes de regras (leitura do marcador por logado, não logado negado; gravação do marcador negada a todos neste passo; **todas** as leituras negadas ao marcado, caminho por caminho; participantes e membros continuam lendo); testes unitários do ponto único e de cada tela com e sem marcador; no emulador, com um marcador gravado para uma conta de teste, todos os critérios da FR-DEL-002 passam e as conversas com contas normais não mudam.
- **Riscos e rollback:** a condição da BR-DEL-011 entra em toda regra de leitura; um erro pode travar leituras de todos (testar todas as leituras antes de publicar); leitura extra de `deletedUsers` por conversa (cota de download, pequena). Rollback padrão.
- **Status:** **Concluído** em 2026-12-27: PR #75 mergeado (f5f9154); `database.rules.json` do passo (917fd52) publicado em `teams-fc3ac` a pedido do usuário. Testes: regras 621/621, unitários 1700/1700, tsc e lint limpos; revisão das regras pelo DADOS sem correções; teste manual do dono aprovado.
- **Notas de implementação (2026-12-27):** o perfil do contato aberto também ouve o marcador (P-DEL-D1); a lista de membros do grupo depende do `leftAt`, que só o STEP-DEL-02 grava; a limpeza das sobras (BR-DEL-007) roda ao abrir Contatos, Pedidos e Usuários bloqueados, e nas demais telas as sobras só ficam escondidas; um Alert de Bloquear/Remover já aberto não pode ser fechado pelo código (S-DEL-9: a ação é recusada com a mensagem de falha atual); o teste de regras de `bob2/contacts` fica com o STEP-DEL-02.

### STEP-DEL-02 — Excluir a própria conta

- **Escopo:**
  - **Dados:** W30 completo nas regras (o próprio grava o marcador só junto com a limpeza; apaga as próprias entradas nas listas dos outros; anonimiza `name`/`email` dos resumos 1:1 dos outros e `name` em `chatMembers`; `leftAt` nos grupos ativos; promoção do último administrador, S-DEL-5); um terceiro não grava marcador para outra pessoa; entradas de `typing` decididas pelo DADOS (nota técnica N-DEL-1). Leitura do próprio marcador pelo app logado, para a BR-DEL-012 e a BR-DEL-013 (N-DEL-2).
  - **App:** linha "Excluir conta" em Minha conta (grupo separado, destrutivo, screens.md §16); tela informativa com "Continua visível: suas mensagens e imagens, para quem conversou com você." (S-DEL-10), sem "Baixar meus dados" até o STEP-DEL-03 (S-DEL-11), e confirmação com senha; reautenticação (BR-DEL-001, S-DEL-8); presença desligada antes (W26b); operação única W30; exclusão do login; Login com "Sua conta foi excluída."; tela "A exclusão da sua conta não foi concluída." com "Concluir exclusão" (BR-DEL-005); resultado incerto, com nova conferência automática se falhar (BR-DEL-013, P-DEL-D4 = A); texto "Será apagado" com os grupos (P-DEL-D3 = A); outros aparelhos saem sozinhos (BR-DEL-012); limpeza local (S-DEL-6, BR-DLV-005).
- **O que deve continuar funcionando:** RG; tudo do STEP-DEL-01; sair da conta (BR-DLV-005 sem mudança para sair); trocar senha; cadastro e login; grupos (sair, remover, promoção automática na saída); para os outros participantes, todo o histórico continua legível.
- **Como verificar:** todos os critérios da FR-DEL-001 e da FR-DEL-004; testes de regras do W30 (cada caminho; terceiro não apaga nem marca; marcador só junto com a limpeza; com 500 contatos a operação passa); no emulador, com 3 contas de teste (1:1, grupo em que o excluído é o único administrador, pedido pendente, bloqueio nos dois sentidos): após a exclusão, a FR-DEL-002 vale para as outras duas, e novo cadastro com o mesmo e-mail nasce vazio; falha simulada do passo 4c leva à tela de conclusão; segundo aparelho logado vai para o Login em até 10 s com conexão; conexão cortada depois da senha mostra a mensagem da BR-DEL-013 e, ao voltar, o resultado certo.
- **Riscos e rollback:** perda de dados real e definitiva: testar só com contas de teste; a exclusão já feita não é desfeita pelo rollback (o rollback do código e das regras não recupera contas apagadas). Operação grande com muitos contatos e grupos (limite técnico conferido pelo DADOS).
- **Status:** **Concluído** em 2026-12-28: PR #76 mergeado (commit 4e25a39, merge e42598e), junto com o STEP-DEL-03; `database.rules.json` publicado em `teams-fc3ac` com a autorização do usuário (regras no ar iguais ao `master`). Antes: **Implementado** em 2026-12-28 (junto com o STEP-DEL-03); conclusão pendente do merge do PR e da publicação das regras do DEL-02 em `teams-fc3ac` (ainda não publicadas). Testes do conjunto DEL-02 + DEL-03: unitários 1839/1839 (102 suítes), regras 667/667 (emulador, JDK 21), tsc e lint limpos, `expo export` OK; revisão independente das regras do DEL-02 pelo DADOS: pode fechar (os 2 achados baixos foram corrigidos: teste de regras com o `buildAccountDeletionUpdate` real do app e caso "Concluir exclusão"; duas exclusões ao mesmo tempo em dois aparelhos vão para o Login ou "Exclusão incompleta", sem erro); expectativas Q1 e Q2 do texto da §11.2 dos testes corrigidas (o erro era do texto, não das regras). Teste manual do dono dos dois passos juntos aprovado em 2026-12-28 ("esta a funcionar, pode abrir o Pr com esta alteração. Se for necessario tambem pode publicar as alteração no firebase real").
- **Limitações aceitas (2026-12-28):** L-DEL-1: o outro aparelho pode mostrar por um instante uma tela de erro antes do Login (BR-DEL-012); L-DEL-2: um Alert já aberto não pode ser fechado pelo código (S-DEL-9); L-DEL-3: "Verificando…" pode aparecer por até 10 s ao reabrir o app sem conexão (BR-DEL-013); L-DEL-4: um app modificado poderia deixar o nome antigo nos resumos 1:1 dos outros (limitação do rules-design §27); a tela mostra "Usuário excluído" de qualquer forma (S-DEL-4).

### STEP-DEL-03 — Baixar meus dados

- **Escopo:** botão "Baixar meus dados" só na tela informativa da exclusão (Q-DEL-7 = A); geração do `.json` no aparelho conforme a BR-DEL-014 (perfil com foto compacta, contatos, bloqueados, pedidos e conversas 1:1 e de grupo com as mensagens que o usuário vê no app, data e hora, autor só pelo nome exibido (Q-DM-15 = A) e miniaturas das imagens); menu de compartilhamento do sistema (Expo Go); nada é enviado a terceiros (BR-DEL-006); erro "Não foi possível gerar o arquivo. Tente novamente.".
- **O que deve continuar funcionando:** RG; o fluxo de exclusão do STEP-DEL-02 (o botão não pode alterar os passos 1 a 3); histórico paginado dos chats.
- **Como verificar:** critérios da FR-DEL-003; teste unitário do formato do arquivo (campos, datas; sem as mensagens escondidas "para mim" nem as anteriores a "Apagar conversa"; grupos só dentro da janela de participação e, nos que saí, só as últimas 100; apagadas para todos sem conteúdo; imagem com miniatura e legenda); sem internet → mensagem de erro; conta com 1.000 mensagens gera o arquivo em até 30 s no aparelho de teste.
- **Riscos e rollback:** leitura de todo o histórico gasta a cota de download do Spark (10 GB/mês) e pode ser lenta; arquivo de ~4 MB a cada 1.000 imagens. Rollback: reverter o commit (sem mudança de regras, se o DADOS confirmar que as leituras atuais bastam).
- **Status:** **Concluído** em 2026-12-28: PR #76 mergeado (commit 4e25a39, merge e42598e), junto com o STEP-DEL-02; `database.rules.json` publicado em `teams-fc3ac` com a autorização do usuário (regras no ar iguais ao `master`). Antes: **Implementado** em 2026-12-28 (junto com o STEP-DEL-02); conclusão pendente do merge do PR e da publicação das regras do DEL-02 em `teams-fc3ac` (ainda não publicadas). Testes do conjunto DEL-02 + DEL-03: unitários 1839/1839 (102 suítes), regras 667/667 (emulador, JDK 21), tsc e lint limpos, `expo export` OK; revisão independente das regras do DEL-02 pelo DADOS: pode fechar (os 2 achados baixos foram corrigidos: teste de regras com o `buildAccountDeletionUpdate` real do app e caso "Concluir exclusão"; duas exclusões ao mesmo tempo em dois aparelhos vão para o Login ou "Exclusão incompleta", sem erro); expectativas Q1 e Q2 do texto da §11.2 dos testes corrigidas (o erro era do texto, não das regras). Teste manual do dono dos dois passos juntos aprovado em 2026-12-28 ("esta a funcionar, pode abrir o Pr com esta alteração. Se for necessario tambem pode publicar as alteração no firebase real").
- **Implementação (2026-12-28):** Q-DEL-8 = B feita (arquivo apagado na exclusão da conta e ao sair); nova dependência `expo-sharing`.
- **Conferência das suposições do desenvolvedor sobre o arquivo (2026-12-27):** formato livre, chaves em inglês, datas ISO 8601 em UTC e nome `prosa-meus-dados-AAAA-MM-DD.json` (detalhe técnico, coberto pela FR-DEL-003); mensagem com autor, `sentAt`, tipo, texto, miniatura e marca de editada opcionais (BR-DEL-014); mensagem de sistema sem campo de autor, com os nomes já no texto (S-DEL-12); contatos, bloqueados e pedidos com nome e e-mail (aprovado; Q-DM-15 vale só para autores de mensagens) e sem pessoas com marcador (BR-DEL-007); arquivadas incluídas com `archived: true` (são vistas no app); grupo sem a minha entrada em `chatMembers` fica de fora (sem janela de participação, BR-DEL-014); qualquer leitura com falha cancela o arquivo (FR-DEL-003); quando o arquivo é apagado do aparelho → Q-DEL-8 = B (próxima exportação, sair da conta ou exclusão).

**Notas técnicas para o `data-architect-nosql-senior`** (não são regras de negócio; o DADOS decide):
- **N-DEL-1:** o W30 do modelo de dados não apaga as entradas `typing/{chatId}/{eu}`; decidir se entram no W30 ou se basta o `onDisconnect`/a parada antes da exclusão.
- **N-DEL-2:** hoje `deletedUsers` tem `.read: false`; o STEP-DEL-01 precisa da leitura por qualquer logado (data-model §3.1) e o STEP-DEL-02 da leitura do próprio marcador.

## 14. Registro de decisões

| Data | Pergunta | Resposta |
|---|---|---|
| 2026-12-10 | Proposta #1 | Aprovada. |
| 2026-12-10 | Q8 — mensagens após a exclusão | "Após excluir uma conta as mensagens devem ser mantidas em histórico do firebase, mas o usuário não tem mais acesso, a não ser que tenha salvado backup." As mensagens ficam visíveis aos participantes; o usuário perde o acesso. O "backup" gerou a Q12. |
| 2026-12-10 | Q1 / Q2 | "O app é para portfólio. Não quero gastar dinheiro com a aplicação no momento, é apenas para estudos." O desenho passou a ser só app + regras. A funcionalidade foi rebaixada para a fase 4. A Q14 foi encerrada (só exclusão imediata). |
| 2026-12-10 | Respostas finais ("confirmo tudo") | Q12 = A (exportar dados), Q13 = A ("Usuário excluído"), Q15 = A (e-mail livre para conta nova). Documento pronto. |
| 2026-12-11 | Pendência vinda do status de envio (DLV) | Resposta do usuário: "2A". O descarte do texto devolvido na exclusão de conta (BR-DLV-005) será feito e testado com esta funcionalidade (critério novo no FR-DEL-001). |
| 2026-12-10 | Revisão do modelo de dados | BA-4 confirmado (nome e e-mail apagados; "Usuário excluído" vem do marcador); BA-8 = A (retenção enquanto o projeto existir, BR-DEL-010); BA-12 e BA-16 confirmados. |
| 2026-12-27 | **Planejamento da fase 4** (pedido do usuário: "quero dar inicio a fase 4") | Revisão contra as fases 1 a 3 (§13). Adicionada a §13 "Ordem de implementação" (STEP-DEL-01 a 03; STEP-DSG-11 em design-refresh §13); seções seguintes renumeradas (14 e 15). Novas suposições S-DEL-3 a S-DEL-11 (a confirmar). Abertas Q-DEL-1 a Q-DEL-7. Contradição encontrada na BR-GRP-007 (lista de membros) levada à Q-DEL-1, sem mudar a regra. Nenhuma regra de negócio alterada. |
| 2026-12-27 | **Respostas do planejamento da fase 4** | Resposta do usuário: "seguir todas as recomendados". Q-DEL-1 = A (excluído some da lista de membros; BR-GRP-007 reescrita em group-chats) · Q-DEL-2 = A (BR-DEL-011: o excluído não lê) · Q-DEL-3 = A (BR-DEL-012: outro aparelho sai sozinho) · Q-DEL-4 = A (BR-DEL-013: resultado incerto) · Q-DEL-5 = B (miniaturas no arquivo) · Q-DEL-6 = A (só o que o usuário vê) · Q-DEL-7 = A (botão só na tela informativa); BR-DEL-014 criada (conteúdo do arquivo). S-DEL-3 a S-DEL-11 confirmadas. FR-DEL-001 a 003, §5, §9 e STEP-DEL-01 a 03 atualizados. Notas técnicas N-DEL-1 e N-DEL-2 deixadas para o DADOS. Passos prontos para modelo de dados e design. |
| 2026-12-27 | **Perguntas do modelo de dados e do design da fase 4** | Resposta do usuário: "todas recomendadas". Q-DM-14 = A (BR-DEL-007 estendida: o dono também apaga sobras do excluído em `contacts`, `contactRequests` e `sentRequests`) · Q-DM-15 = A (BR-DEL-014: autor só pelo nome exibido, sem uid) · confirmado que bloqueios contra a conta antiga não valem para a nova com o mesmo e-mail (BR-DEL-009) · P-DEL-D1 = A (perfil aberto vira "Usuário excluído", sem ações) · P-DEL-D2 = A (cabeçalho sem subtítulo; presence §9 corrigida) · P-DEL-D3 = A (§5: "…e sua participação nos grupos.") · P-DEL-D4 = A (BR-DEL-013: nova conferência automática, sem botão). FR-DEL-002 e STEP-DEL-01 a 03 atualizados; os três passos prontos para desenvolvimento. |
| 2026-12-27 | **STEP-DEL-01 implementado** | Resposta do dono: "ja testei pode fazer o commit e abrir o PR". Regras 621/621, unitários 1700/1700 (eram 1654), tsc e lint limpos; revisão das regras pelo DADOS: pode fechar, sem correções. Regras ainda não publicadas em `teams-fc3ac`. Concluído só após o merge do PR e a publicação. Notas de implementação na §13. Próximo: STEP-DEL-02, que depende do aval do usuário. Nenhuma regra de negócio alterada. |
| 2026-12-27 | **STEP-DEL-01 concluído; DEL-02 e DEL-03 em paralelo** | PR #75 mergeado (f5f9154); regras 917fd52 publicadas em `teams-fc3ac` a pedido do usuário ("pode publicar as atualizações no firebase"). O usuário pediu DEL-02 e DEL-03 em paralelo, juntados para um só teste e um só PR com dois commits em ordem. Conferidas as 7 suposições do desenvolvedor sobre o arquivo exportado (§13, STEP-DEL-03): 6 cobertas; S-DEL-12 nova (sistema sem autor, a confirmar) e Q-DEL-8 aberta (quando o arquivo é apagado). S-DEL-13: S-DEL-11 sem efeito. Nenhuma regra alterada. |
| 2026-12-27 | **Q-DEL-8 = B e S-DEL-12 (STEP-DEL-03)** | Resposta do usuário: "seguir as recomendações". O arquivo exportado é apagado na próxima exportação, ao sair da conta ou na exclusão (BR-DEL-014, FR-DEL-003); mensagem de sistema no arquivo sem autor (S-DEL-12 confirmada). Sem perguntas em aberto. |
| 2026-12-28 | **STEP-DEL-02 e STEP-DEL-03 implementados** | Resposta do dono: "esta a funcionar, pode abrir o Pr com esta alteração. Se for necessario tambem pode publicar as alteração no firebase real". Unitários 1839/1839, regras 667/667, tsc e lint limpos, `expo export` OK; revisão das regras do DEL-02 pelo DADOS: pode fechar, 2 achados baixos corrigidos. Q-DEL-8 = B implementada; nova dependência `expo-sharing`. Limitações aceitas L-DEL-1 a L-DEL-4 (§13, STEP-DEL-02). Regras do DEL-02 ainda não publicadas; concluídos após merge e publicação. Próximo: STEP-DSG-11, depois STEP-DSG-12. Nenhuma regra de negócio alterada. |
| 2026-12-28 | **STEP-DEL-02 e 03 concluídos; início do STEP-DSG-11** | PR #76 mergeado (4e25a39, merge e42598e); regras publicadas em `teams-fc3ac` com a autorização do usuário, iguais ao `master`. Todos os passos de DEL concluídos. Revisão visual do STEP-DSG-11 iniciada com o aval do usuário ("sim"). Nenhuma regra alterada. |
| 2026-12-28 | **STEP-DSG-11 implementado** | Revisão visual da fase 4 com 3 desvios menores e 1 detalhe, corrigidos; teste do dono aprovado ("testei pode fazer o commit e abrir o pr"). A fase 4 fica concluída com o merge do PR. Nenhuma regra alterada. |

## 15. Perguntas em aberto

Nenhuma. **Respondida em 2026-12-27 ("seguir as recomendações"):**
- **Q-DEL-8 — Quando o arquivo exportado é apagado do aparelho.** O arquivo fica na área privada do app depois do compartilhamento. **A)** Fica até a próxima exportação ou a exclusão da conta (como o desenvolvedor fez). **B)** Como A, e também é apagado ao sair da conta ("Sair"). **C)** Apagado logo que o menu de compartilhamento fecha. **Recomendado: B** → **respondida: B**: cumpre a minimização (BR-DEL-006) se outra pessoa entrar com outra conta no mesmo aparelho, sem o risco de C (alguns apps do Android leem o arquivo depois que o menu fecha e falhariam). Impacto: B acrescenta uma linha à limpeza ao sair; C pode quebrar o compartilhamento.
- S-DEL-12 confirmada (§12).

Respondidas antes: Nenhuma. As Q-DEL-1 a Q-DEL-7, abertas e respondidas em 2026-12-27 (§14), foram:

**Grupos**
- **Q-DEL-1 — O excluído na lista de membros do grupo** (muda o texto aprovado da BR-GRP-007). **A)** Some da lista de membros, como quem saiu (só ativos aparecem, BR-GRP-011); "Usuário excluído" aparece só nas mensagens antigas e nas de sistema. **B)** Continua na lista como "Usuário excluído", separado dos ativos. **C)** Continua na lista, misturado aos ativos. **Recomendado: A** → **respondida: A**, porque com `leftAt` ele já não é membro, não conta em lida nem no limite de 20, e a lista fica igual para todos. Impacto: A reescreve a frase da BR-GRP-007; B e C pedem regra de leitura e tela novas.

**Segurança e acesso**
- **Q-DEL-2 — O excluído ainda consegue ler?** Hoje as regras só barram gravações. Com o login ainda ativo (outro aparelho por até 1 h, ou falha da exclusão do login, BR-DEL-005), um app modificado ainda leria as conversas. **A)** As regras também negam toda leitura ao uid com marcador (como já diz a §11). **B)** Aceitar como limitação documentada (só gravações barradas). **Recomendado: A** → **respondida: A**: cumpre a §11 e a LGPD (perda real de acesso). Impacto: a condição entra em todas as regras de leitura do STEP-DEL-01, com mais testes e risco de regressão.
- **Q-DEL-3 — Outro aparelho logado na mesma conta.** **A)** Assim que estiver com conexão, ele percebe o marcador, sai da conta e mostra o Login com "Sua conta foi excluída." **B)** Como está na §9: perde o acesso na próxima ação ou em até 1 hora, com os erros normais das telas. **Recomendado: A** → **respondida: A**: o usuário entende o que houve e nada fica na tela. Impacto: o app passa a ouvir o próprio marcador (leitura pequena).

**Falhas**
- **Q-DEL-4 — Conexão cai depois de confirmar a senha e antes da resposta do servidor.** A operação pode ficar na fila e ser aplicada quando a conexão voltar. **A)** Depois de 10 s sem resposta: "Não foi possível confirmar a exclusão da sua conta. Conecte-se à internet e abra o app de novo." e o app fica só nessa tela até conferir; ao conferir, segue para "Sua conta foi excluída." ou para "Concluir exclusão" (BR-DEL-005). **B)** Mostrar "Não foi possível excluir sua conta. Tente novamente." (pode ser falso, a exclusão pode acontecer depois). **C)** Bloquear "Excluir minha conta definitivamente" sem conexão e aceitar o caso raro sem tratamento. **Recomendado: A** → **respondida: A** (mesmo padrão da BR-ACS-008 e da L-MSG-1). Impacto: um estado e um texto novos no STEP-DEL-02.

**Baixar meus dados**
- **Q-DEL-5 — Imagens no arquivo.** **A)** Só texto: imagem vira "[imagem]" com a legenda. **B)** Miniatura (até 4 KB cada, já vem com a mensagem, sem download extra). **C)** Imagem completa (até 150 KB cada; 100 imagens ≈ 15 MB e mais cota de download). **Recomendado: B** → **respondida: B**: o usuário guarda algo das fotos sem custo extra de leitura. Impacto: tamanho do arquivo (1.000 imagens ≈ 4 MB em B).
- **Q-DEL-6 — Quais mensagens entram.** **A)** O que eu vejo hoje no app: sem as que apaguei "para mim", sem as anteriores a "Apagar conversa" e, em grupos de que saí, só as últimas 100 até a saída. **B)** Tudo o que as regras me deixam ler, inclusive as escondidas e as anteriores a "Apagar conversa". **Recomendado: A** → **respondida: A**: coincide com o que o usuário espera e com o que as regras já entregam nos grupos. Impacto: B pede leituras e marcações extras no arquivo.
- **Q-DEL-7 — Onde fica "Baixar meus dados".** **A)** Só na tela informativa da exclusão (como aprovado); entregue no STEP-DEL-03, depois do STEP-DEL-02 (S-DEL-11). **B)** Também como item próprio em Minha conta; o STEP-DEL-03 pode vir antes do STEP-DEL-02. **Recomendado: A** → **respondida: A**: mantém o escopo aprovado; o app não está nas lojas. Impacto: B muda a §4 (escopo) e a ordem.
