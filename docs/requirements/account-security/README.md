# Conta mais segura e tela "Minha conta"

> Proposta aprovada: **#9**, com a confirmação ao sair da #11. Prefixo de IDs: `ACS`. Fase: **2**.
> Status: **pronto para design e desenvolvimento** (Q9 = B: verificação de e-mail como aviso, sem bloqueio).

## 1. Visão geral

**Problema.** A senha mínima é de 6 caracteres, o e-mail não é verificado (qualquer pessoa pode "ocupar" o e-mail de outra), não dá para trocar a senha no app e o logout acontece sem confirmação (lacuna G7).
**Objetivo.** Elevar a segurança da conta e criar a tela **Minha conta**, que reúne as opções da conta (trocar senha, bloqueados, excluir conta, sair).
**Sucesso.** 100% das contas novas com senha de 8 ou mais caracteres. Toda conta nova recebe o e-mail de verificação. Nenhum logout acidental: todo logout passa por confirmação.

## 2. Glossário

| Termo | Significado |
|---|---|
| E-mail verificado | O usuário abriu o link de verificação enviado pelo Firebase para o e-mail da conta. |
| Minha conta | Nova tela com os dados e as opções da conta do usuário logado. |

## 3. Usuários e permissões

Usuário autenticado: acessa apenas a própria tela Minha conta.

## 4. Escopo

**Inclui:** senha mínima de 8 caracteres; verificação de e-mail; trocar senha; tela Minha conta; confirmação ao sair.
**Fora do escopo:** troca de e-mail; login social (Google/Apple); autenticação em dois fatores; biometria.

## 5. Fluxos

**Minha conta.** Na Home, o usuário toca no avatar ou no ícone de conta e abre Minha conta, que contém:
- nome e e-mail;
- Editar perfil ([`profile`](../profile/README.md));
- Trocar senha;
- Privacidade ([`presence-and-read-receipts`](../presence-and-read-receipts/README.md));
- Usuários bloqueados ([`contact-management`](../contact-management/README.md));
- Excluir conta ([`account-deletion`](../account-deletion/README.md));
- Sair.

Cada item só aparece quando a funcionalidade dele for entregue.

**Verificação de e-mail** (Q9 = B, aviso sem bloqueio):
1. O usuário se cadastra, o app envia o e-mail de verificação e abre a Home normalmente.
2. A Home mostra o aviso fixo "Confirme seu e-mail", com as ações "Já confirmei" e "Reenviar e-mail".
3. Quando o usuário toca em "Já confirmei" e o e-mail está verificado, o aviso some.

## 6. Requisitos funcionais

**FR-ACS-001 — Senha mínima de 8 caracteres** (BR-ACS-001)
- Dado o cadastro ou a troca de senha, quando a senha tem menos de 8 caracteres, então vejo "A senha precisa ter pelo menos 8 caracteres." e nada é enviado.
- Dado um usuário antigo com senha de 6 ou 7 caracteres, quando ele faz login, então o login funciona normalmente e nada é exigido.

**FR-ACS-002 — Verificação de e-mail** (BR-ACS-002, BR-ACS-003, BR-ACS-006)
Como usuário, quero comprovar que o e-mail é meu, para que ninguém use meu e-mail no app.
- Dado que acabei de me cadastrar, então recebo o e-mail de verificação, entro na Home e vejo o aviso "Confirme seu e-mail".
- Dado que ainda não confirmei, quando toco em "Já confirmei", então vejo "Ainda não identificamos a confirmação. Abra o link enviado para seu e-mail." e o aviso continua.
- Dado que toquei em "Reenviar e-mail" há menos de 60 segundos, então o botão fica desabilitado, mostrando a contagem regressiva.
- Dado que não confirmei, então uso o app normalmente (pedidos e mensagens incluídos) e o aviso continua na Home.
- Dado que confirmei, quando abro a Home, então o aviso não aparece mais.

**FR-ACS-003 — Trocar senha** (BR-ACS-001, BR-ACS-004)
- Dado que estou em Minha conta > Trocar senha, quando informo a senha atual correta e uma nova senha válida, digitada igual duas vezes, então vejo "Senha alterada." e continuo logado.
- Dado que a senha atual está errada, então vejo "Senha atual incorreta." e nada muda.
- Dado que os dois campos da nova senha são diferentes, então vejo "As senhas não conferem."
- Dado que a nova senha é igual à atual, então vejo "A nova senha deve ser diferente da atual."

**FR-ACS-004 — Confirmar antes de sair** (BR-ACS-005)
- Dado que toco em "Sair", então vejo "Sair da conta?" com as opções "Cancelar" e "Sair". Só depois de tocar em "Sair" a sessão é encerrada.

**FR-ACS-005 — Tela Minha conta**
- Dado que estou logado, quando abro Minha conta, então vejo meu nome, meu e-mail e as opções da seção 5 que já foram entregues.

## 7. Regras de negócio

- **BR-ACS-001.** A senha tem de 8 a 128 caracteres. Qualquer caractere é aceito. Exemplos: "abc12345" é válida; "abc1234" é inválida.
- **BR-ACS-002.** O e-mail de verificação é enviado automaticamente no cadastro e, depois, só quando o usuário pede.
- **BR-ACS-003.** "Reenviar e-mail" fica disponível no máximo 1 vez a cada 60 segundos.
- **BR-ACS-004.** Trocar a senha sempre exige a senha atual (reautenticação).
- **BR-ACS-005.** Todo logout pede confirmação. Ao sair, o app apaga do aparelho os dados da sessão (cache do perfil). Também encerra as assinaturas em tempo real e a presença ([`presence-and-read-receipts`](../presence-and-read-receipts/README.md)): o usuário passa a aparecer offline.
- **BR-ACS-006.** A verificação de e-mail não é obrigatória (Q9 = B). As Security Rules não exigem e-mail verificado. O aviso aparece para contas novas e antigas enquanto `emailVerified` for falso. Exemplo: conta antiga não verificada entra → vê o aviso; confirma → o aviso some na próxima abertura da Home ou ao tocar em "Já confirmei".

## 8. Dados

Nenhum dado novo no banco. A verificação usa o campo `emailVerified` do Firebase Auth.

## 9. Erros e casos-limite

| Caso | Mensagem |
|---|---|
| Muitas tentativas | "Muitas tentativas. Tente novamente em alguns minutos." (já existe) |
| Sem internet | "Sem conexão com a internet." |
| Link de verificação expirado | O usuário toca em "Reenviar e-mail". |
| Sessão antiga exige novo login para trocar a senha | Já resolvido por BR-ACS-004 (reautenticação). |

## 10. Integrações

Firebase Auth: envio de verificação de e-mail, reautenticação, troca de senha.

## 11. Requisitos não funcionais

- Campos de senha com `textContentType`/`autoComplete` adequados (nova senha / senha atual), para funcionar com gerenciadores de senha.
- As senhas nunca são registradas em log.

## 12. Suposições

- S-ACS-1 (confirmada): senha mínima de 8 caracteres, sem exigir tipos de caractere (segue a recomendação do NIST SP 800-63B).
- S-ACS-2 (confirmada): usuários antigos não são obrigados a trocar a senha.

## 13. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Propostas #9 e #11 aprovadas. |
| 2026-12-10 | Q1 = A (portfólio), Q2 = B: tudo viável sem custo. A funcionalidade foi para a fase 2. A recomendação da Q9 mudou para B. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q9 = B (aviso, sem bloqueio); S-ACS-1 e S-ACS-2 confirmadas. Documento pronto. |

## 14. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
