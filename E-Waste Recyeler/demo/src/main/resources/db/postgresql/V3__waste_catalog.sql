CREATE TABLE IF NOT EXISTS waste_categories (
    key VARCHAR(100) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    hazardous BOOLEAN NOT NULL,
    danger_details TEXT NOT NULL,
    components JSONB NOT NULL DEFAULT '[]'::jsonb,
    safe_handling TEXT NOT NULL,
    recycling_steps TEXT NOT NULL,
    source TEXT NOT NULL,
    review_status VARCHAR(50) NOT NULL,
    aliases JSONB NOT NULL DEFAULT '[]'::jsonb,
    catalog_version VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_waste_categories_components_array
        CHECK (jsonb_typeof(components) = 'array'),
    CONSTRAINT ck_waste_categories_aliases_array
        CHECK (jsonb_typeof(aliases) = 'array')
);

CREATE INDEX IF NOT EXISTS idx_waste_categories_review_status
    ON waste_categories(review_status);
