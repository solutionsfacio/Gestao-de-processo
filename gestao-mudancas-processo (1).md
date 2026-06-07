# Gestão de Mudanças de Processo
**Documento de Projeto**
Versão 1.0 · Junho de 2026

---

## 1. Contexto e Problema

Atualmente, a atualização de documentação de processos acontece de forma descentralizada e sem controle formal. Não existe um fluxo definido para submissão, revisão e aprovação de mudanças, o que gera os seguintes problemas:

- **Ausência de rastreabilidade** — não há registro de quem aprovou uma mudança, quando ou por quê.
- **Falta de histórico de versões** — é impossível saber qual era a versão anterior de um processo após uma atualização.
- **Comunicação informal** — aprovações acontecem via Slack ou e-mail sem um fluxo padronizado, ficando perdidas no histórico de conversas.
- **Risco operacional** — mudanças podem chegar à operação sem a devida validação de todas as partes envolvidas.
- **Sem controle de quórum** — não existe definição de quantas aprovações são necessárias para uma mudança ser considerada válida.

---

## 2. Objetivo

Criar um sistema de gestão de mudanças de processo que:

1. Centralize a submissão, revisão e aprovação de atualizações de processos.
2. Garanta rastreabilidade completa — quem submeteu, quem aprovou, quando e com qual justificativa.
3. Suporte múltiplos aprovadores com regras de quórum configuráveis.
4. Notifique automaticamente as partes envolvidas via e-mail e Slack.
5. Permita que líderes e partes interessadas acompanhem como observadores sem bloquear o fluxo.
6. Comunique a operação de forma padronizada após a aprovação.

---

## 3. Escopo

### 3.1 Incluído nesta fase

- Sistema de submissão de propostas com campos estruturados (como era / como ficará / justificativa).
- Pipeline de status: **Rascunho → Em revisão → Ajuste solicitado → Aprovado / Rejeitado**.
- Suporte a múltiplos aprovadores por proposta, com votação individual.
- Regras de quórum configuráveis (todos, maioria simples ou basta um).
- Perfil de **Observadores / Consenso** — notificados mas sem poder de veto.
- Notificações automáticas por e-mail via EmailJS.
- Notificações no Slack via Incoming Webhook.
- Checklist de validação por proposta.
- Controle de versão por processo (v1.0, v1.1, v2.0...).
- Histórico de processos aprovados acessível à operação.
- Interface web standalone em HTML (sem necessidade de servidor).

### 3.2 Fora do escopo desta fase

- Integração com sistemas de documentação externos (Confluence, SharePoint).
- Autenticação e controle de acesso por login.
- Armazenamento em banco de dados (dados ficam em memória na sessão atual).
- App mobile nativo.

---

## 4. Fluxo do Processo

```
Solicitante cria proposta
        │
        ▼
  [RASCUNHO]
  Preenche: título, área, versão,
  como era, como ficará, justificativa,
  aprovadores e observadores
        │
        │  Envia para revisão
        ▼
  [EM REVISÃO]
  Aprovadores são notificados
  por e-mail e/ou Slack
        │
        ├─── Aprovador solicita ajuste ──► [AJUSTE SOLICITADO]
        │                                          │
        │                              Solicitante corrige
        │                              e resubmete ──────►(volta para Em revisão)
        │
        ├─── Aprovador rejeita ──────────────► [REJEITADO]
        │                                     Solicitante pode
        │                                     resubmeter com ajustes
        │
        └─── Quórum atingido ────────────────► [APROVADO]
                                               Operação é comunicada
                                               via e-mail e Slack
```

---

## 5. Perfis de Usuário

| Perfil | Responsabilidade | Pode votar? | Bloqueia o fluxo? |
|---|---|---|---|
| **Solicitante** | Cria e submete a proposta de mudança | Não | — |
| **Aprovador** | Revisa e vota (aprovar ou rejeitar) | Sim | Sim |
| **Observador** | Acompanha e pode comentar | Não | Não |

---

## 6. Regras de Quórum

A regra de aprovação é configurável no sistema e se aplica globalmente:

| Regra | Comportamento |
|---|---|
| **Todos devem aprovar** | Qualquer rejeição encerra o processo como Rejeitado. Todos precisam votar Aprovado. |
| **Maioria simples** | Mais da metade dos aprovadores precisam votar Aprovado. Uma rejeição da maioria Rejeita. |
| **Basta um aprovar** | O primeiro voto de aprovação encerra o processo como Aprovado. |

---

## 7. Campos de uma Proposta

| Campo | Tipo | Obrigatório | Preenchido por |
|---|---|---|---|
| Título da mudança | Texto | Sim | Solicitante |
| Área / Setor | Seleção | Sim | Solicitante |
| Versão | Texto | Não | Solicitante |
| Solicitante | Pessoa | Sim | Solicitante |
| Aprovadores | Múltiplas pessoas | Sim | Solicitante |
| Observadores | Múltiplas pessoas | Não | Solicitante |
| Como era (situação atual) | Texto longo | Não | Solicitante |
| Como ficará (proposta) | Texto longo | Não | Solicitante |
| Justificativa | Texto longo | Não | Solicitante |
| Checklist de validação | 4 itens | Não | Aprovador |
| Data de submissão | Data automática | — | Sistema |

---

## 8. Notificações

### 8.1 E-mail automático (EmailJS)

Disparado automaticamente nos seguintes eventos:

