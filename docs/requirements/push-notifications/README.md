# Notificações dentro do app

> Proposta aprovada: **#6**, **reduzida** a avisos dentro do app (Q2 = B, Q3 = B). Prefixo de IDs: `PSH`. Fase: **3**.
> Status: **pronto para design e desenvolvimento**.

## 1. Visão geral

**Restrições:**
- Sem servidor (Q2 = B), nada pode disparar push com o app fechado.
- O push no iOS exige conta paga da Apple.
- O usuário escolheu manter o app no Expo Go, sem push (Q3 = B).

**Objetivo.** Com o app aberto, avisar sobre nova mensagem de outra conversa, novo pedido e pedido aceito, com uma faixa no topo da tela. Funciona no iOS e no Android, no Expo Go, sem custo.
**Sucesso.** O aviso aparece em até 2 s após o evento.

## 2. Glossário

| Termo | Significado |
|---|---|
| Aviso no app | Faixa temporária no topo da tela, exibida só com o app aberto e em primeiro plano. |

## 3. Usuários e permissões

Sem dados nem permissões novas. Os avisos usam as mesmas assinaturas em tempo real das listas (conversas e pedidos).

## 4. Escopo

**Inclui:** avisos no app de nova mensagem (de uma conversa diferente da que está aberta), novo pedido recebido e pedido aceito.
**Fora do escopo:** push com o app fechado ou em segundo plano (Android e iOS); número no ícone do app; preferências de notificação; som e vibração personalizados.

## 5. Fluxos

O usuário está na aba Contatos e B envia uma mensagem. A faixa "B: Oi, tudo bem?" aparece no topo por 4 s. Tocar nela abre o chat com B; deslizar para cima a dispensa.

## 6. Requisitos funcionais

**FR-PSH-001 — Aviso de nova mensagem** (BR-PSH-001, BR-PSH-002)
- Dado que estou com o app aberto fora do chat de B, quando B envia "Oi", então vejo a faixa "B: Oi" por 4 s.
- Dado que estou no chat de B, então não há faixa.
- Dado que toco na faixa, então o chat com B abre.
- Dado várias mensagens em menos de 4 s, então a faixa mostra a mais recente e reinicia os 4 s, sem empilhar.
- Dado uma mensagem de grupo, então a faixa mostra "{grupo} · {autor}: {texto}".
- Dado uma mensagem com imagem, então a faixa mostra "{autor}: Foto" ou a legenda.

**FR-PSH-002 — Aviso de pedidos**
- Dado um novo pedido recebido, então vejo "{nome} quer adicionar você." e o toque abre Pedidos → Recebidos.
- Dado que meu pedido foi aceito, então vejo "{nome} aceitou seu pedido." e o toque abre o chat.

**FR-PSH-003 — App em segundo plano**
- Dado que o app estava em segundo plano quando o evento ocorreu, quando volto ao app, então não vejo faixa. Os eventos aparecem nos badges e contadores ([`unread-and-timestamps`](../unread-and-timestamps/README.md)).

## 7. Regras de negócio

- **BR-PSH-001.** A prévia do texto tem no máximo 100 caracteres; acima disso, é cortada com "…". Exemplo: um texto de 150 caracteres mostra os 100 primeiros + "…".
- **BR-PSH-002.** Não há aviso de mensagens enviadas pelo próprio usuário (de outro aparelho), de usuários bloqueados nem de conversas arquivadas, até que a conversa seja desarquivada por uma nova mensagem (BR-MSG-004).
- **BR-PSH-003.** A faixa dura 4 s (S-PSH-2) e fica acima de qualquer tela, sem cobrir a barra de status ou o entalhe da tela.
- **BR-PSH-004.** Só eventos ocorridos depois que o app foi aberto geram aviso. Exemplo: ao abrir o app com 3 pedidos já existentes, nenhum aviso aparece.

## 8. Dados

Nenhuma mudança no banco.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Sem internet | Não há eventos novos e, portanto, nenhum aviso. |
| Teclado aberto no momento do aviso | A faixa aparece no topo, sem fechar o teclado. |

## 10. Integrações

Nenhuma (usa as assinaturas do Realtime Database que já existem).

## 11. Requisitos não funcionais

- A faixa é anunciada pelo leitor de tela (região dinâmica).
- Funciona no Expo Go, no iOS e no Android. Custo zero.

## 12. Suposições

- S-PSH-2 (confirmada): a faixa dura 4 s.
- S-PSH-1 foi retirada (referia-se ao push no Android, fora do escopo).

## 13. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #6 aprovada. |
| 2026-12-10 | Q2 = B (sem custo): sem servidor; o push no iOS saiu do escopo (conta Apple paga). |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q3 = B (só avisos dentro do app, no Expo Go). O push no Android saiu do escopo. Documento pronto. |

## 14. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
