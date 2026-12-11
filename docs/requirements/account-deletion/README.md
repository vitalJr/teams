# Exclusão de conta

> Proposta aprovada: **#1**. Prefixo de IDs: `DEL`. Fase: **4** (rebaixada: o app é de portfólio e não vai para as lojas).
> Status: **pronto para design e desenvolvimento.** Q8, Q12, Q13 e Q15 respondidas; Q14 encerrada (só exclusão imediata).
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
   - o que é apagado;
   - o que permanece: "Suas mensagens continuarão visíveis para quem conversou com você";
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

## 6. Requisitos funcionais

**FR-DEL-001 — Excluir a própria conta** (BR-DEL-001 a BR-DEL-005)
- Dado a senha correta, quando confirmo, então a conta é excluída, saio do app e vejo "Sua conta foi excluída."
- Dado a senha errada, então vejo "Senha incorreta." e nada é excluído.
- Dado que estou sem internet, então vejo "Sem conexão com a internet." e nada é excluído.
- Dado que a operação de dados (passo 4b) falha, então nada é apagado (é uma única operação) e vejo "Não foi possível excluir sua conta. Tente novamente."
- Dado que os dados foram apagados, mas a exclusão do login (passo 4c) falhou, quando entro de novo, então o app reconhece o marcador e mostra "A exclusão da sua conta não foi concluída." com o único botão "Concluir exclusão" (BR-DEL-005).
- Dado que a conta foi excluída, quando tento entrar com o mesmo e-mail e senha, então vejo "E-mail ou senha incorretos."
- Dado que havia texto devolvido de mensagens pendentes na memória do app (STEP-DLV-03), quando a conta é excluída, então ele é descartado e não volta (BR-DLV-005; adiado para cá em 2026-12-11).

**FR-DEL-002 — Efeitos para os participantes** (BR-DEL-002, BR-DEL-003, BR-DEL-007)
- Dado que conversei com o usuário excluído, quando abro a conversa, então vejo todo o histórico, com o aviso "Esta conta foi excluída." e sem campo de envio.
- Dado que ele era meu contato ou havia pedido pendente entre nós, então ele some das listas imediatamente.
- Dado que eu o tinha bloqueado, então, na próxima vez que abro "Usuários bloqueados", ele some da lista (limpeza tardia).
- Na aba Conversas e no cabeçalho do chat, o nome passa a ser "Usuário excluído", sem e-mail e com avatar genérico (Q13 = A).

**FR-DEL-003 — Exportar meus dados** (BR-DEL-006)
- Dado que toco em "Baixar meus dados", então o app gera no aparelho um arquivo `.json` com perfil, contatos e conversas (mensagens enviadas e recebidas, com data e hora), e abre o menu de compartilhamento do sistema.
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
- **BR-DEL-007.** As referências que o usuário não consegue listar (quem o bloqueou: `blocks/{outro}/{eu}`) são apagadas pelo app do dono da lista quando ele encontra um uid com marcador de exclusão (limpeza tardia). Até lá, o nome e o e-mail do excluído continuam nessa lista privada, visível só para quem o bloqueou.
- **BR-DEL-008.** A exclusão é sempre imediata.
- **BR-DEL-010.** Retenção: as mensagens e imagens mantidas (Q8), inclusive as de contas excluídas, ficam guardadas enquanto o projeto de portfólio existir e são apagadas junto com o banco quando o projeto for encerrado. Finalidade: preservar o histórico dos demais participantes da conversa.
- **BR-DEL-009.** O e-mail de uma conta excluída fica livre para um novo cadastro, que gera um novo uid sem relação com a conta antiga (Q15 = A). Nada do e-mail antigo é guardado. Exemplo: ana@x.com excluída em 01/03; novo cadastro com ana@x.com em 02/03 → conta nova, sem contatos nem conversas.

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
| Logado em dois aparelhos | O outro aparelho perde o acesso na próxima ação ou em até 1 hora. |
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

Nenhuma (as antigas S-DEL-1 e S-DEL-2 foram retiradas porque o app não será publicado).

## 13. Registro de decisões

| Data | Pergunta | Resposta |
|---|---|---|
| 2026-12-10 | Proposta #1 | Aprovada. |
| 2026-12-10 | Q8 — mensagens após a exclusão | "Após excluir uma conta as mensagens devem ser mantidas em histórico do firebase, mas o usuário não tem mais acesso, a não ser que tenha salvado backup." As mensagens ficam visíveis aos participantes; o usuário perde o acesso. O "backup" gerou a Q12. |
| 2026-12-10 | Q1 / Q2 | "O app é para portfólio. Não quero gastar dinheiro com a aplicação no momento, é apenas para estudos." O desenho passou a ser só app + regras. A funcionalidade foi rebaixada para a fase 4. A Q14 foi encerrada (só exclusão imediata). |
| 2026-12-10 | Respostas finais ("confirmo tudo") | Q12 = A (exportar dados), Q13 = A ("Usuário excluído"), Q15 = A (e-mail livre para conta nova). Documento pronto. |
| 2026-12-11 | Pendência vinda do status de envio (DLV) | Resposta do usuário: "2A". O descarte do texto devolvido na exclusão de conta (BR-DLV-005) será feito e testado com esta funcionalidade (critério novo no FR-DEL-001). |
| 2026-12-10 | Revisão do modelo de dados | BA-4 confirmado (nome e e-mail apagados; "Usuário excluído" vem do marcador); BA-8 = A (retenção enquanto o projeto existir, BR-DEL-010); BA-12 e BA-16 confirmados. |

## 14. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
