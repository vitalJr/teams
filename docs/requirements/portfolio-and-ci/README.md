# Portfólio e integração contínua

> Propostas aprovadas: **P-01** e **P-02** ([proposta de 2026-12-28](../proposals/2026-12-28-pos-fase-4.md)), decisão 13A em 2026-12-28. Prefixo de IDs: `QLT`. Fase: **5, antes da área social**.
> Status: **pronto para desenvolvimento**. Nenhum passo iniciado. Sem mudança no app nem nas regras do banco.

## 1. Visão geral

**Problema.** O `README.md` do repositório está desatualizado (diz "1:1 chat app" e "Work in progress", lista grupos, edição e confirmação de leitura como "Next", a fase 4 como "to be planned", mostra telas com dados fictícios e tem os campos do autor como TODO). A linha de base [current](../current/README.md) é de 2026-12-10. Não existe integração contínua: typecheck, lint, testes unitários e testes de regras só rodam à mão.
**Objetivo.** O repositório mostra o app como ele é hoje e todo PR é conferido automaticamente.
**Sucesso.** README sem nenhuma informação contraditória com o `master`; todo PR para `master` mostra o resultado das 4 verificações em até 15 min.

## 2. Glossário

| Termo | Significado |
|---|---|
| CI | Verificação automática executada pelo GitHub Actions a cada PR e push no `master`. |
| Verificações | `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:rules`. |

## 3. Usuários e permissões

Dono do repositório: aprova o texto do README e decide se o CI passa a ser obrigatório para o merge. Agentes não fazem merge.

## 4. Escopo

**Incluído:** README em inglês (Q2 = A, 2026-12-28); atualização do as-is `current/`; workflow de CI com as 4 verificações.
**Fora do escopo:** publicação nas lojas, deploy automático das regras no Firebase, relatórios de cobertura publicados, P-03 a P-10 (não aprovadas).

## 5. Fluxos

**CI:** abrir ou atualizar um PR para `master` (ou push no `master`) → o GitHub roda as 4 verificações → o PR mostra aprovado ou falhou, com o log.

## 6. Requisitos funcionais

**FR-QLT-001 — README atualizado** (BR-QLT-001) — *STEP-QLT-01.*
Como avaliador do portfólio, quero um README fiel ao app, para entender o que ele faz.
- Dado o README, então ele descreve conversas 1:1 e em grupo, imagens, edição e exclusão de mensagens, arquivamento, presença, digitando, confirmação de leitura, avisos no app, busca, contatos e bloqueio, perfil, segurança da conta, exclusão de conta e Baixar meus dados.
- Dado o roteiro (Roadmap), então as fases 1 a 4 aparecem como concluídas e a fase 5 (área social) como próxima, sem itens já entregues em "Next".
- Dado o README, então ele não tem capturas de tela nem imagens de design com dados fictícios (decisão do usuário em 2026-12-28).
- Dado a seção do autor, então traz nome e LinkedIn fornecidos pelo dono; sem os dados, o passo não é concluído.
- Dado o README, então ele explica as restrições (custo zero, Spark, Expo Go) e como rodar o app e as 4 verificações.

**FR-QLT-002 — Linha de base atualizada** (BR-QLT-002) — *STEP-QLT-01.*
- Dado `docs/requirements/current/README.md`, então o status diz "retrato de {data} (commit {hash})" com o commit do `master` atual, e o texto aponta para os documentos de cada funcionalidade em vez de repetir regras.

**FR-QLT-003 — CI nos PRs** (BR-QLT-003, BR-QLT-004) — *STEP-QLT-02.*
Como dono, quero que todo PR seja conferido, para não juntar código quebrado.
- Dado um PR para `master`, quando é aberto ou recebe commit, então as 4 verificações rodam e o PR mostra o resultado.
- Dado uma verificação que falha (por exemplo, um teste de regra), então o PR mostra "falhou" com o nome da verificação e o log.
- Dado um push no `master`, então as verificações rodam também.
- Dado que o CI roda, então ele não usa o projeto Firebase real nem segredos (só o emulador com projeto `demo-teams`).

