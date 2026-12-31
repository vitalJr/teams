# Prosa: encontrar pessoas (fase 7, DSC) — design

> Responsável: `ui-designer-senior`. Criado em 2026-12-31.
> Requisitos: [user-discovery](../../requirements/user-discovery/README.md) (STEP-DSC-01 a 03; Q-DSC-1 a 15 = A, S-DSC-2 a 4 confirmadas). Dados: `docs/data-model/` (o DADOS desenha o diretório; este documento não define dados).
> Base: [design-refresh](../design-refresh/README.md) (tokens e componentes). **Nenhum token novo** (nem cor, nem tamanho). Protótipo: [`prototype/index.html`](prototype/index.html) (`?s=<tela>&t=light|dark`). PDF para clientes: [user-discovery-design.pdf](user-discovery-design.pdf).

## 1. Visão geral

- **Objetivo:** adicionar alguém sem saber o e-mail. Na tela "Adicionar contato" o usuário digita parte de um nome e vê quem aceitou aparecer na busca. Com o campo vazio, vê sugestões de pessoas dos seus grupos. O pedido sai com um toque.
- **Usuários:** quem usa o Prosa. Só aparece na busca quem ligou "Aparecer na busca e nas sugestões" (desligada por padrão).
- **Plataformas:** iOS e Android (Expo Go), retrato, claro e escuro, pt-BR.
- **Limites que o design precisa deixar claros:** a busca acha o **começo** de uma palavra do nome. Os resultados não têm foto nem e-mail, então duas pessoas podem aparecer iguais (S-DSC-3). Se souber o e-mail, a pessoa ainda pode usá-lo.

## 2. Fluxo

```
Contatos ─ "+" ─► Adicionar contato (mesma rota; o atalho do chat continua com o e-mail preenchido)
  campo vazio ──► dica + [convite único, se a chave está desligada] + Sugestões (DSC-03)
  1–2 letras ───► "Digite pelo menos 3 letras."
  ≥ 3 letras ───► carregando ─► resultados (até 20) │ "Ninguém encontrado…" │ erro │ sem conexão
  texto com "@" ► modo e-mail: botão "Enviar pedido" e erros de hoje (FR-REQ-001)
  resultado ─► "Enviar pedido" ─► Snackbar de hoje ("Ver enviados") ─► linha "Pedido enviado"
           ─► "Responder pedido" ─► Pedidos › Recebidos   │   "Contato" ─► perfil
Conta ─► Privacidade ─► "Aparecer na busca e nas sugestões" (chave)
```

## 3. Tela "Adicionar contato"

<img src="images/dsc02-empty-field-light.png" alt="Campo vazio" width="200"> <img src="images/dsc02-short-light.png" alt="Menos de 3 letras" width="200"> <img src="images/dsc02-short-dark.png" alt="Menos de 3 letras, escuro" width="200"> <img src="images/dsc02-loading-light.png" alt="Carregando" width="200">

- **Cabeçalho:** "Adicionar contato" (pilha, como hoje). A ilustração e o texto do topo saem: o campo fica logo abaixo do cabeçalho.
- **Campo (`SearchField`, variante `size="lg"`):** 48 de altura, `radius.pill`, fundo `surfaceVariant`, ícone `search-outline` 20. Placeholder e rótulo acessível: **"Nome ou e-mail"**. Foco: anel 2 `primary`. Botão "Limpar" (`close-circle` 20, área 48, rótulo "Limpar") quando há texto. Teclado: `default` (aceita "@"), `autoCapitalize="none"`, `autoCorrect={false}`. Retorno: "buscar"; no modo e-mail, "enviar" (dispara o pedido). Abre com o teclado (pelo "+"), como hoje.
- **Dica (`FieldHint`):** linha `bodySmall` `onSurfaceVariant` com `information-circle-outline` 20, abaixo do campo:
  - vazio → "Digite o nome de alguém ou o e-mail completo.";
  - 1 ou 2 letras → "Digite pelo menos 3 letras." (sem busca).
