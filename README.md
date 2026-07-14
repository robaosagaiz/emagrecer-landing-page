# Landing Consulta Integrada Chamon

Redesign premium da landing `emagrecer.chamon.cloud`, desenvolvido em branch isolada para revisão antes de qualquer publicação.

## Rodar localmente

```bash
npm install
npm run dev
```

Build e regressão de tracking:

```bash
npm run check
```

A auditoria local das conversas de demonstração fica disponível em:

```text
http://localhost:5173/?auditoria=1
```

Ela existe apenas no modo de desenvolvimento. O painel real precisa ler as conversas do backend protegido.

## Integração

Copie `.env.example` para `.env.local` e configure `VITE_CRM_LEAD_ENDPOINT` com o webhook próprio do chat do site. Não apontar o frontend para o webhook da Evolution/WhatsApp.

Detalhes do schema, tracking e critérios de aceite: [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md).
