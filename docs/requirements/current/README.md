# Teams — requisitos atuais (as-is)

> **Status:** as-is (retrato do comportamento do app em 2026-12-10, commit `0cf8b66`).
> Serve de linha de base para as melhorias. Não descreve o comportamento desejado, e sim o que existe hoje.
> Prefixo de IDs: `CUR`.

## 1. Visão geral

Chat 1:1 em tempo real, no estilo Teams. O usuário se cadastra, envia um pedido de contato pelo e-mail de outra pessoa e, quando o pedido é aceito, os dois conversam por texto.
Plataformas: Android e iOS (Expo Go), só em orientação retrato, só tema claro, sem tablet. Interface em pt-BR.

## 2. Glossário

| Termo | Significado |
|---|---|
| Usuário | Pessoa com conta (e-mail + senha) e perfil (`users/{uid}`). |
| Pedido de contato | Solicitação de A para B, pendente até B aceitar ou recusar. |
| Contato | Relação aceita entre A e B, gravada nos dois lados. |
| Conversa | Resumo do chat com um contato (nome, última mensagem, data). |
| Mensagem | Texto enviado em um chat entre dois contatos. |

## 3. Usuários e permissões

Um único papel: **usuário autenticado**. Não existe administrador.
- Lê e escreve apenas o próprio perfil.
- Lê apenas os próprios pedidos recebidos, contatos e conversas.
- Lê e escreve mensagens apenas em chats com quem é seu contato.

## 4. Funcionalidades atuais

| ID | Funcionalidade | Comportamento atual |
|---|---|---|
| CUR-01 | Cadastro | Nome (1–60 caracteres, sem espaços nas pontas), e-mail válido, senha com no mínimo 6 caracteres. Perfil e índice de e-mail gravados juntos; se falhar, a conta de autenticação é desfeita. O usuário entra logado direto. E-mail não é verificado. |
| CUR-02 | Login | E-mail + senha. Erro genérico "E-mail ou senha incorretos." Em erro, o campo senha é limpo. |
| CUR-03 | Esqueci a senha | Envia o link do Firebase. A mensagem é neutra: "Se este e-mail estiver cadastrado, você receberá o link em instantes." |
| CUR-04 | Sair | Ícone no topo da Home. Sai na hora, sem pedir confirmação. |
| CUR-05 | Enviar pedido de contato | Pelo e-mail exato. Erros: o próprio e-mail ("Não é possível enviar um pedido para si mesmo."), e-mail não cadastrado ("Este usuário não está cadastrado na plataforma."), já é contato, pedido já recebido da mesma pessoa. Reenviar substitui o pedido anterior. Sucesso: "Pedido enviado com sucesso! Aguarde até o usuário aceitar." (some em 8 s). |
| CUR-06 | Pedidos recebidos | Aba "Pedidos", sem ordem definida. Aceitar cria o contato dos dois lados e apaga o pedido, numa única gravação. Recusar apaga o pedido; quem enviou não é avisado e pode reenviar na hora. |
| CUR-07 | Contatos | Aba "Contatos", em ordem alfabética, com nome e e-mail. Tocar abre o chat. Não há remover nem bloquear. |
| CUR-08 | Conversas | Aba "Conversas", da mais recente para a mais antiga, com nome e texto da última mensagem. Sem horário, sem contador de não lidas. |
| CUR-09 | Chat | Mostra as últimas 100 mensagens; as anteriores ficam inacessíveis. Texto de 1 a 1000 caracteres (sem espaços nas pontas). Sem horário, sem status de envio. Em falha, o texto volta para o campo. Mensagens não podem ser editadas nem apagadas. |

## 5. Dados

| Caminho | Campos | Observação |
|---|---|---|
| `users/{uid}` | `name`, `email`, `createdAt` | Só o dono lê. |
| `userEmails/{emailKey}` | `uid` | Qualquer usuário logado consulta uma chave (não lista). |
| `contactRequests/{toUid}/{fromUid}` | `name`, `email`, `createdAt` | Cópia do nome e e-mail de quem enviou. |
| `contacts/{uid}/{contactUid}` | `name`, `email`, `createdAt` | Cópia do nome e e-mail do contato. |
| `conversations/{uid}/{otherUid}` | `name`, `email`, `lastMessage`, `updatedAt` | Cópia; atualizada pelos dois participantes. |
| `messages/{chatId}/{messageId}` | `senderUid`, `text`, `createdAt` | `chatId` = os dois uids em ordem, separados por `_`. |

## 6. Problemas conhecidos (motivam as melhorias)

Ver a análise em [`../README.md`](../README.md#3-lacunas-da-versão-atual), itens G1–G16.
