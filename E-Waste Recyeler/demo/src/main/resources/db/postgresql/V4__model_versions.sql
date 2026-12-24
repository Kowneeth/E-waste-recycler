CREATE TABLE IF NOT EXISTS model_versions (
    id BIGSERIAL PRIMARY KEY,
    version VARCHAR(100) NOT NULL UNIQUE,
    labels JSONB NOT NULL DEFAULT '[]'::jsonb,
    input_size INTEGER NOT NULL CHECK (input_size > 0),
    confidence_threshold NUMERIC(5,4) NOT NULL
        CHECK (confidence_threshold >= 0 AND confidence_threshold <= 1),
    threshold_status VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL,
    sha256 JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_model_versions_labels_array
        CHECK (jsonb_typeof(labels) = 'array'),
    CONSTRAINT ck_model_versions_sha256_object
        CHECK (jsonb_typeof(sha256) = 'object')
);
