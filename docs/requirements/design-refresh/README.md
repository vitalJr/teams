# Renovação de design: requisitos de negócio

> Proposta aprovada: **#11**, junto com as 14 propostas do `ui-designer-senior`, todas aprovadas. Prefixo de IDs: `DSG`. Fase: **1** (pode começar já).
> Status: **pronto**. As decisões visuais (marca, cor roxa, logo, tema escuro, tipografia, ícones) foram **delegadas pelo usuário ao `ui-designer-senior`** e não são definidas aqui.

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

## 13. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #11 e as 14 propostas de design aprovadas. As decisões de marca, cor, logo e tema escuro foram delegadas ao `ui-designer-senior` (antiga Q10, encerrada). |
| 2026-12-10 | Respostas finais ("confirmo tudo"): S-DSG-1 confirmada; foto de perfil compacta aprovada (Q22 = B). Documento pronto. |
| 2026-12-10 | Questões do design (rodada 1): avatar de grupo com iniciais, sem foto (BR-DSG-005). |

## 14. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