- **Busca:** a partir de 3 letras, a cada tecla, com no máximo 1 consulta ativa (a anterior é cancelada). **Carregando:** 3 linhas de skeleton (avatar + 1 barra + pílula), depois de `motion.skeletonDelayMs`; os resultados anteriores ficam até chegar o novo.

### Resultados (STEP-DSC-02)

<img src="images/dsc02-results-light.png" alt="Resultados com situação" width="200"> <img src="images/dsc02-results-dark.png" alt="Resultados, escuro" width="200"> <img src="images/dsc02-sending-light.png" alt="Enviando" width="200"> <img src="images/dsc02-sent-light.png" alt="Pedido enviado" width="200"> <img src="images/dsc02-more20-light.png" alt="Mais de 20" width="200">

**Linha (`PersonResultItem`, novo, base `ListItem`):** `Avatar md` de iniciais (cor pelo uid), nome em `title`, sem e-mail e **sem foto para ninguém**, nem para contatos (Q-UI7-3 = A). A situação aparece na linha de baixo ou na linha de ações (`actions` do `ListItem`, padrão de Recebidos e Enviados):

| Situação (BR-DSC-006) | Aparência | Toque |
|---|---|---|
| Enviar pedido | `Button tonal sm` "Enviar pedido" com `person-add-outline` | envia; o botão fica `isLoading` ("Enviando…"); depois, a linha muda para "Pedido enviado" |
| Pedido enviado | subtítulo com `time-outline` 16 + "Pedido enviado" (`onSurfaceVariant`) | nenhum (linha não tocável) |
| Responder pedido | `Button tonal sm` "Responder pedido" com `mail-outline` | Pedidos › Recebidos |
| Contato | subtítulo com `checkmark-circle-outline` 16 + "Contato"; chevron | a linha abre o perfil |

- Ordem alfabética. Eu e quem eu bloqueei não aparecem.
- **Mais de 20:** depois da 20ª linha, a dica "Mostrando os 20 primeiros. Digite mais letras para refinar.".
- **Sucesso do envio:** `Snackbar` de hoje, "Pedido enviado com sucesso! Aguarde até o usuário aceitar.", com a ação "Ver enviados". O campo **não** é limpo, para enviar a outra pessoa da mesma lista.
- **Falhas do envio por resultado** (`Snackbar`; a linha continua "Enviar pedido"):
  - "Não é possível enviar um pedido para esta pessoa agora." (a pessoa me bloqueou);
  - "Você tem muitos pedidos pendentes. Aguarde respostas ou cancele alguns.";
  - "Sem conexão com a internet." (com `cloud-offline-outline`);
  - demais falhas: a mensagem de hoje do pedido.

### Mesmo nome (S-DSC-3)

<img src="images/dsc02-same-name-light.png" alt="Duas pessoas com o mesmo nome" width="200"> <img src="images/dsc02-same-name-dark.png" alt="Mesmo nome, escuro" width="200">

As linhas ficam iguais, porque não há foto nem e-mail. A cor do avatar costuma diferir (vem do uid), mas **não** é usada como sinal. Quando há 2 ou mais resultados com o mesmo nome, aparece acima da lista uma nota (`InlineMessage` neutra: fundo `surfaceVariant`, `information-circle-outline`): **"Há mais de uma pessoa com este nome. Se não tiver certeza, use o e-mail."**. Nas sugestões, o motivo ("Está no grupo…") já ajuda a diferenciar. O leitor de tela lê a nota antes da lista.

### Estados vazios, erro, sem conexão e e-mail

<img src="images/dsc02-none-light.png" alt="Ninguém encontrado" width="200"> <img src="images/dsc02-none-dark.png" alt="Ninguém encontrado, escuro" width="200"> <img src="images/dsc02-error-light.png" alt="Erro" width="200"> <img src="images/dsc02-error-dark.png" alt="Erro, escuro" width="200"> <img src="images/dsc02-offline-light.png" alt="Sem conexão" width="200">

