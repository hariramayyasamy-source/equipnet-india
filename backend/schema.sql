-- EquipNet India PostgreSQL Schema

CREATE TABLE IF NOT EXISTS equipment (
    id SERIAL PRIMARY KEY,
    asset_code VARCHAR(32) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(80) NOT NULL,
    site VARCHAR(100) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'Ready' CHECK (status IN ('Ready', 'Dispatched', 'Maintenance')),
    daily_ops_count INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS dispatch_logs (
    id SERIAL PRIMARY KEY,
    equipment_id INTEGER NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    action VARCHAR(32) NOT NULL,
    performed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexed SQL queries for low-latency dispatch & filtering
CREATE INDEX IF NOT EXISTS idx_equipment_status ON equipment (status);
CREATE INDEX IF NOT EXISTS idx_equipment_site ON equipment (site);
CREATE INDEX IF NOT EXISTS idx_equipment_status_site ON equipment (status, site);

INSERT INTO equipment (asset_code, name, category, site, status, daily_ops_count)
VALUES
    ('EQ-101', 'CNC Lathe Unit A', 'Machinery', 'Coimbatore', 'Ready', 142),
    ('EQ-102', 'Hydraulic Press H4', 'Heavy Press', 'Chennai', 'Dispatched', 165),
    ('EQ-103', 'Generator 125kVA', 'Power', 'Bengaluru', 'Ready', 118),
    ('EQ-104', 'Forklift X200', 'Logistics', 'Hosur', 'Maintenance', 93)
ON CONFLICT (asset_code) DO NOTHING;
