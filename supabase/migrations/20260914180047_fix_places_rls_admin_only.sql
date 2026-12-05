/*
# Fix RLS policies on places table

1. Security Changes
- Replaces INSERT/UPDATE/DELETE policies on `places` with admin-only checks using is_admin()
- SELECT policy remains unchanged (public read for anon + authenticated)

2. What changed
- places_insert_auth: now requires is_admin() = true (was: WITH CHECK (true) for any authenticated)
- places_update_auth: now requires is_admin() = true for both USING and WITH CHECK (was: true for any authenticated)
- places_delete_auth: now requires is_admin() = true (was: true for any authenticated)

3. Effect
- Only users with role 'admin' or 'superadmin' can create, edit, or delete places via the Supabase API
- Regular authenticated users can no longer modify places through direct API calls
- Public SELECT of approved places remains fully accessible
*/

-- Drop old permissive policies
DROP POLICY IF EXISTS "places_insert_auth" ON places;
DROP POLICY IF EXISTS "places_update_auth" ON places;
DROP POLICY IF EXISTS "places_delete_auth" ON places;

-- places: admin-only INSERT
CREATE POLICY "places_insert_auth" ON places FOR INSERT
  TO authenticated WITH CHECK (is_admin());

-- places: admin-only UPDATE
CREATE POLICY "places_update_auth" ON places FOR UPDATE
  TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- places: admin-only DELETE
CREATE POLICY "places_delete_auth" ON places FOR DELETE
  TO authenticated USING (is_admin());