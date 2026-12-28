# Renovação de design: requisitos de negócio

> Proposta aprovada: **#11**, junto com as 14 propostas do `ui-designer-senior`, todas aprovadas. Prefixo de IDs: `DSG`. Fase: **1** (pode começar já).
> Status: **concluído; STEP-DSG-01 a 12 completos (STEP-DSG-12: PR #78, `master` f32555b, 2026-12-28)**. As decisões visuais (marca, cor roxa, logo, tema escuro, tipografia, ícones) foram **delegadas pelo usuário ao `ui-designer-senior`** e não são definidas aqui. **2026-12-27:** todos os passos de funcionalidade da fase 3 estão concluídos; STEP-DSG-10 e STEP-DSG-08 **concluídos** (revisão do UI; 4 desvios menores corrigidos). Fase 3 concluída. Próximos: STEP-DSG-11 (fase 4) e STEP-DSG-12.

## 1. Visão geral

**Objetivo.** Registrar as regras de negócio que o design precisa respeitar, para que o designer tenha liberdade visual sem quebrar comportamentos.
**Sucesso.**
- Todas as telas seguem o design system definido pelo designer.
- Os critérios de acessibilidade da seção 11 são atendidos.

## 2. Glossário

| Termo | Significado |
|---|---|
| Avatar | Imagem circular do usuário: a foto compacta ([`profile`](../profile/README.md), Q22 = B) ou, sem foto, as iniciais. |
| Iniciais | Até 2 letras: a primeira letra do primeiro nome e a do último nome. Ver BR-DSG-001. |

## 3. Usuários e permissões

Sem mudanças.

## 4. Escopo

**Inclui:** as regras de negócio abaixo, que se aplicam a qualquer proposta visual.
**Fora do escopo deste documento:** paleta, tipografia, ícones, layout e tema escuro. Eles ficam em `docs/design/` (responsabilidade do `ui-designer-senior`).

## 5. Fluxos

Sem fluxos novos. A confirmação ao sair está em FR-ACS-004 ([`account-security`](../account-security/README.md)).

## 6. Requisitos funcionais

**FR-DSG-001 — Avatar com iniciais** (BR-DSG-001, BR-DSG-002)
- Dado um usuário "Maria da Silva" sem foto, então o avatar mostra "MS".
- Dado "Ana", então mostra "A".
- Dado o mesmo usuário em telas diferentes, então a cor de fundo é sempre a mesma.

**FR-DSG-002 — Estados de tela obrigatórios**
- Toda lista e tela com dados do servidor tem os estados: carregando, vazio (com texto que orienta o próximo passo), erro (com "Tentar de novo") e sem internet.

**FR-DSG-003 — Tema do sistema** (se o designer adotar o tema escuro)
- Dado que o aparelho está em modo escuro, então o app abre em modo escuro, e vice-versa. Não há preferência dentro do app (S-DSG-1).

## 7. Regras de negócio

- **BR-DSG-001.** Iniciais: primeira letra da primeira palavra + primeira letra da última palavra do nome, em maiúsculas. Com uma só palavra, 1 letra. Exemplo: "joão pedro souza" → "JS".
- **BR-DSG-002.** A cor do avatar é escolhida de forma fixa a partir do uid (ou do `chatId`, para grupos), dentro de uma paleta definida pelo designer com contraste mínimo de 4,5:1 com as iniciais.
- **BR-DSG-005.** Grupos não têm foto: o avatar do grupo usa as iniciais do nome do grupo pela mesma regra da BR-DSG-001. Exemplo: "Time de Design" → "TD" (BR-GRP-009).
- **BR-DSG-003.** Os textos da interface continuam em pt-BR, curtos e sem mensagens técnicas (regra do projeto).
- **BR-DSG-004.** Ações destrutivas (sair, remover, bloquear, excluir conta, apagar mensagem) sempre pedem confirmação, com o botão destrutivo identificado como tal.

## 8. Dados

Nenhuma mudança no banco.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Nome com emoji ou caractere especial no início | As iniciais usam o primeiro caractere visível. Se não houver letra, mostra um ícone genérico de pessoa. |
| Nome muito longo nas listas | Cortado com "…" em 1 linha. O nome completo aparece no cabeçalho do chat. |

## 10. Integrações

Nenhuma.

## 11. Requisitos não funcionais (acessibilidade)

- Contraste mínimo de 4,5:1 para textos e de 3:1 para ícones e componentes (WCAG 2.2 AA).
- Área de toque mínima de 44×44 pt (iOS) / 48×48 dp (Android).
- Suporte a fonte ampliada do sistema até 200% sem cortar ações.
- Todo ícone sem texto tem rótulo acessível em pt-BR.

## 12. Suposições

- S-DSG-1 (confirmada): o tema segue o do aparelho, sem opção dentro do app.

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = fluxos essenciais que todo passo precisa manter funcionando, no Android e no iOS: entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair (aba Conta). **DM-n** = passo n da ordem do modelo de dados ([`data-model` §11](../../data-model/README.md)). Ordem entre funcionalidades: [índice §4.1](../README.md#41-ordem-de-implementação-da-fase-1).
> Regras do banco e app do mesmo passo são publicados juntos (data-model §9). Rollback padrão: reverter o commit do passo e, se o passo mudou `database.rules.json`, publicar a versão anterior das regras.

Os passos seguem a numeração da "Ordem de implementação sugerida" do design ([`docs/design/design-refresh/README.md`](../../design/design-refresh/README.md) §9): `STEP-DSG-NN` = passo NN do design. As fases 1, 2 e 3 estão definidas aqui (o STEP-DSG-10 em 2026-12-18; ordem da fase 3 em [índice §4.3](../README.md#43-ordem-de-implementação-da-fase-3)); o STEP-DSG-11 foi detalhado com a fase 4 em 2026-12-27 (ordem em [índice §4.5](../README.md#45-ordem-de-implementação-da-fase-4)), e o STEP-DSG-12 fica para depois dela. Ordem da fase 2 entre funcionalidades: [índice §4.2](../README.md#42-ordem-de-implementação-da-fase-2).

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-DSG-01 | Tokens e tema claro/escuro | FR-DSG-003, S-DSG-1; §11 (contraste) | — | UI, MOB | **Concluído** (977c76a) |
| STEP-DSG-02 | Base de componentes | §11 (área de toque, rótulos), BR-DSG-003 | DSG-01 | UI, MOB | **Concluído** (5bab135) |
| STEP-DSG-03 | Telas de autenticação e marca | BR-DSG-003 | DSG-02 | UI, MOB | **Concluído** (606425b) |
| STEP-DSG-04 | Abas inferiores e aba Conta com "Sair" | BR-DSG-004, FR-ACS-004 | DSG-02 | UI, MOB | **Concluído** (98441f0) |
| STEP-DSG-05 | Estados de lista, avatares, faixa sem internet, snackbar | FR-DSG-001, FR-DSG-002, BR-DSG-001, BR-DSG-002 | DSG-04 | UI, MOB | **Concluído** (16b3c8a) |
| STEP-DSG-06 | Chat: bolhas agrupadas, hora e separadores de data | FR-DSG-002; parte visual de FR-UNR-003 (hora na mensagem e separadores) | DSG-05 | UI, MOB | **Concluído** (16a8c3a) |
| STEP-DSG-07 | Adicionar contato: erro no campo e snackbar | FR-DSG-002, BR-DSG-003 | DSG-05 | UI, MOB | **Concluído** (f80effc) |
| STEP-DSG-08 | Partes visuais que dependem de outros requisitos da fase 1 | ver detalhe | passos de UNR, DLV, HIS, SRC | UI, MOB | **Concluído** em 2026-12-27 (verificação visual feita com a do STEP-DSG-10, Q-DSG-1 = A) |
| STEP-DSG-09 | Partes visuais da fase 2 (rodada 2) | ver detalhe; BR-DSG-004 | passos de ACS, REQ, CON, PRF | UI, MOB | **Concluído** (2026-12-18, com os passos originais de ACS, REQ, CON e PRF; o STEP-PRF-04 fica fora) |
| STEP-DSG-10 | Partes visuais da fase 3 (e verificação do STEP-DSG-08) | ver detalhe; BR-DSG-004, BR-DSG-005 | passos de ATT, PSH, PRS, MSG, GRP | UI, MOB | **Concluído** em 2026-12-27 (revisão do UI no `master` 2312fa6; 4 desvios menores corrigidos e aprovados pelo dono no aparelho) |
| STEP-DSG-11 | Partes visuais da fase 4 (exclusão de conta) | ver detalhe; BR-DSG-004 | passos de DEL (STEP-DEL-01 a 03) | UI, MOB | **Concluído** em 2026-12-28 (revisão do UI; 3 desvios menores e 1 detalhe corrigidos; teste do dono aprovado; PR mergeado) |
| STEP-DSG-12 | Limpeza final: imagens e dependências antigas; revisão do tema escuro e da fonte de 200% em todas as telas; botão de limpar do `SearchField` com área de toque de 48 sem depender do `hitSlop` no Android (achado da revisão do STEP-DSG-10, 2026-12-27) | §11 | STEP-DSG-10 e STEP-DSG-11 | UI, MOB | **Concluído** em 2026-12-28 (PR #78 mergeado, `master` f32555b): 11 imagens antigas de `img/` apagadas (a foto de exemplo do ambiente de desenvolvimento foi para `scripts/dev/fixtures`) e linhas de imagens locais do AGENTS.md atualizadas; botão de limpar do `SearchField` com 48 de área de toque sem `hitSlop` (achado do STEP-DSG-10); `StateView` com `isScrollable`; `NewMessagesButton` com `minHeight`; espaço inferior do `NoticeBanner`; nenhuma dependência a remover. 1855 testes, tsc e lint limpos; sem mudança de regras do banco nem de negócio. Implementação confirmada pelo `ui-designer-senior` (3 escolhas diferentes do previsto, aceitas por ele); teste do dono aprovado ("testei pode fazer o commit"). Com ele, a renovação de design (STEP-DSG-01 a 12) fica completa |

### Passos concluídos (STEP-DSG-01 a 07)

Implementados e já integrados no `master` (merge 93f5c3e). Para esses passos, **o que deve continuar funcionando** em qualquer passo seguinte: RG; tema claro e escuro seguindo o aparelho; estados carregando / vazio / erro com "Tentar de novo" / sem internet nas abas Conversas, Contatos e Pedidos; avatar com iniciais e cor fixa; confirmação ao sair; erro no campo e snackbar em Adicionar contato.

Observação: o commit 0cf8b66 (anterior ao design) bloqueia o pedido cruzado **só na tela**. A lacuna G4 continua aberta no banco e é fechada no STEP-SEC-01 ([`security-hardening`](../security-hardening/README.md) §13).

### STEP-DSG-08 — Partes visuais das funcionalidades da fase 1

- **Escopo:** os itens do passo 8 do design. **Não é uma entrega isolada:** cada item é construído dentro do passo da funcionalidade correspondente, que já lista UI e MOB como agentes:

  | Item do design | Entregue em |
  |---|---|
  | Datas nas listas e "Você:" | STEP-UNR-01 |
  | Contador por conversa e badge de Conversas | STEP-UNR-02 |
  | Badge de Pedidos | STEP-UNR-03 |
  | Estados de envio na bolha (enviando, enviada, falhou) e ações da falha | STEP-DLV-01, STEP-DLV-02 |
  | `HistoryEdge` e `NewMessagesButton` | STEP-HIS-01, STEP-HIS-02 |
  | `SearchField` em Contatos e Conversas | STEP-SRC-01, STEP-SRC-02 |
  | Recebidos/Enviados com "Cancelar" e "Bloquear" | Fase 2 (REQ, CON) — fora da fase 1 |

- **Depende de:** os passos listados na tabela acima.
- **Agentes:** UI (revisa a tela de cada passo contra `docs/design/design-refresh/`), MOB.
- **O que deve continuar funcionando:** RG e tudo o que foi listado nos passos concluídos.
- **Pronto quando:** todos os passos da tabela (exceto fase 2) estão concluídos e o UI confirmou que as telas seguem o design nos temas claro e escuro e com fonte do sistema a 200% (§11). **Decisão de 2026-12-21 (Q-DSG-1 = A):** essa confirmação é feita na mesma revisão do UI que fecha o STEP-DSG-10, no fim da fase 3; os dois passos são concluídos juntos.

### STEP-DSG-09 — Partes visuais da fase 2 (rodada 2)

- **Escopo:** os itens do passo 9 do design ([`docs/design/design-refresh/README.md`](../../design/design-refresh/README.md) §9, screens.md §5–§15, components.md §9 e §17), mais o item da fase 2 que ficou fora do STEP-DSG-08 (Recebidos/Enviados com "Cancelar" e "Bloquear"). **Não é uma entrega isolada:** como no STEP-DSG-08, cada item é construído dentro do passo da funcionalidade, que já lista UI e MOB:

  | Item do design | Entregue em |
  |---|---|
  | `ProfileHeader` e aba Conta com nome e e-mail | STEP-ACS-01 |
  | `NoticeBanner` "Confirme seu e-mail" (Conversas e Conta) | STEP-ACS-02 |
  | Trocar senha | STEP-ACS-03 |
  | `SegmentedControl` Recebidos/Enviados e "Cancelar" no enviado | STEP-REQ-01 |
  | Toque longo em Contatos, menu "Mais opções" do chat, `ReadOnlyNotice` e balão "não são mais contatos" | STEP-CON-01 |
  | "Bloquear" (contato, chat, pedido recebido) e Usuários bloqueados | STEP-CON-02 |
  | Variações do `ReadOnlyNotice` (Enviar pedido, Desbloquear, Pedido enviado, Ver pedido) | STEP-CON-03 |
  | Editar perfil (nome) | STEP-PRF-01 |
  | `Avatar` com `photo` e "Alterar foto" | STEP-PRF-02 |
  | Perfil do contato | STEP-PRF-03 |

  O `ActionSheet`, o `SettingsGroup` e o `SettingsRow` já existem (`src/components/ui/`) e são reaproveitados. As variações "Pedido enviado" e "Ver pedido" do `ReadOnlyNotice` não estão desenhadas: o UI as desenha no STEP-CON-03.
- **Depende de:** os passos listados na tabela acima.
- **Agentes:** UI (revisa a tela de cada passo contra `docs/design/design-refresh/`), MOB.
- **O que deve continuar funcionando:** RG e tudo o que foi listado nos passos concluídos.
- **Pronto quando:** todos os passos da tabela estão concluídos e o UI confirmou que as telas da fase 2 seguem o design nos temas claro e escuro e com fonte do sistema a 200% (§11), e que toda ação destrutiva nova (remover, bloquear, cancelar pedido, descartar alterações) pede confirmação com o botão destrutivo identificado (BR-DSG-004).

### STEP-DSG-10 — Partes visuais da fase 3

- **Escopo:** o passo 10 do design (imagens, grupos, `InAppNotice`), mais as partes de PRS e MSG, que o design ainda não tem. **Não é uma entrega isolada:** como nos STEP-DSG-08 e 09, cada item é construído dentro do passo da funcionalidade, que já lista UI e MOB:

  | Item do design | Situação do design | Entregue em |
  |---|---|---|
  | `ImageBubble`, `ImageViewer`, prévia "Foto" | Pronto (screens.md §17) | STEP-ATT-01 (**concluído**) |
  | Clipe, `ImageSendPreview` | Pronto | STEP-ATT-02 (**concluído**) |
  | "Salvar no aparelho" | Pronto | STEP-ATT-03 (**concluído**) |
  | `InAppNotice` | Pronto (screens.md §19) | STEP-PSH-01 (**concluído**) |
  | Subtítulo "online"/"visto por último" e Privacidade na aba Conta | **A desenhar** | STEP-PRS-01 (**concluído**) |
  | "digitando…" no chat e em Conversas; em grupo "Ana está digitando…", "Ana e Bruno estão digitando…", "3 pessoas estão digitando…" (BR-PRS-007) | **A desenhar** | STEP-PRS-02 (**concluído**) |
  | ✓✓ lida e a segunda opção de Privacidade | **A desenhar** | STEP-PRS-03 (**concluído**) |
  | Menu da mensagem (Copiar, Apagar para mim; menu por tipo, BR-MSG-007) e prévia sem texto (BR-MSG-009) | **A desenhar** | STEP-MSG-01 (**concluído**) |
  | Modo de edição e "(editada)" | **A desenhar** | STEP-MSG-02 (**concluído**) |
  | Balão e prévia "Mensagem apagada" | **A desenhar** | STEP-MSG-03 (**concluído**) |
  | Arquivar, linha "Arquivadas" com o nº de conversas arquivadas com não lidas (BR-MSG-010, D-MSG-1; só "Arquivadas" + contador, Q-MSG-8 = A) e lista de arquivadas | Desenhado em 2026-12-21; **a revisar** pela D-MSG-1 | STEP-MSG-04 (**concluído**) |
  | Apagar conversa | **A desenhar** (confirmação já definida em FR-MSG-006) | STEP-MSG-05 (**concluído**) |
  | Conversas e chat de grupo, `SenderLabel`, `SystemMessage`, "Você não faz mais parte deste grupo." | Pronto, menos o aviso de quem saiu (screens.md §18) | STEP-GRP-03 (**concluído**) |
  | Novo grupo, entrada na aba Conversas, Dados do grupo (ver), Sair | Pronto, menos a entrada (screens.md §18) | STEP-GRP-04 (**concluído**) |
  | Adicionar, remover, renomear, tornar administrador | Pronto, menos renomear e a mensagem de sistema da promoção (texto definido na FR-GRP-007) | STEP-GRP-05 (**concluído**) |

- **Situação em 2026-12-27:** todos os passos da tabela estão concluídos e o passo está **concluído** (revisão do UI em `docs/design/design-refresh/README.md` §9). A coluna "Situação do design" mostra o estado do planejamento (2026-12-18/21); o que foi desenhado depois está em `docs/design/design-refresh/`. 
- **Recomendação (mantida em 2026-12-21; já cumprida):** o UI desenha os itens de PRS e MSG numa só rodada antes da onda 13 (antes do STEP-PRS-01 e do STEP-MSG-01), para manter o menu e os subtítulos coerentes entre si. O STEP-PSH-01 já tem design e não depende dessa rodada.
- **Depende de:** os passos listados na tabela.
- **Agentes:** UI (desenha o que falta e revisa a tela de cada passo contra `docs/design/design-refresh/`), MOB.
- **O que deve continuar funcionando:** RG e tudo o que foi listado nos passos concluídos (DSG-01 a 09).
- **Pronto quando:** todos os passos da tabela estão concluídos e o UI confirmou que as telas da fase 3 seguem o design nos temas claro e escuro e com fonte do sistema a 200% (§11), e que toda ação destrutiva nova (apagar mensagem, apagar conversa, sair do grupo, remover membro) pede confirmação com o botão destrutivo identificado (BR-DSG-004). A mesma revisão confirma as telas da fase 1 do STEP-DSG-08 (Q-DSG-1 = A).

### STEP-DSG-11 — Partes visuais da fase 4

- **Escopo:** o passo 11 do design (Excluir conta + Baixar meus dados, "Usuário excluído", tela de exclusão incompleta; screens.md §16, D22, `ReadOnlyNotice` "Conta excluída"). **Não é uma entrega isolada:** como nos STEP-DSG-08 a 10, cada item é construído dentro do passo de DEL:

  | Item do design | Situação do design | Entregue em |
  |---|---|---|
  | "Usuário excluído" (nome, avatar `avatarDeleted`, sem "…", cabeçalho sem perfil nem presença), `ReadOnlyNotice` "Esta conta foi excluída.", autor e mensagens de sistema em grupo | Pronto (D22; screens.md, cabeçalho do chat e conversa somente leitura; components.md, `ReadOnlyNotice`) | STEP-DEL-01 |
  | Lista de membros do grupo com conta excluída | Nada novo: o excluído some da lista (Q-DEL-1 = A) | STEP-DEL-01 |
  | Linha "Excluir conta" na aba Conta, tela informativa, confirmação com senha, Login com "Sua conta foi excluída.", "Concluir exclusão" | Pronto (screens.md §16 e aba Conta); texto "Continua visível" passa a "suas mensagens e imagens, para quem conversou com você." (S-DEL-10, confirmada) | STEP-DEL-02 |
  | Tela de resultado incerto, "Não foi possível confirmar a exclusão da sua conta. Conecte-se à internet e abra o app de novo." (BR-DEL-013), e saída do outro aparelho para o Login com "Sua conta foi excluída." (BR-DEL-012) | **A desenhar** (a saída do outro aparelho reaproveita o Login de screens.md §16) | STEP-DEL-02 |
  | "Baixar meus dados" (botão só na tela informativa, Q-DEL-7 = A; "Gerando arquivo…", erro) | Pronto (screens.md §16) | STEP-DEL-03 |

- **Situação em 2026-12-28:** os três passos de DEL estão concluídos (PR #75 e #76); revisão do UI feita: revisão do `ui-designer-senior` com 3 desvios menores e 1 detalhe, todos corrigidos a pedido do dono ("sim , pode corrigir"); 1848 testes passando, tsc e lint limpos; sem mudança de regras do banco nem de negócio; teste do dono no aparelho aprovado ("testei pode fazer o commit e abrir o pr"). A fase 4 fica concluída com esse merge. Próximo: STEP-DSG-12, com o aval do usuário.
- **Depende de:** os passos listados na tabela.
- **Agentes:** UI (desenha o que falta e revisa a tela de cada passo contra `docs/design/design-refresh/`), MOB.
- **O que deve continuar funcionando:** RG e tudo o que foi listado nos passos concluídos (DSG-01 a 10).
- **Pronto quando:** os três passos de DEL estão concluídos e o UI confirmou, nos temas claro e escuro e com fonte do sistema a 200% (§11), que as telas da fase 4 seguem o design e que "Excluir minha conta definitivamente" e "Concluir exclusão" usam o botão destrutivo identificado (BR-DSG-004). Depois dele vem o STEP-DSG-12.

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #11 e as 14 propostas de design aprovadas. As decisões de marca, cor, logo e tema escuro foram delegadas ao `ui-designer-senior` (antiga Q10, encerrada). |
| 2026-12-10 | Respostas finais ("confirmo tudo"): S-DSG-1 confirmada; foto de perfil compacta aprovada (Q22 = B). Documento pronto. |
| 2026-12-10 | Questões do design (rodada 1): avatar de grupo com iniciais, sem foto (BR-DSG-005). |
| 2026-12-10 | Adicionada a §13 "Ordem de implementação" (fase 1), alinhada ao data-model §11 e ao design. Passos STEP-DSG-01 a 07 marcados como concluídos (commits 977c76a a f80effc). As seções seguintes foram renumeradas (14 e 15). Nenhuma regra de negócio foi alterada. |
| 2026-12-12 | Definido o STEP-DSG-09 (fase 2, rodada 2), distribuído pelos passos de ACS, REQ, CON e PRF, como o STEP-DSG-08. O STEP-DSG-08 não foi alterado (verificação visual ainda pendente). Nenhuma regra de negócio foi alterada. |
| 2026-12-18 | **STEP-DSG-09 concluído** com o STEP-PRF-03, último dos 10 passos originais da fase 2 (ACS, REQ, CON, PRF). O STEP-PRF-04 (FR-PRF-004), criado depois, faz a própria revisão visual e não reabre este passo. Nenhuma regra de negócio alterada. |
| 2026-12-18 | Planejamento da fase 3: definido o STEP-DSG-10, distribuído pelos passos de ATT (concluídos), PSH, PRS, MSG e GRP, como os STEP-DSG-08 e 09. STEP-DSG-11 fica com a fase 4 e STEP-DSG-12 (limpeza) depois dela. Aberta a Q-DSG-1 (verificação visual pendente do STEP-DSG-08). Nenhuma regra de negócio alterada. |
| 2026-12-21 | Resposta do usuário: "todas as recomendadas". **Q-DSG-1 = A:** a verificação visual do STEP-DSG-08 é feita junto com a do STEP-DSG-10, no fim da fase 3; os dois passos fecham juntos. Tabela do STEP-DSG-10 atualizada com os textos decididos (BR-PRS-007, BR-MSG-007 a 009, FR-GRP-007). Mantida a recomendação de uma rodada do UI para PRS e MSG antes da onda 13. Nenhuma regra de negócio de design alterada. |
| 2026-12-27 | Onda 16 concluída (STEP-GRP-05 e STEP-MSG-03 no PR #71; STEP-PRS-03 no PR #72) e STEP-GRP-03 aprovado pelo dono: todos os passos da tabela do STEP-DSG-10 concluídos. STEP-DSG-10 e STEP-DSG-08 passam a **em revisão** pelo `ui-designer-senior` (Q-DSG-1 = A); só ficam concluídos com a confirmação do "Pronto quando". Nenhuma regra de negócio alterada. |
| 2026-12-27 | **STEP-DSG-10 e STEP-DSG-08 concluídos; fase 3 concluída.** Revisão do `ui-designer-senior` contra o `master` 2312fa6 (design §9, "Revisão do UI: STEP-DSG-08 e STEP-DSG-10"): "pode fechar depois da verificação visual do dono", 4 desvios menores. O dono pediu corrigir os 4 antes de fechar: menu da mensagem de sistema só com "Apagar para mim"; texto do `SearchField` limitado a `maxFontScale.fixed`; texto dos `SelectedChips` limitado e área de toque de 48; balão com falha com `stateOpacity.pressed`. 1654 testes passando; teste do dono no aparelho aprovado; commit em preparação. Não corrigido, incluído no STEP-DSG-12: botão de limpar do `SearchField` (48 só pelo `hitSlop` no Android). Nenhuma regra de negócio alterada. |
| 2026-12-27 | Planejamento da fase 4 (pedido do usuário: "quero dar inicio a fase 4"): definido o STEP-DSG-11, distribuído pelos STEP-DEL-01 a 03, como os STEP-DSG-08 a 10. O STEP-DSG-12 continua depois dele. Nenhuma regra de negócio de design alterada. |
| 2026-12-27 | Respostas da fase 4 ("seguir todas as recomendados"): no STEP-DSG-11, a lista de membros não muda (Q-DEL-1 = A), "Baixar meus dados" fica só na tela informativa (Q-DEL-7 = A) e falta desenhar só a tela de resultado incerto (BR-DEL-013); texto "Continua visível" com imagens (S-DEL-10). Nenhuma regra de negócio de design alterada. |
| 2026-12-28 | STEP-DEL-01 a 03 concluídos (PR #75 e #76); STEP-DSG-11 **em andamento** (revisão visual do UI, aval do usuário "sim"). Nenhuma regra de negócio alterada. |
| 2026-12-28 | **STEP-DSG-11 implementado.** Revisão do UI: 3 desvios menores e 1 detalhe, corrigidos ("sim , pode corrigir"); 1848 testes; teste do dono aprovado ("testei pode fazer o commit e abrir o pr"). Concluído com o merge do PR, que também conclui a fase 4. Próximo: STEP-DSG-12, com o aval do usuário. Nenhuma regra de negócio alterada. |
| 2026-12-28 | **STEP-DSG-11 concluído (PR mergeado); STEP-DSG-12 implementado.** Limpeza final feita (imagens antigas, `SearchField`, `StateView`, `NewMessagesButton`, `NoticeBanner`); 1855 testes; confirmada pelo UI e aprovada pelo dono ("testei pode fazer o commit"). Concluído com o merge do PR; com ele, STEP-DSG-01 a 12 completos. Nenhuma regra de negócio alterada. |
| 2026-12-28 | **STEP-DSG-12 concluído** (PR #78 mergeado, `master` f32555b). Renovação de design completa. |

## 15. Perguntas em aberto

Nenhuma. A Q-DSG-1 foi respondida em 2026-12-21 (A, §14).
