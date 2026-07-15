CREATE SCHEMA IF NOT EXISTS identity;
CREATE SCHEMA IF NOT EXISTS banking;
CREATE SCHEMA IF NOT EXISTS insights;
CREATE SCHEMA IF NOT EXISTS payments;
CREATE SCHEMA IF NOT EXISTS platform;
CREATE SCHEMA IF NOT EXISTS audit;

CREATE TYPE banking."ConnectionState" AS ENUM (
  'PENDING', 'ACTIVE_SYNCING', 'ACTIVE', 'DEGRADED', 'REAUTH_REQUIRED',
  'REVOKING', 'REVOKED', 'EXPIRED', 'QUARANTINED'
);

CREATE TYPE payments."PaymentState" AS ENUM (
  'DRAFT', 'PRESENTED', 'CHALLENGE_PENDING', 'AUTHORIZED', 'SUBMITTING',
  'SUBMISSION_UNKNOWN', 'ACCEPTED', 'SETTLED', 'FAILED', 'REVERSED', 'CANCELLED', 'EXPIRED'
);

CREATE TABLE identity.users (
  id UUID PRIMARY KEY,
  idp_subject TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL,
  locale TEXT NOT NULL,
  base_currency CHAR(3) NOT NULL CHECK (base_currency ~ '^[A-Z]{3}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE identity.devices (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES identity.users(id),
  credential_ref TEXT NOT NULL,
  public_key BYTEA,
  trust_state TEXT NOT NULL,
  last_seen_at TIMESTAMPTZ
);
CREATE INDEX devices_user_id_idx ON identity.devices(user_id);

CREATE TABLE banking.data_access_grants (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES identity.users(id),
  purpose TEXT NOT NULL,
  requested_scopes TEXT[] NOT NULL,
  status TEXT NOT NULL,
  accepted_policy_version TEXT NOT NULL,
  revoked_at TIMESTAMPTZ
);
CREATE INDEX data_access_grants_user_status_idx ON banking.data_access_grants(user_id, status);

CREATE TABLE banking.connections (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES identity.users(id),
  provider TEXT NOT NULL,
  state banking."ConnectionState" NOT NULL,
  data_access_grant_id UUID NOT NULL REFERENCES banking.data_access_grants(id),
  last_successful_sync_at TIMESTAMPTZ,
  stale_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX connections_user_state_idx ON banking.connections(user_id, state);

CREATE TABLE banking.provider_grants (
  id UUID PRIMARY KEY,
  connection_id UUID NOT NULL REFERENCES banking.connections(id),
  external_consent_id TEXT NOT NULL,
  granted_scopes TEXT[] NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  token_ciphertext_ref TEXT NOT NULL,
  key_version TEXT NOT NULL,
  revoked_at TIMESTAMPTZ,
  UNIQUE(connection_id, external_consent_id)
);

CREATE TABLE banking.accounts (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES identity.users(id),
  connection_id UUID NOT NULL REFERENCES banking.connections(id),
  provider_account_id TEXT NOT NULL,
  type TEXT NOT NULL,
  native_currency CHAR(3) NOT NULL CHECK (native_currency ~ '^[A-Z]{3}$'),
  masked_identifier TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(connection_id, provider_account_id)
);
CREATE INDEX accounts_user_status_idx ON banking.accounts(user_id, status);

CREATE TABLE banking.balance_snapshots (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES banking.accounts(id),
  amount_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  provider_as_of TIMESTAMPTZ NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  payload_hash TEXT NOT NULL,
  UNIQUE(account_id, provider_as_of, payload_hash)
);

CREATE TABLE banking.transactions (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES banking.accounts(id),
  provider_transaction_key TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0),
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'BOOKED', 'REVERSED', 'DELETED')),
  amount_minor BIGINT NOT NULL,
  currency CHAR(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  pending_at TIMESTAMPTZ,
  booked_at TIMESTAMPTZ,
  supersedes_id UUID REFERENCES banking.transactions(id),
  payload_hash TEXT NOT NULL,
  UNIQUE(account_id, provider_transaction_key, revision)
);
CREATE INDEX transactions_account_booked_idx ON banking.transactions(account_id, booked_at);

CREATE TABLE banking.fx_rates (
  id UUID PRIMARY KEY,
  base_currency CHAR(3) NOT NULL CHECK (base_currency ~ '^[A-Z]{3}$'),
  quote_currency CHAR(3) NOT NULL CHECK (quote_currency ~ '^[A-Z]{3}$'),
  rate_decimal NUMERIC(24, 12) NOT NULL CHECK (rate_decimal > 0),
  source TEXT NOT NULL,
  as_of TIMESTAMPTZ NOT NULL,
  retrieved_at TIMESTAMPTZ NOT NULL,
  version INTEGER NOT NULL CHECK (version > 0),
  UNIQUE(base_currency, quote_currency, source, as_of, version),
  CHECK (base_currency <> quote_currency)
);

CREATE TABLE insights.feature_snapshots (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES identity.users(id),
  coverage_start TIMESTAMPTZ NOT NULL,
  coverage_end TIMESTAMPTZ NOT NULL,
  freshness JSONB NOT NULL,
  missing_data JSONB NOT NULL,
  feature_version TEXT NOT NULL,
  evidence_refs JSONB NOT NULL,
  CHECK (coverage_end >= coverage_start)
);
CREATE INDEX feature_snapshots_user_version_idx ON insights.feature_snapshots(user_id, feature_version);