| Evento | Destinatário |
|---|---|
| Proposta enviada para revisão | Todos os aprovadores |
| Voto registrado por um aprovador | Solicitante |
| Processo aprovado (quórum atingido) | Solicitante + Observadores |
| Processo rejeitado | Solicitante + Observadores |
| Lembrete de voto pendente | Aprovadores que ainda não votaram |
| Notificação de acompanhamento | Observadores |

**Configuração necessária:**
1. Criar conta gratuita em [emailjs.com](https://www.emailjs.com)
2. Conectar serviço de e-mail (Gmail ou Outlook)
3. Criar template com variáveis: `{{to_email}}`, `{{to_name}}`, `{{subject}}`, `{{message}}`
4. Inserir Service ID, Template ID e Public Key no sistema

> Plano gratuito: até 200 e-mails/mês. Plano pago a partir de US$15/mês para volumes maiores.

### 8.2 Slack (Incoming Webhook)

Mensagem formatada enviada ao canal configurado quando um processo é aprovado, contendo:
- Nome do processo e área
- Versão
- Quem aprovou
- Descrição de como o processo ficou

**Configuração necessária:**
1. Acessar [api.slack.com/apps](https://api.slack.com/apps)
2. Criar um Slack App no workspace
3. Ativar Incoming Webhooks e copiar a URL do canal desejado
4. Colar a URL no sistema na aba Integrações

> **Nota técnica:** navegadores bloqueiam chamadas diretas ao Slack por CORS. Para produção, recomenda-se usar um proxy via Make, n8n ou função serverless (AWS Lambda, Vercel Functions).

---

## 9. Arquitetura Técnica

### Fase atual (MVP)

```
┌─────────────────────────────────┐
│        Interface HTML           │
│   (arquivo único standalone)    │
│                                 │
│  - Estado em memória (JS)       │
│  - EmailJS SDK (CDN)            │
│  - Slack Webhook (fetch)        │
└─────────────────────────────────┘
```

O sistema atual funciona como um arquivo HTML único, sem necessidade de servidor ou banco de dados. Ideal para validação do fluxo com a equipe antes de evoluir para uma solução com backend.

### Evolução recomendada (próxima fase)

```
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│   Frontend   │───►│   Backend    │───►│  Banco de    │
│   (React /   │    │  (Node.js /  │    │   Dados      │
│   Next.js)   │    │   Python)    │    │  (Postgres)  │
└──────────────┘    └──────┬───────┘    └──────────────┘
                           │
               ┌───────────┼───────────┐
               ▼           ▼           ▼
          ┌────────┐  ┌────────┐  ┌────────┐
          │ E-mail │  │ Slack  │  │  Auth  │
          │(SMTP / │  │  API   │  │ (SSO / │
          │SendGrid│  │        │  │ OAuth) │
          └────────┘  └────────┘  └────────┘
```

---

## 10. Roadmap

### Fase 1 — MVP ✅ Concluído
- [x] Interface HTML com pipeline de status
- [x] Múltiplos aprovadores com votação individual
- [x] Regras de quórum configuráveis
- [x] Perfil de observadores / consenso
- [x] Integração EmailJS para notificações automáticas
- [x] Integração Slack via Incoming Webhook
- [x] Checklist de validação por proposta
- [x] Controle de versão por processo
- [x] E-mails pré-formatados com mailto para fallback

### Fase 2 — Persistência e autenticação
- [ ] Backend com banco de dados (histórico permanente)
- [ ] Login com autenticação (Google SSO ou AD)
- [ ] Permissões por papel (solicitante / aprovador / operação)
- [ ] Histórico completo de votos e comentários por proposta

### Fase 3 — Integrações avançadas
- [ ] Integração nativa com Notion (publicar processo aprovado como página)
- [ ] Integração com Confluence ou SharePoint
- [ ] Relatórios e métricas (tempo médio de aprovação, processos por área)
- [ ] App mobile (PWA)

---

## 11. Benefícios Esperados

| Benefício | Impacto |
|---|---|
| Rastreabilidade completa | Todo aprovador, data e justificativa registrados por proposta |
| Redução de retrabalho | Ajustes solicitados antes de chegar à operação |
| Padronização da comunicação | Template único para comunicar mudanças ao time |
| Conformidade e auditoria | Histórico consultável de todas as mudanças |
| Agilidade | Aprovação paralela por múltiplos gestores sem reunião presencial |
| Visibilidade para líderes | Observadores acompanham sem travar o fluxo |

---

## 12. Partes Envolvidas

| Papel | Responsabilidade |
|---|---|
| Equipe de processos / operações | Submete as propostas de mudança |
| Gerentes e supervisores | Aprovam, rejeitam ou solicitam ajustes |
| Liderança | Acompanha como observadores |
| TI (evolução) | Suporte para hospedagem e integração na próxima fase |

---

## 13. Próximos Passos Imediatos

1. **Validar o fluxo** com a equipe usando o MVP (arquivo HTML) antes de qualquer investimento em infraestrutura.
2. **Cadastrar aprovadores e solicitantes** na aba Pessoas do sistema.
3. **Configurar EmailJS** para ativar notificações automáticas (30 min de configuração).
4. **Configurar Slack Webhook** para comunicação do canal da operação.
5. **Definir a regra de quórum** que melhor se aplica à realidade da equipe.
6. **Mapear os primeiros processos** a serem submetidos pelo novo fluxo.

---

*Documento elaborado em junho de 2026.*
