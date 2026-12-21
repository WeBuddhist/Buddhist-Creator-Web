-- Update 0034 was changed after a database had already run it: whole US
-- dollars (price_usd, package_price_usd, budget_usd) became an amount and
-- its currency (price, package_price, budget, currency). This brings a
-- database that ran the first version to the second, and does nothing to
-- one that ran the second. Amounts already there were typed in dollars.
DO $$
BEGIN
	IF EXISTS (
		SELECT 1 FROM information_schema.columns
		WHERE table_schema = current_schema() AND table_name = 'collab_packages' AND column_name = 'price_usd'
	) THEN
		ALTER TABLE "collab_packages" RENAME COLUMN "price_usd" TO "price";
		ALTER TABLE "collab_packages" ADD COLUMN "currency" text;
		UPDATE "collab_packages" SET "currency" = 'USD';
		ALTER TABLE "collab_packages" ALTER COLUMN "currency" SET NOT NULL;
		ALTER TABLE "collab_packages" DROP CONSTRAINT "collab_packages_price_check";
		ALTER TABLE "collab_packages" ADD CONSTRAINT "collab_packages_price_check" CHECK ("collab_packages"."price" between 1 and 1000000000);
		ALTER TABLE "collab_packages" ADD CONSTRAINT "collab_packages_currency_check" CHECK ("collab_packages"."currency" ~ '^[A-Z]{3}$');
		-- Postgres 18 names a column's NOT NULL, and a rename keeps the old name.
		IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'collab_packages_price_usd_not_null') THEN
			ALTER TABLE "collab_packages" RENAME CONSTRAINT "collab_packages_price_usd_not_null" TO "collab_packages_price_not_null";
		END IF;
	END IF;

	IF EXISTS (
		SELECT 1 FROM information_schema.columns
		WHERE table_schema = current_schema() AND table_name = 'collab_requests' AND column_name = 'package_price_usd'
	) THEN
		ALTER TABLE "collab_requests" RENAME COLUMN "package_price_usd" TO "package_price";
		ALTER TABLE "collab_requests" RENAME COLUMN "budget_usd" TO "budget";
		ALTER TABLE "collab_requests" ADD COLUMN "currency" text;
		UPDATE "collab_requests" SET "currency" = 'USD' WHERE "package_price" IS NOT NULL OR "budget" IS NOT NULL;
		ALTER TABLE "collab_requests" DROP CONSTRAINT "collab_requests_budget_check";
		ALTER TABLE "collab_requests" ADD CONSTRAINT "collab_requests_budget_check" CHECK ("collab_requests"."budget" between 1 and 1000000000);
		ALTER TABLE "collab_requests" ADD CONSTRAINT "collab_requests_currency_check" CHECK (("collab_requests"."currency" is null) = ("collab_requests"."package_price" is null and "collab_requests"."budget" is null) and "collab_requests"."currency" ~ '^[A-Z]{3}$');
	END IF;
END $$;
