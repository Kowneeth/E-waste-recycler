CREATE TABLE IF NOT EXISTS scans (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
    item_name VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL,
    "timestamp" VARCHAR(255) NOT NULL,
    scanned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_scans_category CHECK (category IN ('Hazardous', 'Safe'))
);

CREATE INDEX IF NOT EXISTS idx_scans_user_id ON scans(user_id);
CREATE INDEX IF NOT EXISTS idx_scans_scanned_at ON scans(scanned_at DESC);
CREATE INDEX IF NOT EXISTS idx_scans_item_name ON scans(item_name);

CREATE OR REPLACE FUNCTION sync_scans_scanned_at()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW."timestamp" IS NOT NULL THEN
        NEW.scanned_at := (
            to_timestamp(NEW."timestamp", 'YYYY-MM-DD HH24:MI')
            AT TIME ZONE 'UTC'
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_scans_sync_scanned_at
BEFORE INSERT OR UPDATE OF "timestamp" ON scans
FOR EACH ROW EXECUTE FUNCTION sync_scans_scanned_at();
