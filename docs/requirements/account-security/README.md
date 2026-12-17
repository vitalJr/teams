# Conta mais segura e tela "Minha conta"

> Proposta aprovada: **#9**, com a confirmação ao sair da #11. Prefixo de IDs: `ACS`. Fase: **2**.
> Status: **pronto para design e desenvolvimento** (Q9 = B: verificação de e-mail como aviso, sem bloqueio).
> Ordem de implementação (fase 2) na §13. Q-ACS-1 respondida em 2026-12-12.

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

**Minha conta.** Minha conta é a aba **Conta** da Home (barra de abas inferior; não há outro atalho, Q-ACS-1 = A). Ela contém:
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
- Dado que acabei de me cadastrar (só o e-mail automático foi enviado), quando vejo o aviso, então "Reenviar e-mail" já está habilitado (BR-ACS-003).
- Dado que toquei em "Reenviar e-mail" há menos de 60 segundos, quando fecho e reabro o app, então o botão está habilitado (BR-ACS-003); se o Firebase recusar por excesso de envios, vejo "Muitas tentativas…" (§9).
- Dado que o aviso está visível e confirmei o e-mail em outro app, quando volto para o app, então o aviso some sozinho, sem tocar em "Já confirmei" e sem mensagem (BR-ACS-006).
- Dado que o aviso está visível e ainda não confirmei (ou estou sem internet), quando volto para o app, então o aviso continua e nenhuma mensagem de erro aparece (BR-ACS-006).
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
- **BR-ACS-003.** "Reenviar e-mail" fica disponível no máximo 1 vez a cada 60 segundos. A espera de 60 s começa só quando o usuário toca em "Reenviar e-mail"; o e-mail automático do cadastro (BR-ACS-002) não inicia a espera (2A, 2026-12-17). A espera fica só na memória do app: fechar e reabrir o app libera o botão na hora; o limite do Firebase Auth ("Muitas tentativas…", §9) continua cobrindo o abuso (1A, 2026-12-17). Exemplos: conta recém-criada → o botão já está habilitado; toco em "Reenviar e-mail" às 10:00:00 → desabilitado até 10:01:00 com contagem regressiva; fecho e reabro o app às 10:00:20 → o botão está habilitado.
- **BR-ACS-004.** Trocar a senha sempre exige a senha atual (reautenticação).
- **BR-ACS-005.** Todo logout pede confirmação. Ao sair, o app apaga do aparelho os dados da sessão (cache do perfil). Também encerra as assinaturas em tempo real e a presença ([`presence-and-read-receipts`](../presence-and-read-receipts/README.md)): o usuário passa a aparecer offline.
- **BR-ACS-006.** A verificação de e-mail não é obrigatória (Q9 = B). As Security Rules não exigem e-mail verificado. O aviso aparece para contas novas e antigas enquanto `emailVerified` for falso. Exemplo: conta antiga não verificada entra → vê o aviso; confirma → o aviso some na próxima abertura da Home, ao tocar em "Já confirmei" ou quando o app volta para o primeiro plano (3B, 2026-12-17). Ao voltar para o primeiro plano com o aviso visível, o app recarrega o usuário no Firebase Auth e, se `emailVerified` for verdadeiro, esconde o aviso sozinho, sem mensagem; se ainda for falso, ou se a recarga falhar (por exemplo, sem internet), o aviso continua sem mensagem de erro. Exemplo: aviso na tela → o usuário vai ao app de e-mail, abre o link e volta ao app → o aviso some sem tocar em nada.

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

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = fluxos essenciais que todo passo precisa manter funcionando, no Android e no iOS: entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair (aba Conta). **DM-n** = passo n da ordem do modelo de dados ([`data-model` §11](../../data-model/README.md)). Ordem entre funcionalidades: [índice §4.2](../README.md#42-ordem-de-implementação-da-fase-2).
> Nenhum passo desta funcionalidade muda o banco (§8): rollback = reverter o commit do passo.

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| (STEP-DSG-04) | Confirmar antes de sair | FR-ACS-004 (confirmação) | — | — | **Concluído** no [STEP-DSG-04](../design-refresh/README.md#13-ordem-de-implementação) (98441f0) |
| STEP-ACS-01 | Senha de 8 caracteres e cabeçalho da tela Minha conta | FR-ACS-001, FR-ACS-005, BR-ACS-001, BR-ACS-005 (sem a presença, que é da fase 3) | fase 1 concluída | UI, MOB | **Concluído** (2026-12-12) |
| STEP-ACS-02 | Aviso "Confirme seu e-mail" | FR-ACS-002, BR-ACS-002, BR-ACS-003, BR-ACS-006 | STEP-ACS-01 | UI, MOB | A fazer |
| STEP-ACS-03 | Trocar senha | FR-ACS-003, BR-ACS-001, BR-ACS-004 | STEP-ACS-01 | UI, MOB | A fazer |

Os itens "Editar perfil", "Usuários bloqueados", "Privacidade" e "Excluir conta" da tela Minha conta entram nos passos das funcionalidades deles (STEP-PRF-01, STEP-CON-02, fase 3 e fase 4), como manda a §5 ("cada item só aparece quando a funcionalidade dele for entregue"). Minha conta é a aba **Conta** já existente (STEP-DSG-04, screens.md §7; Q-ACS-1 = A).

### STEP-ACS-01 — Senha de 8 caracteres e cabeçalho da tela Minha conta

- **Escopo:** a regra de senha nova (8 a 128 caracteres, qualquer caractere) no cadastro, com a mensagem "A senha precisa ter pelo menos 8 caracteres." e ajuda "Mínimo de 8 caracteres." no campo; o login não muda (senhas antigas de 6 ou 7 caracteres continuam entrando, S-ACS-2). Aba Conta com o `ProfileHeader` (avatar de iniciais, nome, e-mail; components.md §17) acima do grupo "Sessão" (FR-ACS-005). Ao sair (BR-ACS-005): conferir que o cache do perfil é apagado e que todas as assinaturas em tempo real são encerradas; completar o que faltar. A presença offline entra com a fase 3.
- **Depende de:** fase 1 concluída.
- **Agentes:** UI (revisão do cabeçalho; parte do STEP-DSG-09), MOB.
- **O que deve continuar funcionando:** RG; login de conta antiga com senha de 6 caracteres; recuperar senha (mensagem neutra, PR #38); "Complete seu cadastro" (STEP-SEC-02); confirmação ao sair.
- **Pronto quando:** cadastro com "abc1234" é recusado e com "abc12345" é aceito (BR-ACS-001); senha com 129 caracteres é recusada; conta de teste com senha de 6 caracteres entra normalmente; a aba Conta mostra nome e e-mail do usuário logado; depois de sair e entrar com outra conta, nenhum dado da conta anterior aparece; testes unitários do schema de senha com os exemplos da BR-ACS-001.
- **Riscos e rollback:** baixo. Rollback = reverter o commit.

### STEP-ACS-02 — Aviso "Confirme seu e-mail"

- **Escopo:** envio automático do e-mail de verificação no cadastro (BR-ACS-002); `NoticeBanner` "Confirme seu e-mail" abaixo do cabeçalho das abas Conversas e Conta, enquanto `emailVerified` for falso, para contas novas e antigas (BR-ACS-006; screens.md §11); "Já confirmei" recarrega o usuário no Firebase Auth e esconde o aviso, ou mostra "Ainda não identificamos a confirmação. Abra o link enviado para seu e-mail."; "Reenviar e-mail" com Snackbar "E-mail reenviado." e espera de 60 s com contagem regressiva, iniciada só pelo toque em "Reenviar e-mail" e guardada só na memória (BR-ACS-003); ao voltar para o primeiro plano com o aviso visível, o app recarrega o usuário e esconde o aviso se já confirmado, em silêncio (BR-ACS-006). Nada é bloqueado: pedidos e mensagens funcionam sem verificação.
- **Depende de:** STEP-ACS-01 (aba Conta com o cabeçalho, onde o aviso também aparece).
- **Agentes:** UI (revisão do `NoticeBanner`; parte do STEP-DSG-09), MOB.
- **O que deve continuar funcionando:** RG; cadastro e login; busca e contador de não lidas em Conversas (o aviso não pode cobrir a lista nem o campo de busca); estado sem internet.
- **Pronto quando:** conta nova vê o aviso e o e-mail chega (no emulador do Auth, o link aparece no log); abrir o link e tocar em "Já confirmei" esconde o aviso; sem confirmar, a mensagem de "ainda não identificamos" aparece; o botão de reenvio está habilitado logo após o cadastro e fica desabilitado por 60 s depois de tocado; fechar e reabrir o app durante a espera libera o botão; confirmar pelo link fora do app e voltar ao app esconde o aviso sem tocar em nada; voltar ao app sem confirmar ou sem internet mantém o aviso, sem mensagem; com o app reaberto depois de confirmar, o aviso não aparece; o aviso não aparece em conta verificada.
- **Riscos e rollback:** o idioma do e-mail enviado pelo Firebase depende da configuração do Auth (texto em pt-BR); conferir no teste. O Auth limita envios repetidos ("Muitas tentativas…", §9). Rollback = reverter o commit.

### STEP-ACS-03 — Trocar senha

- **Escopo:** linha "Trocar senha" no grupo "Conta" da aba Conta e a tela Trocar senha (screens.md §14) com senha atual, nova senha e confirmação; reautenticação com a senha atual antes de trocar (BR-ACS-004); mensagens da FR-ACS-003 nos campos; Snackbar "Senha alterada." e volta para Conta, com a sessão mantida. Nesta tela, o erro de senha errada mostra "Senha atual incorreta.", e não a mensagem neutra do login ("E-mail ou senha incorretos.", PR #38): o mapeamento é próprio desta tela.
- **Depende de:** STEP-ACS-01 (regra de 8 caracteres e aba Conta).
- **Agentes:** UI (revisão da tela; parte do STEP-DSG-09), MOB.
- **O que deve continuar funcionando:** RG; login com a senha nova depois de sair; mensagem neutra do login e do "Esqueci minha senha" (PR #38).
- **Pronto quando:** os quatro critérios da FR-ACS-003 passam; depois de trocar, sair e entrar com a senha nova funciona e com a antiga não; os campos usam `textContentType`/`autoComplete` de senha atual e nova senha (§11); sem internet → "Sem conexão com a internet."; muitas tentativas → mensagem da §9.
- **Riscos e rollback:** o mapeamento de "senha errada" não pode vazar para o login (a mensagem do login precisa continuar neutra). Rollback = reverter o commit.

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Propostas #9 e #11 aprovadas. |
| 2026-12-10 | Q1 = A (portfólio), Q2 = B: tudo viável sem custo. A funcionalidade foi para a fase 2. A recomendação da Q9 mudou para B. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q9 = B (aviso, sem bloqueio); S-ACS-1 e S-ACS-2 confirmadas. Documento pronto. |
| 2026-12-12 | Adicionada a §13 "Ordem de implementação" (fase 2): STEP-ACS-01 a 03; a confirmação ao sair (FR-ACS-004) já foi entregue no STEP-DSG-04. As seções seguintes foram renumeradas (14 e 15). Aberta a Q-ACS-1 (como se chega a Minha conta). Nenhuma regra de negócio foi alterada. |
| 2026-12-12 | **Q-ACS-1 = A** (resposta do usuário): Minha conta é só a aba Conta, sem atalho de avatar no cabeçalho. §5 corrigida. |
| 2026-12-12 | **STEP-ACS-01 concluído:** senha nova de 8 a 128 caracteres contados como pontos de código (um emoji = 1), login de contas antigas inalterado; aba Conta com `ProfileHeader` (nome e e-mail em tempo real, com "Tentar de novo" e erro neutro se o perfil não carregar). Verificações automáticas passando (typecheck, lint, testes unitários, export Android/iOS); achados da revisão de código corrigidos; teste manual no Android e no iOS feito pelo usuário. Pontos conhecidos, sem impacto funcional: sem conexão e sem cache, o cabeçalho fica carregando até a conexão voltar ("Sair" funciona); o estado de erro repete "Não foi possível carregar" no título e na mensagem (cosmético). |
| 2026-12-17 | Perguntas do design para o STEP-ACS-02 (design-refresh README §10, perguntas 11 a 13), resposta do usuário: "1A 2A 3B". **1A:** a espera de 60 s do reenvio fica só na memória e não sobrevive a fechar e reabrir o app (o limite "Muitas tentativas" do Firebase cobre o abuso). **2A:** a espera começa só ao tocar em "Reenviar e-mail", não após o e-mail automático do cadastro. **3B:** o app também verifica a confirmação ao voltar para o primeiro plano e esconde o aviso sozinho. Ajustados BR-ACS-003, BR-ACS-006 (alterada pela 3B), FR-ACS-002 e STEP-ACS-02. |

## 15. Perguntas em aberto

Nenhuma. A Q-ACS-1 foi respondida em 2026-12-12 (A: só a aba Conta).
