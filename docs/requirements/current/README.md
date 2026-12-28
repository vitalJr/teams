# Teams — requisitos atuais (as-is)

> **Status:** as-is (retrato de 2026-12-28 (commit `37739fa`), `master` depois do PR #79: fases 1 a 4 e STEP-DSG-01 a 12 concluídos).
> Serve de linha de base para as melhorias. Não descreve o comportamento desejado, nem cria ou muda regras (BR-QLT-002): as regras valem como estão nos documentos de cada funcionalidade, citados abaixo.
> Prefixo de IDs: `CUR`. Retrato anterior: 2026-12-10, commit `0cf8b66` (só chat 1:1 por texto); o que mudou desde então está no [índice](../README.md#4-plano-de-fases-e-status).

## 1. Visão geral

Chat em tempo real, 1:1 e em grupo, no estilo Teams. O usuário se cadastra, envia um pedido de contato pelo e-mail de outra pessoa e, quando o pedido é aceito, os dois conversam por texto e imagens; contatos podem formar grupos.
Plataformas: Android e iOS no Expo Go, só em orientação retrato, sem tablet, tema claro e escuro conforme o aparelho (S-DSG-1). Interface em pt-BR. Projeto de portfólio, custo zero: Firebase Spark (Auth + Realtime Database), sem Cloud Functions e sem Storage ([índice §1](../README.md#1-contexto-e-restrições)).

## 2. Glossário

Os termos de cada área estão no §2 do documento da funcionalidade. Termos gerais:

| Termo | Significado |
|---|---|
| Usuário | Pessoa com conta (e-mail + senha) e perfil. |
| Contato | Relação aceita entre duas pessoas, gravada nos dois lados. |
| Conversa | Chat 1:1 ou em grupo, com resumo na aba Conversas. |
| Conversa somente leitura | Chat com quem deixou de ser contato, foi bloqueado ou excluiu a conta: histórico visível, sem envio. |
| Usuário excluído | Conta apagada, mostrada aos outros como "Usuário excluído". |

## 3. Usuários e permissões

Um único papel: **usuário autenticado**; em grupos, há também **administrador do grupo**. Não existe administrador do app. Toda permissão é garantida pelas Security Rules (detalhes em [`docs/data-model/`](../../data-model/README.md)). Resumo:
- Perfil: o dono edita; contatos e quem tem pedido pendente leem nome e foto ([profile](../profile/README.md), BR-PRF-005).
- Conversas e mensagens: só participantes (1:1) ou membros ativos (grupo) ([group-chats](../group-chats/README.md), [security-hardening](../security-hardening/README.md)).
- Conta marcada como excluída não lê nada (BR-DEL-011, [account-deletion](../account-deletion/README.md)).

## 4. Funcionalidades atuais

| ID | Funcionalidade | O que existe hoje (resumo) | Regras em |
|---|---|---|---|
| CUR-01 | Cadastro, login, esqueci a senha | Senha mínima de 8 caracteres; mensagens neutras no login e no "Esqueci minha senha". | [account-security](../account-security/README.md) |
| CUR-02 | Minha conta (aba Conta) | Verificação de e-mail como aviso, troca de senha, sair com confirmação, privacidade, usuários bloqueados, excluir conta. | [account-security](../account-security/README.md) |
| CUR-03 | Perfil | Nome e foto compacta (128 px / 15 KB); perfil do contato aberto pelo chat, contatos ou pedido. | [profile](../profile/README.md) |
| CUR-04 | Pedidos de contato | Enviados e Recebidos, cancelar, aceitar, recusar (apaga dos dois lados); sem expiração (STEP-REQ-02 cancelado). | [contact-requests](../contact-requests/README.md) |
| CUR-05 | Contatos | Lista, remover e bloquear/desbloquear; conversa somente leitura com atalho "Enviar pedido". | [contact-management](../contact-management/README.md) |
| CUR-06 | Conversas | Lista com horário, não lidas e badges; arquivar e apagar conversa; "Arquivadas". | [unread-and-timestamps](../unread-and-timestamps/README.md), [message-and-conversation-management](../message-and-conversation-management/README.md) |
| CUR-07 | Chat | Texto até 1000 caracteres, status de envio e fila sem conexão, histórico completo em páginas de 50. | [message-delivery-status](../message-delivery-status/README.md), [message-history](../message-history/README.md) |
| CUR-08 | Imagens | Uma imagem por mensagem (1024 px / 150 KB), miniatura, legenda, visualizador. | [attachments](../attachments/README.md) |
| CUR-09 | Gerenciar mensagens | Copiar, editar (15 min), apagar para mim, apagar para todos (60 min). | [message-and-conversation-management](../message-and-conversation-management/README.md) |
| CUR-10 | Grupos | 3–20 membros, criar, sair, renomear, adicionar, remover, promover administrador. | [group-chats](../group-chats/README.md) |
| CUR-11 | Presença e leitura | Online e visto por último, digitando, ✓/✓✓, com privacidade recíproca. | [presence-and-read-receipts](../presence-and-read-receipts/README.md) |
| CUR-12 | Avisos no app | Faixa no topo com o app aberto; sem push com o app fechado. | [push-notifications](../push-notifications/README.md) |
| CUR-13 | Busca | Contatos, conversas e mensagens já carregadas no aparelho. | [search](../search/README.md) |
| CUR-14 | Exclusão de conta e exportação | Exclusão imediata numa operação única; "Baixar meus dados". | [account-deletion](../account-deletion/README.md) |
| CUR-15 | Visual | Design system próprio, temas claro e escuro. | [design-refresh](../design-refresh/README.md), [`docs/design/`](../../design/README.md) |

Cancelado: o seletor de emojis ([emoji-picker](../emoji-picker/README.md)); emojis vêm do teclado.

## 5. Dados

Caminhos, campos, regras e escritas atômicas estão em [`docs/data-model/`](../../data-model/README.md) ([rules-design](../../data-model/rules-design.md), [write-sets](../../data-model/write-sets.md), [rules-tests](../../data-model/rules-tests.md)), a fonte da verdade técnica. Decisões com efeito de negócio: [índice §6](../README.md#6-modelo-de-dados).

## 6. Limitações aceitas e problemas conhecidos

- Lacunas G1–G16 do retrato de 2026-12-10: todas tratadas ([índice §3](../README.md#3-lacunas-da-versão-atual)).
- Limitações aceitas: L-DLV-1 a 4 ([message-delivery-status](../message-delivery-status/README.md)), L-MSG-1 e 2 ([message-and-conversation-management](../message-and-conversation-management/README.md)), L-PRS-1 ([presence-and-read-receipts](../presence-and-read-receipts/README.md)), L-DEL-1 a 4 ([account-deletion](../account-deletion/README.md)).
- Próximos trabalhos: fase 5 ([índice §4.6](../README.md#46-ordem-de-implementação-da-fase-5)).
