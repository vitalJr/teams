# Online, visto por último, digitando e confirmação de leitura

> Proposta aprovada: **#13**. Prefixo de IDs: `PRS`. Fase: **3**.
> Status: **pronto para design e desenvolvimento**.

## 1. Visão geral

**Objetivo.** Mostrar se o contato está online, quando foi visto por último, se está digitando e se leu minhas mensagens, respeitando a privacidade de quem não quer compartilhar isso.
**Sucesso.**
- O estado "online" e "digitando" muda em até 2 s.
- O "lida" aparece em até 2 s depois que o outro abre a conversa.

## 2. Glossário

| Termo | Significado |
|---|---|
| Online | O app do contato está em primeiro plano e conectado. |
| Visto por último | O último momento em que o contato esteve online. |
| Digitando | O contato digitou no campo da conversa comigo nos últimos 5 s. |
| Lida (✓✓) | O outro abriu a conversa depois do horário da mensagem (o `lastReadAt` dele é maior ou igual ao `createdAt` da mensagem). |

## 3. Usuários e permissões

- Presença e "digitando" são visíveis apenas para os contatos.
- O `lastReadAt` do outro só é lido pelo outro participante da conversa.

## 4. Escopo

**Inclui:**
- "online" e "visto por último" no cabeçalho do chat;
- "digitando…" no cabeçalho do chat e na aba Conversas;
- ✓ enviada e ✓✓ lida nas minhas mensagens;
- configuração de privacidade.

**Fora do escopo:** o estado "entregue" (chegou ao aparelho, mas não foi aberta); presença para quem não é contato.

## 5. Fluxos

O usuário abre o chat com B. O cabeçalho mostra "online", ou "visto por último hoje às 14:05", ou "digitando…".

## 6. Requisitos funcionais

**FR-PRS-001 — Online e visto por último** (BR-PRS-001, BR-PRS-002)
- Dado que B está com o app aberto, então vejo "online".
- Dado que B fechou o app ou perdeu a conexão às 14:05 de hoje, então vejo "visto por último hoje às 14:05". Ontem: "ontem às 14:05". Mais antigo: "em 05/11 às 14:05".

**FR-PRS-002 — Digitando** (BR-PRS-003)
- Dado que B está digitando na nossa conversa, então vejo "digitando…" no cabeçalho do chat e no lugar da prévia em Conversas.
- Dado que B parou de digitar há mais de 5 s ou enviou a mensagem, então o indicador some.

**FR-PRS-003 — Confirmação de leitura** (BR-PRS-004)
- Dado uma mensagem minha enviada, então ela mostra ✓.
- Dado que B abriu a conversa depois da mensagem, então ela mostra ✓✓ na cor de destaque.

**FR-PRS-004 — Privacidade** (BR-PRS-005)
- Em Minha conta → Privacidade, posso desligar "Mostrar online e visto por último" e "Confirmações de leitura" (ambos ligados por padrão).
- Dado que desliguei uma opção, então também deixo de ver essa informação dos outros (regra recíproca).

## 7. Regras de negócio

- **BR-PRS-001.** O usuário fica online quando o app vai para o primeiro plano e está conectado. Fica offline ao ir para o segundo plano, ao fechar ou ao perder a conexão (detectado pelo servidor em até 60 s).
- **BR-PRS-002.** O "visto por último" usa o horário do servidor e os formatos da BR-UNR-004.
- **BR-PRS-003.** O sinal de "digitando" é enviado no máximo 1 vez a cada 3 s enquanto se digita e expira em 5 s sem atualização.
- **BR-PRS-004.** A confirmação de leitura usa o `lastReadAt` do destinatário (BR-UNR-005).
- **BR-PRS-006.** Em grupo, se algum membro desligou as confirmações de leitura, ninguém vê ✓✓ nas mensagens daquele grupo, porque não é possível saber se todos leram (S-PRS-2). Exemplo: grupo de 5, um desligou → as mensagens ficam sempre com ✓.
- **BR-PRS-005.** As preferências de privacidade são recíprocas. "Digitando" não pode ser desligado.

## 8. Dados

| Caminho | Campos |
|---|---|
| `presence/{uid}` (novo) | `isOnline`, `lastSeenAt`. Os contatos leem, se o dono permitir. |
| `typing/{chatId}/{uid}` (novo) | `updatedAt`. Só os membros do chat (`chatMembers`). |
| `privacySettings/{uid}` (novo) | `showPresence`, `showReadReceipts`. |
| `chatReads/{chatId}/{uid}` (definido em [`unread-and-timestamps`](../unread-and-timestamps/README.md)) | `lastReadAt`. Legível pelos participantes do chat. Respeita `showReadReceipts`. |

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| App com dois aparelhos abertos | Online enquanto ao menos um estiver em primeiro plano. |
| Contato removido ou bloqueado | Deixa de ver minha presença na hora. |
| Conta excluída | Sem presença. O cabeçalho mostra "Esta conta foi excluída." |
| Grupos | O "visto por último" não aparece em grupos. "Lida" em grupo = lida por todos os membros (S-PRS-2). |

## 10. Integrações

Realtime Database (detecção de desconexão pelo servidor).

## 11. Requisitos não funcionais

- O indicador "digitando" não deve gerar mais que 1 gravação a cada 3 s por usuário.
- Os ícones ✓ e ✓✓ têm rótulo acessível: "enviada" / "lida".

## 12. Suposições

- S-PRS-1 (confirmada): as preferências de privacidade são recíprocas e vêm ligadas por padrão.
- S-PRS-2 (confirmada): em grupo, ✓✓ só aparece quando todos os membros leram.

## 13. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #13 aprovada. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q11 = A e Q16 = A: S-PRS-1 e S-PRS-2 confirmadas. Documento pronto. |
| 2026-12-10 | Revisão do modelo de dados: BA-11 e BA-17 confirmados (BR-PRS-006). |

## 14. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
