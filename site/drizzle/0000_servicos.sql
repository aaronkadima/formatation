CREATE TABLE IF NOT EXISTS config_pagamento (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  beneficiario TEXT NOT NULL,
  chave TEXT NOT NULL,
  atualizado INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS pedidos (
  id TEXT PRIMARY KEY,
  cliente TEXT NOT NULL,
  email TEXT NOT NULL,
  etapa TEXT NOT NULL CHECK (etapa IN ('triagem','recusado','proposta','cancelado','pagamento','comprovante','corrigir','liberado','recebido','elaboracao','conferencia','entregue')),
  versao INTEGER NOT NULL DEFAULT 1,
  codigo TEXT UNIQUE,
  transacao TEXT UNIQUE,
  dados TEXT NOT NULL,
  atualizado INTEGER NOT NULL,
  criado INTEGER NOT NULL,
  CHECK ((etapa IN ('liberado','recebido','elaboracao','conferencia','entregue')) = (codigo IS NOT NULL AND transacao IS NOT NULL))
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS pedidos_cliente ON pedidos(cliente,atualizado);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS pedidos_etapa ON pedidos(etapa,atualizado);
