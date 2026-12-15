-- IF NOT EXISTS, so a database that was given the two columns by hand takes
-- the migration as well.
ALTER TABLE "creator_cards" ADD COLUMN IF NOT EXISTS "coffee_link" text;--> statement-breakpoint
ALTER TABLE "creator_cards" ADD COLUMN IF NOT EXISTS "coffee_shown" boolean DEFAULT true NOT NULL;