<img src="images/dsc02-email-light.png" alt="Modo e-mail" width="200"> <img src="images/dsc02-email-error-light.png" alt="Erro de e-mail" width="200"> <img src="images/dsc02-email-error-dark.png" alt="Erro de e-mail, escuro" width="200"> <img src="images/dsc02-limit-light.png" alt="Limite de 50" width="200"> <img src="images/dsc02-blocked-light.png" alt="Pessoa bloqueou" width="200">

| Estado | Aparência |
|---|---|
| Nenhum resultado | `EmptyState` compacto (círculo 72 `primaryContainer` com `search-outline`), título "Ninguém encontrado com esse nome." e texto "Só aparecem pessoas que escolheram aparecer na busca. Se souber o e-mail, digite o e-mail completo." |
| Sem conexão | `ConnectionBanner` no topo + `EmptyState` (`errorContainer`, `cloud-offline-outline`) "Sem conexão com a internet."; sugestões escondidas; o campo continua editável |
| Erro | `ErrorState` "Não foi possível buscar agora. Tente de novo." + "Tentar de novo" (`filled`, `refresh`) |
| Modo e-mail (texto com "@") | Os resultados saem. Abaixo do campo fica o botão `filled` largo "Enviar pedido" (`person-add-outline`), habilitado com e-mail válido. Erros da FR-REQ-001 na linha de dica, em `error`, com `alert-circle-outline`; o foco volta ao campo, como hoje. Sucesso: Snackbar de hoje e o campo é limpo (BR-REQ-006). |
| Atalho do chat (e-mail preenchido) | Abre direto no modo e-mail, com o foco do leitor de tela em "Enviar pedido" e volta ao chat no sucesso (sem mudança). |

### Enviados sem e-mail (BR-DSC-007)

<img src="images/dsc02-sent-list-light.png" alt="Enviados com pedido sem e-mail" width="200">

`SentRequestItem`: com `email` opcional, a linha mostra só o nome, sem subtítulo; sem nome, "Usuário". Rótulo: "Pedido para {nome}, {data}".

## 4. Sugestões (STEP-DSC-03)

<img src="images/dsc03-suggestions-light.png" alt="Sugestões" width="200"> <img src="images/dsc03-suggestions-dark.png" alt="Sugestões, escuro" width="200"> <img src="images/dsc03-dismissed-light.png" alt="Sugestão dispensada" width="200"> <img src="images/dsc03-dismissed-dark.png" alt="Sugestão dispensada, escuro" width="200">

<img src="images/dsc03-sent-light.png" alt="Pedido enviado pela sugestão" width="200"> <img src="images/dsc03-loading-light.png" alt="Sugestões carregando" width="200"> <img src="images/dsc03-offline-light.png" alt="Sem conexão, sem sugestões" width="200">

- **Onde:** só com o campo vazio, abaixo da dica e do convite. Rótulo de seção "Sugestões" (`caption` 600 maiúsculo `onSurfaceVariant`, `accessibilityRole="header"`), como os rótulos de `SettingsGroup`. Até 10 linhas. Sem sugestões, sem erro ou sem conexão: a seção **não aparece** (nem o rótulo).
- **Linha:** o mesmo `PersonResultItem`, com subtítulo do motivo: `people-outline` 16 + "Está no grupo {nome}" ou "Está em {n} grupos com você". Ações: `Button tonal sm` "Enviar pedido" e `Button text sm` "Dispensar".
- **Enviar pedido:** igual à busca. A linha fica com "Pedido enviado" e sem "Dispensar" até sair da tela; na próxima visita, a pessoa não aparece mais (BR-DSC-008).
- **Dispensar:** sem confirmação. A linha some (sem animação de altura; com "Reduzir movimento", também sem fade). Aparece o `Snackbar` "Sugestão dispensada." com "Desfazer" (Q-UI7-2 = A), que a devolve ao mesmo lugar. Sem conexão: Snackbar "Sem conexão com a internet." e a linha fica.
- **Carregando:** 2 linhas de skeleton sob o rótulo, depois do atraso padrão.