## 7. Regras de negócio

- **BR-QLT-001.** README em inglês; nenhuma frase pode contradizer o comportamento do `master` na data do passo. Exemplo: não pode dizer "1:1 chat app" com grupos entregues.
- **BR-QLT-002.** O as-is é só retrato; não cria nem muda regra.
- **BR-QLT-003.** CI no GitHub Actions, disparado por `pull_request` para `master` e `push` no `master`; as 4 verificações; tempo máximo de 15 min por execução; sem segredos e sem acesso ao projeto `teams-fc3ac`.
- **BR-QLT-004.** Custo zero: repositório público (minutos grátis) ou, se privado, dentro dos 2.000 min/mês grátis. Tornar o CI obrigatório para o merge (proteção do `master`) é decisão do dono, fora do passo.

## 8. Dados

Nenhum dado do app. Arquivo novo: workflow em `.github/workflows/`.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Emulador do Firebase não sobe no CI | A verificação `test:rules` falha com o log; não é ignorada. |
| Teste instável | Não se repete sozinho; o dono decide corrigir. |
| Dados do autor não informados | STEP-QLT-01 fica em andamento. |

## 10. Integrações

GitHub Actions; Firebase Emulator Suite (sem projeto real).

## 11. Requisitos não funcionais

CI em até 15 min; sem segredos no workflow; versão do Node igual à do projeto.

## 12. Suposições

| ID | Suposição |
|---|---|
| S-QLT-1 | O repositório no GitHub é público; se for privado, os 2.000 min/mês grátis bastam. |

## 13. Ordem de implementação

| Passo | Título | FR / BR | Depende de | Agentes | Paralelo com |
|---|---|---|---|---|---|
| STEP-QLT-01 | README e linha de base | FR-QLT-001, 002; BR-QLT-001, 002 | — | MOB (texto), BA (as-is) | QLT-02 |
| STEP-QLT-02 | CI no GitHub Actions | FR-QLT-003; BR-QLT-003, 004 | — | MOB | QLT-01 |

### STEP-QLT-01 — README e linha de base
- **Escopo:** reescrever o README em inglês (FR-QLT-001), sem capturas de tela, com os dados do autor; atualizar o as-is (FR-QLT-002).
- **O que deve continuar funcionando:** nada muda no app; links do README e dos documentos funcionando.
- **Como verificar:** checklist da FR-QLT-001 contra o `master` (inclusive nenhuma captura de tela ou imagem de design no README); links conferidos; aprovação do dono.
- **Riscos e rollback:** só documentação; reverter o commit.

### STEP-QLT-02 — CI no GitHub Actions
- **Escopo:** workflow com as 4 verificações (FR-QLT-003).
- **O que deve continuar funcionando:** as 4 verificações locais iguais; nenhum arquivo do app muda.
- **Como verificar:** o PR do próprio passo mostra as 4 verificações aprovadas; um PR de teste com um erro proposital mostra "falhou" (fechado sem merge).
- **Riscos e rollback:** CI vermelho por ambiente (Java para o emulador); rollback: apagar o workflow.

## 14. Registro de decisões

| Data | Pergunta / tema | Decisão |
|---|---|---|
| 2026-12-28 | P-01 e P-02 | Aprovadas pela resposta 13A ("P-01 e P-02 primeiro, depois a fase 5"). |
| 2026-12-28 | Idioma do README | "o readme fica em ingles" (Q2 = A). |
| 2026-12-28 | Capturas de tela no README | Decisão do usuário: "não precisa dos screenshots". O README não tem capturas de tela; as imagens de design com dados fictícios saem. Não passam para o STEP-SOC-10, salvo novo pedido do usuário. FR-QLT-001 e STEP-QLT-01 ajustados. |

## 15. Perguntas em aberto

Nenhuma.
