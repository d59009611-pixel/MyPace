/*
# Create places, reviews, and favorites tables

1. New Tables
- `places` — curated places in Samarkand (coffee, food, photo spots, etc.)
  - id (uuid, PK), name, description, address, district, hours, instagram_url, phone, latitude, longitude
  - category (enum: Coffee, Food, Photo spot, Shopping, Beauty)
  - moods (text[] — Cozy, Romantic, Aesthetic, Luxury, Night, Study, Friends)
  - price_level ($, $$, $$$), image_urls (text[])
  - rating_avg (numeric), rating_count (int)
  - status (enum: pending, approved, rejected)
  - created_at, updated_at
- `reviews` — user reviews for places
  - id (uuid, PK), place_id (FK → places), user_id (uuid, FK → auth.users)
  - author_name (text), author_avatar_url (text)
  - rating (int 1-5), comment (text)
  - helpful_count (int), not_helpful_count (int)
  - created_at
- `favorites` — user favorites (synced across devices)
  - id (uuid, PK), user_id (uuid, FK → auth.users), place_id (FK → places)
  - created_at
  - UNIQUE(user_id, place_id)

2. Security
- places: SELECT public (anon+authenticated), INSERT/UPDATE/DELETE authenticated only (admin)
- reviews: SELECT public, INSERT authenticated (own), UPDATE/DELETE authenticated (own only)
- favorites: full CRUD authenticated, owner-scoped
- vote_helpful / vote_not_helpful: SECURITY DEFINER functions for atomic vote increment

3. Notes
- places.user_id defaults to auth.uid() so admin inserts work without passing user_id
- reviews.user_id defaults to auth.uid()
- favorites.user_id defaults to auth.uid()
*/

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── places table ──
CREATE TABLE IF NOT EXISTS places (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  district text NOT NULL DEFAULT 'Центр',
  hours text NOT NULL DEFAULT 'Ежедневно · 09:00–22:00',
  instagram_url text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  latitude numeric(10,6),
  longitude numeric(10,6),
  category text NOT NULL DEFAULT 'Coffee',
  moods text[] NOT NULL DEFAULT '{}',
  price_level text NOT NULL DEFAULT '$$',
  image_urls text[] NOT NULL DEFAULT '{}',
  rating_avg numeric(3,1) NOT NULL DEFAULT 0,
  rating_count integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  user_id uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE places ENABLE ROW LEVEL SECURITY;

-- places: public SELECT
DROP POLICY IF EXISTS "places_select_public" ON places;
CREATE POLICY "places_select_public" ON places FOR SELECT
  TO anon, authenticated USING (true);

-- places: authenticated INSERT (admin)
DROP POLICY IF EXISTS "places_insert_auth" ON places;
CREATE POLICY "places_insert_auth" ON places FOR INSERT
  TO authenticated WITH CHECK (true);

-- places: authenticated UPDATE (admin)
DROP POLICY IF EXISTS "places_update_auth" ON places;
CREATE POLICY "places_update_auth" ON places FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

-- places: authenticated DELETE (admin)
DROP POLICY IF EXISTS "places_delete_auth" ON places;
CREATE POLICY "places_delete_auth" ON places FOR DELETE
  TO authenticated USING (true);

-- ── reviews table ──
CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id uuid NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  user_id uuid DEFAULT auth.uid(),
  author_name text NOT NULL DEFAULT '',
  author_avatar_url text NOT NULL DEFAULT '',
  rating integer NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
  comment text NOT NULL DEFAULT '',
  helpful_count integer NOT NULL DEFAULT 0,
  not_helpful_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- reviews: public SELECT
DROP POLICY IF EXISTS "reviews_select_public" ON reviews;
CREATE POLICY "reviews_select_public" ON reviews FOR SELECT
  TO anon, authenticated USING (true);

-- reviews: authenticated INSERT (own)
DROP POLICY IF EXISTS "reviews_insert_own" ON reviews;
CREATE POLICY "reviews_insert_own" ON reviews FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

-- reviews: authenticated UPDATE (own only)
DROP POLICY IF EXISTS "reviews_update_own" ON reviews;
CREATE POLICY "reviews_update_own" ON reviews FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- reviews: authenticated DELETE (own only)
DROP POLICY IF EXISTS "reviews_delete_own" ON reviews;
CREATE POLICY "reviews_delete_own" ON reviews FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ── favorites table ──
CREATE TABLE IF NOT EXISTS favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  place_id uuid NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, place_id)
);

ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;

-- favorites: owner-scoped CRUD
DROP POLICY IF EXISTS "favorites_select_own" ON favorites;
CREATE POLICY "favorites_select_own" ON favorites FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "favorites_insert_own" ON favorites;
CREATE POLICY "favorites_insert_own" ON favorites FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "favorites_delete_own" ON favorites;
CREATE POLICY "favorites_delete_own" ON favorites FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ── vote helper functions (SECURITY DEFINER for atomic increment) ──
CREATE OR REPLACE FUNCTION vote_helpful(review_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE reviews SET helpful_count = helpful_count + 1 WHERE id = review_id;
$$;

CREATE OR REPLACE FUNCTION vote_not_helpful(review_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE reviews SET not_helpful_count = not_helpful_count + 1 WHERE id = review_id;
$$;

-- Grant execute to anon + authenticated (guests can vote too)
GRANT EXECUTE ON FUNCTION vote_helpful(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION vote_not_helpful(uuid) TO anon, authenticated;

-- ── Indexes ──
CREATE INDEX IF NOT EXISTS idx_places_status ON places(status);
CREATE INDEX IF NOT EXISTS idx_places_category ON places(category);
CREATE INDEX IF NOT EXISTS idx_reviews_place_id ON reviews(place_id);
CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON favorites(user_id);