CREATE TABLE insights.insights (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES identity.users(id),
  type TEXT NOT NULL,
  rule_version TEXT NOT NULL,
  confidence NUMERIC(5, 4) NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
  status TEXT NOT NULL,
  evidence JSONB NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  CHECK (expires_at > generated_at)
);
CREATE INDEX insights_user_status_generated_idx ON insights.insights(user_id, status, generated_at);

CREATE TABLE payments.recipients (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES identity.users(id),
  provider TEXT NOT NULL,
  provider_recipient_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  masked_account TEXT NOT NULL,
  currency CHAR(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, provider, provider_recipient_id)
);
CREATE INDEX recipients_user_status_idx ON payments.recipients(user_id, status);

CREATE TABLE payments.payment_intents (
  id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES identity.users(id),
  version INTEGER NOT NULL CHECK (version > 0),
  source_account_id UUID NOT NULL REFERENCES banking.accounts(id),
  recipient_id UUID NOT NULL,
  amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
  currency CHAR(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  fee_minor BIGINT NOT NULL CHECK (fee_minor >= 0),
  state payments."PaymentState" NOT NULL,
  canonical_details JSONB NOT NULL,
  details_digest TEXT NOT NULL CHECK (details_digest ~ '^sha256:[0-9a-f]{64}$'),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY(id, version),
  FOREIGN KEY (recipient_id) REFERENCES payments.recipients(id)
);
CREATE INDEX payment_intents_user_state_idx ON payments.payment_intents(user_id, state);

CREATE TABLE payments.presentations (
  id UUID PRIMARY KEY,
  intent_id UUID NOT NULL,
  intent_version INTEGER NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('visual', 'voice', 'visual_and_voice')),
  payload_digest TEXT NOT NULL CHECK (payload_digest ~ '^sha256:[0-9a-f]{64}$'),
  presented_at TIMESTAMPTZ NOT NULL,
  locale TEXT NOT NULL,
  FOREIGN KEY (intent_id, intent_version) REFERENCES payments.payment_intents(id, version),
  UNIQUE(intent_id, intent_version, payload_digest)
);

CREATE TABLE payments.challenges (
  id UUID PRIMARY KEY,
  intent_id UUID NOT NULL,
  intent_version INTEGER NOT NULL,
  method TEXT NOT NULL CHECK (method IN ('webauthn', 'otp', 'bank_sca')),
  nonce_hash TEXT NOT NULL UNIQUE,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  expires_at TIMESTAMPTZ NOT NULL,
  result TEXT,
  provider_sca_ref TEXT,
  FOREIGN KEY (intent_id, intent_version) REFERENCES payments.payment_intents(id, version)
);
CREATE INDEX challenges_intent_version_idx ON payments.challenges(intent_id, intent_version);

CREATE TABLE payments.approval_artifacts (
  id UUID PRIMARY KEY,
  intent_id UUID NOT NULL,
  intent_version INTEGER NOT NULL,
  user_id UUID NOT NULL REFERENCES identity.users(id),
  device_or_session_ref TEXT NOT NULL,
  method TEXT NOT NULL CHECK (method IN ('webauthn', 'otp', 'bank_sca')),
  challenge_id UUID NOT NULL REFERENCES payments.challenges(id),
  nonce_hash TEXT NOT NULL UNIQUE,
  canonical_details_digest TEXT NOT NULL CHECK (canonical_details_digest ~ '^sha256:[0-9a-f]{64}$'),
  signature BYTEA NOT NULL,
  key_version TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  FOREIGN KEY (intent_id, intent_version) REFERENCES payments.payment_intents(id, version),
  UNIQUE(intent_id, intent_version),
  CHECK (expires_at > issued_at)
);

CREATE TABLE payments.submission_attempts (
  id UUID PRIMARY KEY,
  intent_id UUID NOT NULL,
  intent_version INTEGER NOT NULL,
  executor_fence BIGINT NOT NULL,
  provider_idempotency_key TEXT NOT NULL UNIQUE,
  request_digest TEXT NOT NULL CHECK (request_digest ~ '^sha256:[0-9a-f]{64}$'),
  started_at TIMESTAMPTZ NOT NULL,
  bytes_sent_at TIMESTAMPTZ,
  outcome TEXT,
  provider_ref TEXT,
  FOREIGN KEY (intent_id, intent_version) REFERENCES payments.payment_intents(id, version),
  UNIQUE(intent_id, intent_version)
);

CREATE TABLE platform.outbox_events (
  event_id UUID PRIMARY KEY,
  aggregate_type TEXT NOT NULL,
  aggregate_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  schema_version INTEGER NOT NULL CHECK (schema_version > 0),
  payload JSONB NOT NULL,
  status TEXT NOT NULL,
  lease_until TIMESTAMPTZ,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  occurred_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX outbox_claim_idx ON platform.outbox_events(status, lease_until, occurred_at);

CREATE TABLE audit.audit_events (
  id UUID PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  resource TEXT NOT NULL,
  outcome TEXT NOT NULL,
  correlation_id TEXT NOT NULL,
  metadata_hash TEXT NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX audit_events_occurred_idx ON audit.audit_events(occurred_at);

REVOKE UPDATE, DELETE ON audit.audit_events FROM PUBLIC;

CREATE FUNCTION audit.prevent_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit events are append-only';
END;
$$;

CREATE TRIGGER audit_events_append_only
BEFORE UPDATE OR DELETE ON audit.audit_events
FOR EACH ROW EXECUTE FUNCTION audit.prevent_mutation();
