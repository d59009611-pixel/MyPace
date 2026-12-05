/*
# Create profiles table with role management

1. New Tables
- `profiles`
  - id (uuid, PK, REFERENCES auth.users(id) ON DELETE CASCADE)
  - role (text, NOT NULL, DEFAULT 'user', CHECK in 'user','admin','superadmin')
  - created_at (timestamptz, DEFAULT now())

2. Security
- RLS enabled on profiles
- SELECT: users can only read their own profile row (auth.uid() = id)
- No INSERT/UPDATE/DELETE policies for client — role changes go through set_user_role() SECURITY DEFINER function only

3. Functions
- is_admin(): SECURITY DEFINER, returns true if auth.uid()'s role is 'admin' or 'superadmin'
- set_user_role(target_id uuid, new_role text): SECURITY DEFINER, only superadmin can call; sets target user's role
- handle_new_user(): trigger function that creates a profiles row with role='user' on auth.users INSERT

4. Trigger
- on_auth_user_created: AFTER INSERT ON auth.users → call handle_new_user()

5. Notes
- is_admin() is used by RLS policies on places (next migration)
- set_user_role() validates caller is superadmin internally
- list_profiles(): SECURITY DEFINER, only superadmin can call; returns all profiles with email from auth.users
*/

-- ── profiles table ──
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin','superadmin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- profiles: user can read only their own row
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

-- ── is_admin() function ──
-- Returns true if the current user's role is 'admin' or 'superadmin'
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role IN ('admin','superadmin')
  );
$$;

GRANT EXECUTE ON FUNCTION is_admin() TO authenticated;

-- ── set_user_role() function ──
-- Only superadmin can call; sets target user's role
CREATE OR REPLACE FUNCTION set_user_role(target_id uuid, new_role text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role text;
BEGIN
  SELECT role INTO caller_role FROM profiles WHERE id = auth.uid();
  IF caller_role IS NULL OR caller_role <> 'superadmin' THEN
    RAISE EXCEPTION 'Permission denied: only superadmin can change roles';
  END IF;
  IF new_role NOT IN ('user','admin','superadmin') THEN
    RAISE EXCEPTION 'Invalid role: %', new_role;
  END IF;
  UPDATE profiles SET role = new_role WHERE id = target_id;
END;
$$;

GRANT EXECUTE ON FUNCTION set_user_role(uuid, text) TO authenticated;

-- ── list_profiles() function ──
-- Only superadmin can call; returns all profiles with email
CREATE OR REPLACE FUNCTION list_profiles()
RETURNS TABLE (
  id uuid,
  email text,
  role text,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role text;
BEGIN
  SELECT role INTO caller_role FROM profiles WHERE id = auth.uid();
  IF caller_role IS NULL OR caller_role <> 'superadmin' THEN
    RAISE EXCEPTION 'Permission denied: only superadmin can list profiles';
  END IF;
  RETURN QUERY
    SELECT p.id, u.email, p.role, p.created_at
    FROM profiles p
    JOIN auth.users u ON u.id = p.id
    ORDER BY p.created_at DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION list_profiles() TO authenticated;

-- ── handle_new_user() trigger function ──
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO profiles (id, role) VALUES (NEW.id, 'user')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- ── Trigger on auth.users ──
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();