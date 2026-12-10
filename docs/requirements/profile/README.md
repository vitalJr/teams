# Perfil: editar nome e foto

> Proposta aprovada: **#10**. Prefixo de IDs: `PRF`. Fase: **2**.
> Status: **pronto para design e desenvolvimento** (Q22 = B: foto compacta no banco).
> **Restrição (Q2 = B):** sem Firebase Storage (exige o plano Blaze) e sem Cloud Functions. Só o app + as Security Rules.

## 1. Visão geral

**Problema.** Não dá para mudar o nome nem ter foto, e o nome é copiado em várias listas (lacunas G11 e G16).
**Objetivo.** O usuário edita o nome e uma foto compacta, e os contatos veem a versão atual.
**Sucesso.** Os contatos veem a alteração em até 5 s, se estiverem online.

## 2. Glossário

| Termo | Significado |
|---|---|
| Perfil público | Nome e foto que os contatos podem ver: `publicProfiles/{uid}`. |
| Foto compacta | Imagem quadrada de 128×128 px em JPEG, guardada como texto (base64) no próprio banco, com no máximo 15 KB. |

## 3. Usuários e permissões

- Só o dono altera o próprio perfil.
- Podem ler o perfil público (nome e foto): os contatos e quem tem pedido pendente com o usuário, nos dois sentidos (BR-PRF-005).
- Membros de grupos em comum que **não** são contatos veem só o nome, copiado na participação do grupo, e o avatar de iniciais (BR-PRF-006).

## 4. Escopo

**Inclui:** editar o nome; foto compacta; ver o perfil de um contato.
**Fora do escopo:** foto em alta resolução; status ou recado; troca de e-mail.

## 5. Fluxos

1. Minha conta → Editar perfil.
2. Alterar o nome e/ou tocar no avatar e escolher "Tirar foto", "Escolher da galeria" ou "Remover foto".
3. Recortar a foto em quadrado; o app reduz para 128 px.
4. Tocar em "Salvar". Aparece "Perfil atualizado."

## 6. Requisitos funcionais

**FR-PRF-001 — Editar nome** (BR-PRF-001, BR-PRF-003)
- Dado um nome válido (1 a 60 caracteres), quando salvo, então vejo "Perfil atualizado." e os contatos passam a ver o novo nome nas listas e no chat.
- Dado um nome inválido, então vejo a mensagem de validação e nada é salvo.
- Dado que não alterei nada, então o botão "Salvar" fica desabilitado.

**FR-PRF-002 — Foto compacta** (BR-PRF-002, BR-PRF-004)
- Dado que escolho uma foto, quando salvo, então ela aparece no meu avatar e no dos meus contatos.
- Dado que, mesmo depois de reduzida, a foto passa de 15 KB, então o app reduz a qualidade automaticamente. Se ainda passar, vejo "Não foi possível usar esta imagem. Escolha outra."
- Dado que não dei permissão de câmera ou galeria, então vejo a explicação e o botão "Abrir ajustes".
- Dado que removo a foto, então o avatar volta às iniciais (BR-DSG-001).
- Dado que a gravação falha, então vejo "Não foi possível salvar a foto. Tente novamente." e a foto anterior é mantida.

**FR-PRF-003 — Ver perfil de um contato**
- Dado um contato, quando toco no avatar ou no nome no cabeçalho do chat, então vejo o avatar ampliado, o nome, o e-mail e as ações "Remover contato" e "Bloquear".

## 7. Regras de negócio

- **BR-PRF-001.** O nome tem de 1 a 60 caracteres, sem espaços nas pontas (regras do cadastro).
- **BR-PRF-002.** A foto compacta tem 128×128 px, em JPEG, com no máximo 15 KB depois da compressão. Ela é guardada como texto iniciado por `data:image/jpeg;base64,`, e as regras rejeitam textos fora desse formato ou acima de 20.000 caracteres.
- **BR-PRF-003.** Nome e foto passam a ser lidos de `publicProfiles/{uid}` em todas as telas, e não mais das cópias. As cópias antigas de `name` em contatos, pedidos e conversas ficam apenas como reserva, caso o perfil público não carregue.
- **BR-PRF-005.** Ao remover um contato, cada um deixa de ler o perfil público do outro. A conversa somente leitura mostra o nome guardado no resumo da conversa e o avatar de iniciais. Exemplo: Ana remove Bruno → no chat antigo, Ana vê "Bruno" (nome da época) com iniciais "B", sem foto.
- **BR-PRF-006.** Em grupos, o nome de cada membro também fica copiado na participação do grupo (`chatMembers/{g}/{uid}/name`). A cópia é atualizada pelo próprio membro, na mesma operação em que ele edita o nome. A foto só aparece para quem é contato; os demais membros veem as iniciais.
- **BR-PRF-004.** Só o dono grava o próprio perfil público (garantido pelas regras).

## 8. Dados

| Caminho | Campos |
|---|---|
| `publicProfiles/{uid}` (novo) | `name` (1–60), `photo` (texto base64, opcional, ≤ 20.000 caracteres), `updatedAt`. Lido pelas pessoas da seção 3. |

**Riscos aceitos da foto no banco:**
- Cada abertura de lista baixa as fotos (cerca de 15 KB × número de contatos). No plano Spark (10 GB/mês de download), isso é suficiente para um portfólio.
- As regras validam o formato e o tamanho, mas não conseguem garantir que o conteúdo é de fato uma imagem.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Perfil público não carrega | Usa o nome copiado (BR-PRF-003) e as iniciais. |
| Exclusão de conta | O perfil público é apagado ([`account-deletion`](../account-deletion/README.md)). |
| Nome igual ao de outro usuário | Permitido. |

## 10. Integrações

`expo-image-picker` e `expo-image-manipulator` (compatíveis com o Expo Go). Realtime Database. Custo zero.

## 11. Requisitos não funcionais

- Os textos das permissões de câmera e galeria são em pt-BR.
- Testes de regras: outro usuário não altera meu perfil; foto acima do limite ou fora do formato é rejeitada; quem não é contato não lê.

## 12. Suposições

- S-PRF-1 (substituída): foto compacta de 128 px e até 15 KB (antes, 10 MB com Storage).

## 13. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #10 aprovada. |
| 2026-12-10 | Q2 = B: sem Storage. A foto passa a ser opcional e compacta (Q22). O nome é lido de `publicProfiles`, sem propagação por servidor. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q22 = B (foto compacta de 128 px no banco); S-PRF-1 confirmada. Documento pronto. |
| 2026-12-10 | Revisão do modelo de dados: BA-1 = A (nome do membro copiado em `chatMembers`; foto só para contatos), BA-14 confirmado (sem acesso ao perfil público após remoção). Novas BR-PRF-005 e BR-PRF-006. |

## 14. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