## 5. Privacidade e convite (STEP-DSC-01)

<img src="images/dsc01-privacy-off-light.png" alt="Chave desligada" width="200"> <img src="images/dsc01-privacy-off-dark.png" alt="Chave desligada, escuro" width="200"> <img src="images/dsc01-privacy-on-light.png" alt="Chave ligada" width="200"> <img src="images/dsc01-privacy-offline-light.png" alt="Sem conexão" width="200">

<img src="images/dsc01-invite-light.png" alt="Convite único" width="200"> <img src="images/dsc01-invite-dark.png" alt="Convite, escuro" width="200"> <img src="images/dsc01-invite-done-light.png" alt="Depois de Ligar" width="200"> <img src="images/dsc03-suggestions-invite-light.png" alt="Convite com sugestões" width="200">

- **Chave (`SettingsSwitchRow` com o prop novo `subtitle`):** em Conta → Privacidade, depois de "Compartilhar minhas visitas" e antes de "Usuários bloqueados". Ícone `search-outline`, título "Aparecer na busca e nas sugestões", subtítulo `bodySmall` `onSurfaceVariant` "Pessoas que não são seus contatos poderão ver seu nome e enviar pedidos.". Desligada por padrão. O rodapé do grupo não muda.
- **Mudança:** a chave muda só quando o servidor confirma; enquanto grava, fica desabilitada (padrão das outras chaves). Sem conexão: não muda e mostra o Snackbar "Sem conexão com a internet.". Falha: o padrão de erro das outras chaves.
- **Convite único (`NoticeBanner`, reuso do D18):** na primeira abertura de "Adicionar contato" com a chave desligada, entre a dica e as sugestões. Ícone `search-outline`, título "Quer que outras pessoas encontrem você pelo nome?", texto "Pessoas que não são seus contatos poderão ver seu nome e enviar pedidos.", ações "Ligar" e "Agora não".
  - **"Ligar":** liga a chave e o cartão some; aparece o `Snackbar` "Agora você aparece na busca e nas sugestões.".
  - **"Agora não":** o cartão some, sem mensagem.
  - **Quando conta como "já visto":** só depois de "Ligar" ou "Agora não" (Q-UI7-1 = A). Sair da tela sem tocar faz o convite voltar na próxima visita.
  - **Sem conexão em "Ligar":** o cartão fica e aparece "Sem conexão com a internet.".

## 6. Componentes

| Componente | Mudança | Variantes / props | Passo |
|---|---|---|---|
| `SettingsSwitchRow` | muda | `subtitle?` (texto `bodySmall` abaixo do título; linha cresce) | 01 |
| `NoticeBanner` | reuso | convite | 01 |
| `SearchField` | muda | `size="lg"` (48), `onClear`, `returnKeyType`, `keyboardType` | 02 |
| `FieldHint` | novo | `info` · `error` (ícone + texto `bodySmall`) | 02 |
| `PersonResultItem` | novo | situação `send` · `sending` · `sent` · `respond` · `contact`; `reason?`; `onDismiss?` | 02, 03 |
| `InlineMessage` | muda | `tone="neutral"` (fundo `surfaceVariant`, texto `onSurface`) para a nota de mesmo nome | 02 |
| `EmptyState` / `ErrorState` / `SkeletonList` | reuso | variante compacta (círculo 72) e linha `person` | 02 |
| `SentRequestItem` | muda | `email?` opcional | 02 |
| `Button`, `Avatar`, `ListItem`, `Snackbar`, `ConnectionBanner` | reuso | — | — |

## 7. Cores e contraste

Nenhum token novo. Pares usados (claro | escuro), todos AA:

