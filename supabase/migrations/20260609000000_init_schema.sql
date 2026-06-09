-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Create Locations Table
CREATE TABLE IF NOT EXISTS locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL CONSTRAINT chk_category CHECK (category IN ('place', 'hotel', 'restaurant')),
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    region VARCHAR(100) NOT NULL, -- e.g., 'Kathmandu', 'Pokhara', 'Solukhumbu', etc.
    price_tier VARCHAR(3) NOT NULL CONSTRAINT chk_price_tier CHECK (price_tier IN ('$', '$$', '$$$')),
    target_audience VARCHAR(20) NOT NULL CONSTRAINT chk_target_audience CHECK (target_audience IN ('local', 'tourist', 'both')),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 2. Create Itineraries Table
CREATE TABLE IF NOT EXISTS itineraries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    duration_days INTEGER NOT NULL CHECK (duration_days > 0),
    budget_category VARCHAR(20) NOT NULL CONSTRAINT chk_budget CHECK (budget_category IN ('budget', 'mid-range', 'luxury')),
    created_by VARCHAR(255) DEFAULT 'system' NOT NULL,
    target_audience VARCHAR(20) NOT NULL CONSTRAINT chk_itinerary_audience CHECK (target_audience IN ('local', 'tourist', 'both')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 3. Create Itinerary Steps Table
CREATE TABLE IF NOT EXISTS itinerary_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    itinerary_id UUID NOT NULL REFERENCES itineraries(id) ON DELETE CASCADE,
    day_number INTEGER NOT NULL CHECK (day_number > 0),
    sequence_number INTEGER NOT NULL CHECK (sequence_number > 0),
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    UNIQUE (itinerary_id, day_number, sequence_number)
);

-- --- High-Performance Indexes ---

-- B-tree indexes for fast filtering and joins
CREATE INDEX IF NOT EXISTS idx_locations_category ON locations(category);
CREATE INDEX IF NOT EXISTS idx_locations_price_tier ON locations(price_tier);
CREATE INDEX IF NOT EXISTS idx_locations_target_audience ON locations(target_audience);
CREATE INDEX IF NOT EXISTS idx_locations_region ON locations(region);

-- GIN index for deep querying inside the metadata JSONB column
CREATE INDEX IF NOT EXISTS idx_locations_metadata_gin ON locations USING gin (metadata);

-- Composite Spatial-Index for geospatial performance (coordinate-based proximity)
CREATE INDEX IF NOT EXISTS idx_locations_lat_lng ON locations (latitude, longitude);

-- Itineraries indexes
CREATE INDEX IF NOT EXISTS idx_itineraries_audience ON itineraries(target_audience);
CREATE INDEX IF NOT EXISTS idx_itineraries_budget ON itineraries(budget_category);

-- Itinerary Steps index for rapid chronological route rendering
CREATE INDEX IF NOT EXISTS idx_itinerary_steps_route ON itinerary_steps(itinerary_id, day_number, sequence_number);
