-- ============================================================================
-- Quran Bytes — Personal Dua & Zikr Reading Tracker Database Schema (PostgreSQL)
-- Deploy this migration on the external backend (quran-api.codevstudio.in).
-- All timestamps are stored in UTC (TIMESTAMPTZ).
-- Ownership is ALWAYS derived from the authenticated JWT user id on the server.
-- ============================================================================

CREATE TYPE reading_content_type AS ENUM ('dua', 'zikr');
CREATE TYPE reading_session_status AS ENUM ('in_progress', 'completed', 'abandoned');

CREATE TABLE IF NOT EXISTS reading_sessions (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content_id        VARCHAR(128) NOT NULL,
    content_title     VARCHAR(255) NOT NULL,
    content_category  VARCHAR(128) NOT NULL DEFAULT '',
    content_type      reading_content_type NOT NULL,
    started_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at      TIMESTAMPTZ,
    duration_seconds  INTEGER NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
    status            reading_session_status NOT NULL DEFAULT 'in_progress',
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_completed_timestamp
        CHECK (status <> 'completed' OR completed_at IS NOT NULL)
);

-- Performance indexes for per-user history, calendar, and active-session lookup
CREATE INDEX IF NOT EXISTS idx_reading_sessions_user_status
    ON reading_sessions (user_id, status);

CREATE INDEX IF NOT EXISTS idx_reading_sessions_user_completed_at
    ON reading_sessions (user_id, completed_at DESC)
    WHERE status = 'completed';

CREATE INDEX IF NOT EXISTS idx_reading_sessions_user_type_completed
    ON reading_sessions (user_id, content_type, completed_at DESC)
    WHERE status = 'completed';

CREATE INDEX IF NOT EXISTS idx_reading_sessions_user_active_content
    ON reading_sessions (user_id, content_id, content_type)
    WHERE status = 'in_progress';

-- Enforce at most ONE active in-progress session per user + content item
CREATE UNIQUE INDEX IF NOT EXISTS uq_reading_sessions_active_item
    ON reading_sessions (user_id, content_type, content_id)
    WHERE status = 'in_progress';

-- Automatic updated_at trigger
CREATE OR REPLACE FUNCTION set_reading_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_reading_sessions_updated_at ON reading_sessions;
CREATE TRIGGER trg_reading_sessions_updated_at
    BEFORE UPDATE ON reading_sessions
    FOR EACH ROW
    EXECUTE FUNCTION set_reading_sessions_updated_at();

-- Row-Level Security (RLS) so users can only ever access their own records
ALTER TABLE reading_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY reading_sessions_select_own
    ON reading_sessions FOR SELECT
    USING (user_id = current_setting('app.current_user_id', true)::uuid);

CREATE POLICY reading_sessions_insert_own
    ON reading_sessions FOR INSERT
    WITH CHECK (user_id = current_setting('app.current_user_id', true)::uuid);

CREATE POLICY reading_sessions_update_own
    ON reading_sessions FOR UPDATE
    USING (user_id = current_setting('app.current_user_id', true)::uuid)
    WITH CHECK (user_id = current_setting('app.current_user_id', true)::uuid);

CREATE POLICY reading_sessions_delete_own
    ON reading_sessions FOR DELETE
    USING (user_id = current_setting('app.current_user_id', true)::uuid);
