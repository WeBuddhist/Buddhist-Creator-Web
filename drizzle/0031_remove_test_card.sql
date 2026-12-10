-- A card a member of the team made for themselves while testing the form,
-- taken off the list at their own word. Its follower readings and any
-- claims on it go with it (both cascade). The account that made it stays.
DELETE FROM "creator_cards"
WHERE "id" = '816d2712-61f9-4292-b7fa-18886982bcb1'
  AND "display_name" = 'Tenzin Delek'
  AND "socials" ->> 'youtube' = 'https://www.youtube.com/@TenzDelek';