| Par | Uso | Claro | Escuro |
|---|---|---|---|
| `onSurface` / `surface` | nomes | 17,12 | 14,67 |
| `onSurfaceVariant` / `surface` | dicas, motivo, "Pedido enviado", "Contato", rótulo "Sugestões" | 6,38 | 9,81 |
| `onSurface` / `surfaceVariant` | texto do campo e nota de mesmo nome | 14,67 | 11,52 |
| `onSurfaceVariant` / `surfaceVariant` | placeholder e ícones do campo | 5,47 | 7,70 |
| `primary` / `surfaceVariant` | anel de foco do campo (componente ≥ 3:1) | 5,31 | 5,97 |
| `onPrimaryContainer` / `primaryContainer` | botões `tonal`, texto do convite | 10,34 | 8,17 |
| `primary` / `primaryContainer` | "Ligar" e "Agora não" | 4,89 | 4,59 |
| `primary` / `surface` | "Dispensar" | 6,19 | 7,60 |
| `onPrimary` / `primary` | botão "Enviar pedido" do modo e-mail | 6,19 | 7,34 |
| `error` / `surface` | erro do e-mail | 5,80 | 10,03 |
| `inverseOnSurface` / `inverseSurface` | snackbars | 12,46 | 14,67 |

Situação e erro nunca dependem só de cor: cada um tem ícone e texto.

## 8. Tipografia, espaçamento, raio, elevação

Escala existente: nome `title`, situação e motivo `bodySmall`, rótulo de seção `caption` 600. Grade de 4: campo com padding `spacing.sm`/`spacing.md`; linhas com o padding do `ListItem`; ações com gap `spacing.sm`. Raio: campo e botões `radius.pill`, convite e nota `radius.md`. Elevação `level0`, exceto o Snackbar.

## 9. Textos exatos

| Onde | Texto |
|---|---|
| Campo | "Nome ou e-mail" · "Limpar" |
| Dicas | "Digite o nome de alguém ou o e-mail completo." · "Digite pelo menos 3 letras." · "Mostrando os 20 primeiros. Digite mais letras para refinar." |
| Situação | "Enviar pedido" · "Enviando…" (só leitor de tela e estado do botão) · "Pedido enviado" · "Responder pedido" · "Contato" |
| Mesmo nome | "Há mais de uma pessoa com este nome. Se não tiver certeza, use o e-mail." |
| Vazio | "Ninguém encontrado com esse nome." · "Só aparecem pessoas que escolheram aparecer na busca. Se souber o e-mail, digite o e-mail completo." |
| Erro / sem conexão | "Não foi possível buscar agora. Tente de novo." · "Tentar de novo" · "Sem conexão com a internet." |
| Envio | "Pedido enviado com sucesso! Aguarde até o usuário aceitar." · "Ver enviados" · "Não é possível enviar um pedido para esta pessoa agora." · "Você tem muitos pedidos pendentes. Aguarde respostas ou cancele alguns." |
| Sugestões | "Sugestões" · "Está no grupo {nome}" · "Está em {n} grupos com você" · "Dispensar" · "Sugestão dispensada." · "Desfazer" |
| Privacidade | "Aparecer na busca e nas sugestões" · "Pessoas que não são seus contatos poderão ver seu nome e enviar pedidos." |
| Convite | "Quer que outras pessoas encontrem você pelo nome?" · "Ligar" · "Agora não" · "Agora você aparece na busca e nas sugestões." |
| Leitor de tela | linha: "{nome}, contato" / "{nome}, pedido enviado" / "{nome}, pedido recebido" / "{nome}"; sugestão: "{nome}, {motivo}"; botões "Enviar pedido para {nome}", "Responder pedido de {nome}", "Dispensar sugestão de {nome}"; anúncio após a busca: "{n} pessoas encontradas" / "1 pessoa encontrada" / "Ninguém encontrado com esse nome." |

## 10. Acessibilidade

