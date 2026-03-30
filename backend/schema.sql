-- Vault: durable context items
CREATE TABLE IF NOT EXISTS vault_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category        TEXT NOT NULL CHECK (category IN (
                        'goal','preference','constraint','project',
                        'decision','note','reference')),
    title           TEXT NOT NULL,
    body            TEXT NOT NULL,
    importance      TEXT NOT NULL DEFAULT 'normal' CHECK (importance IN ('critical','high','normal')),
    archived        BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Mocho: structured state entries
CREATE TABLE IF NOT EXISTS state_entries (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category        TEXT NOT NULL CHECK (category IN (
                        'priority','project','constraint','assumption',
                        'open-question','preference')),
    title           TEXT NOT NULL,
    detail          TEXT NOT NULL,
    confidence      TEXT NOT NULL DEFAULT 'medium' CHECK (confidence IN ('high','medium','low')),
    source          TEXT NOT NULL DEFAULT 'user' CHECK (source IN ('user','inferred')),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- State changes: audit trail + review queue
CREATE TABLE IF NOT EXISTS state_changes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    change_type     TEXT NOT NULL CHECK (change_type IN ('added','updated','removed')),
    entry_title     TEXT NOT NULL,
    description     TEXT NOT NULL,
    target_table    TEXT,
    target_id       UUID,
    payload         JSONB,
    accepted        BOOLEAN,
    session_id      UUID,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    reviewed_at     TIMESTAMPTZ,
    applied_at      TIMESTAMPTZ,
    rollback_payload JSONB
);

-- Recommendations: bounded action proposals
CREATE TABLE IF NOT EXISTS recommendations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    action          TEXT NOT NULL,
    rationale       TEXT NOT NULL,
    uncertainty     TEXT,
    relevance       TEXT NOT NULL DEFAULT 'high' CHECK (relevance IN ('high','medium')),
    status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
                        'pending','accepted','rejected','irrelevant')),
    session_id      UUID,
    context_refs    JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Sessions: conversation history (schema only, no endpoints in Phase 1)
CREATE TABLE IF NOT EXISTS sessions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           TEXT,
    started_at      TIMESTAMPTZ DEFAULT NOW(),
    committed_at    TIMESTAMPTZ,
    summary         TEXT,
    context_used    JSONB,
    status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','committed','archived'))
);

-- Session messages
CREATE TABLE IF NOT EXISTS session_messages (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id      UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    role            TEXT NOT NULL CHECK (role IN ('user','assistant','system')),
    content         TEXT NOT NULL,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_vault_category ON vault_items(category) WHERE NOT archived;
CREATE INDEX IF NOT EXISTS idx_vault_active ON vault_items(archived, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_state_category ON state_entries(category);
CREATE INDEX IF NOT EXISTS idx_changes_pending ON state_changes(accepted) WHERE accepted IS NULL;
CREATE INDEX IF NOT EXISTS idx_recs_pending ON recommendations(status) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_session_messages ON session_messages(session_id, created_at);
CREATE INDEX IF NOT EXISTS idx_sessions_status_started ON sessions(status, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_changes_session_id ON state_changes(session_id);
