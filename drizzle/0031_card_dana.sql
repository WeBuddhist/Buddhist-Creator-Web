-- A creator card may say what offering (dāna) the creator would welcome for a
-- collaboration. Optional, and never a rate: offerings are voluntary.
ALTER TABLE "creator_cards" ADD COLUMN "dana" text;