- **Toque:** campo, "Limpar" e botões `sm` (36 visíveis + `hitSlop` até 48, dentro da linha); linhas de 72 ou mais; chave de 48.
- **Fonte em 200%:** nome quebra em até 2 linhas; botões da linha de ações quebram para baixo; o subtítulo da chave quebra. `maxFontScale.default` no campo e nas linhas.
- **Leitor de tela:** resultados anunciados uma vez, educadamente, quando a busca termina (sem anunciar a cada tecla). O foco fica no campo. A nota de mesmo nome vem antes da lista. A mudança "Enviar pedido" → "Pedido enviado" é anunciada pelo Snackbar. O rótulo "Sugestões" é um cabeçalho.
- **Sem cor como único sinal:** cada situação tem ícone e texto. Os avatares iguais não são diferenciados por cor.
- **Movimento:** sem animação de altura; "Reduzir movimento" desliga o fade.

## 11. Decisões

| ID | Decisão | Por quê |
|---|---|---|
| D7-1 | Um campo só, no estilo busca, com o modo e-mail quando há "@" | Uma ação para os dois caminhos (Q-DSC-6); o "@" decide sem outra tela. |
| D7-2 | Situação na linha de ações, não à direita | Cabe em 200% e repete o padrão de Recebidos e Enviados. |
| D7-3 | Sem foto para ninguém nos resultados | Q-DSC-3 = A, e linhas uniformes não induzem a confiar na foto de um e não de outro (Q-UI7-3 = A). |
| D7-4 | Nota para nomes iguais, sem inventar diferença visual | Não há dado para diferenciar (S-DSC-3); o e-mail é a saída segura. |
| D7-5 | Convite como cartão na tela, não Alert | Não interrompe o teclado nem a busca; reusa o D18. |
| D7-6 | "Dispensar" sem confirmação, com "Desfazer" | É para sempre e sem tela para desfazer (BR-DSC-009); o Snackbar evita erro de toque. |
| D7-7 | Campo não é limpo depois de enviar pelo resultado | Permite enviar a mais de uma pessoa da mesma busca. |

## 12. Notas para desenvolvedores

- Sem tokens novos. Componentes novos em `src/components/contacts/` (`PersonResultItem`, `FieldHint`). `SearchField`, `SettingsSwitchRow`, `InlineMessage` e `SentRequestItem` com as mudanças do §6.
- `AddContactScreen` passa a ter três modos (vazio, nome, e-mail), decididos por uma função pura com testes (`"" → empty`; contém "@" → e-mail; < 3 caracteres → `short`; senão → `search`). O atalho do chat continua igual (`addContactEntry`).
- Busca: debounce curto (ex.: 150 ms), com a consulta anterior cancelada e o resultado da mais recente vencendo. A situação de cada resultado é calculada no app (contatos, pedidos e bloqueios que ele já assina).
- Textos do §9. Protótipo: `prototype/index.html?s=<id>&t=light|dark` (ids `dsc01-*`, `dsc02-*`, `dsc03-*`).

## 13. Perguntas para o dono

> **Respondidas em 2026-12-31** pelo dono ("sim, todas recomendadas"): **Q-UI7-1 = A, Q-UI7-2 = A, Q-UI7-3 = A**. Os textos da Q-UI7-2 estão sendo registrados no requisito pelo `business-analyst-senior`.

1. **Q-UI7-1 — Quando o convite conta como visto.** A) Só depois de "Ligar" ou "Agora não" (**recomendada**: quem saiu sem ler vê de novo). B) Assim que aparece.
2. **Q-UI7-2 — Textos novos de apoio (não estão no requisito):** a nota de mesmo nome, o texto de ajuda de "Ninguém encontrado", a dica do campo vazio, "Sugestão dispensada." com "Desfazer" e "Agora você aparece na busca e nas sugestões.". A) Aprovar todos (**recomendada**: explicam os limites da busca e protegem do toque errado em "Dispensar"). B) Tirar algum (dizer qual).
3. **Q-UI7-3 — Foto de quem já é contato nos resultados.** A) Iniciais para todos (**recomendada**: segue a Q-DSC-3 e mantém as linhas iguais). B) Foto para contatos.
