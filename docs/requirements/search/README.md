# Busca em contatos e conversas

> Proposta aprovada: **#12**. Prefixo de IDs: `SRC`. Fase: **1**.
> Status: **pronto para design e desenvolvimento**.

## 1. Visão geral

**Problema.** Com muitos contatos ou conversas, não há como encontrar alguém rapidamente (lacuna G15).
**Objetivo.** Filtrar as abas Contatos e Conversas enquanto o usuário digita.
**Sucesso.** O resultado aparece em até 300 ms após cada tecla, em listas de até 1.000 itens.

## 2. Glossário

| Termo | Significado |
|---|---|
| Termo de busca | O texto digitado, sem espaços nas pontas. |
| Correspondência | O termo aparece em qualquer posição do campo pesquisado, sem diferenciar maiúsculas/minúsculas nem acentos. |

## 3. Usuários e permissões

O usuário busca apenas nas próprias listas.

## 4. Escopo

**Inclui:** campo de busca no topo das abas Contatos e Conversas.
**Fora do escopo:** busca no conteúdo das mensagens; busca de pessoas que não são contatos; busca na aba Pedidos.

## 5. Fluxos

1. O usuário toca no campo "Buscar" e digita.
2. A lista é filtrada a cada tecla.
3. O "x" do campo limpa a busca e mostra a lista completa.

## 6. Requisitos funcionais

**FR-SRC-001 — Buscar contatos** (BR-SRC-001)
- Dado os contatos "José Silva" e "Ana", quando digito "jose", então aparece só "José Silva".
- Dado que digito "@empresa.com", então aparecem os contatos cujo e-mail contém esse texto.
- Dado que nada corresponde, então vejo "Nenhum contato encontrado para "{termo}"."

**FR-SRC-002 — Buscar conversas** (BR-SRC-001)
- Dado que digito "reunião", então aparecem as conversas cujo nome ou última mensagem contém "reuniao" ou "reunião".
- Dado que nada corresponde, então vejo "Nenhuma conversa encontrada para "{termo}"."

**FR-SRC-003 — Limpar busca**
- Dado um termo digitado, quando toco no "x" ou apago todo o texto, então a lista completa volta, na ordem original.

## 7. Regras de negócio

- **BR-SRC-001.** Campos pesquisados: em Contatos, nome e e-mail; em Conversas, nome e a prévia exibida da última mensagem (o texto, ou o rótulo do app, como "Foto" ou "Mensagem apagada"). A comparação ignora maiúsculas, minúsculas e acentos ("JOSÉ" = "jose").
- **BR-SRC-002.** Um termo vazio ou só com espaços equivale a não ter busca.
- **BR-SRC-003.** O resultado mantém a ordem da lista original: alfabética em Contatos e por data em Conversas.
- **BR-SRC-004.** A busca é local, sobre os dados já carregados, e funciona sem internet.

## 8. Dados

Nenhuma mudança no banco.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Nova mensagem chega durante a busca | A lista filtrada é atualizada em tempo real. |
| Trocar de aba | O termo de cada aba é mantido até sair da Home. |

## 10. Integrações

Nenhuma.

## 11. Requisitos não funcionais

- O campo tem o rótulo acessível "Buscar contatos" ou "Buscar conversas".

## 12. Suposições

- S-SRC-1 (confirmada): a busca não inclui o conteúdo das mensagens.

## 13. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #12 aprovada. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q16 = A: S-SRC-1 confirmada. Documento pronto. |
| 2026-12-10 | Revisão do modelo de dados: BA-5 confirmado: a busca usa a prévia exibida, porque os rótulos não ficam no banco. |

## 14. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
