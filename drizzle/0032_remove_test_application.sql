-- An application a member of the team sent in while testing the form
-- (organisation "test"), removed at the team's word. Its history and its
-- email log go with it (both cascade). The account that sent it stays, so
-- the same person can apply again.
--
-- The row is picked out by what the admin list shows for it. Should that
-- ever match more than one application, nothing is removed and the
-- migration stops, so it cannot take a real applicant's row with it. On a
-- database that never held the row it does nothing.
DO $$
DECLARE
  removed integer;
BEGIN
  DELETE FROM "applications"
  WHERE btrim("full_name") = 'Karma'
    AND lower(btrim("organization")) = 'test'
    AND "country" = 'India'
    AND "state" = 'Ladakh'
    AND "convention_year" = 2027
    AND "submitted_at" >= '2026-12-09T00:00:00Z'
    AND "submitted_at" < '2026-12-12T00:00:00Z';
  GET DIAGNOSTICS removed = ROW_COUNT;
  IF removed > 1 THEN
    RAISE EXCEPTION 'expected one test application, matched %; nothing removed', removed;
  END IF;
END $$;
