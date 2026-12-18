CREATE TYPE "public"."collab_package_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."collab_request_status" AS ENUM('sent', 'accepted', 'declined', 'withdrawn');--> statement-breakpoint
CREATE TABLE "collab_packages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"platform" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"price" integer NOT NULL,
	"currency" text NOT NULL,
	"delivery_days" integer,
	"status" "collab_package_status" DEFAULT 'pending' NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"review_note" text,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "collab_packages_title_check" CHECK (char_length("collab_packages"."title") between 1 and 80),
	CONSTRAINT "collab_packages_description_check" CHECK (char_length("collab_packages"."description") between 1 and 500),
	CONSTRAINT "collab_packages_price_check" CHECK ("collab_packages"."price" between 1 and 1000000000),
	CONSTRAINT "collab_packages_currency_check" CHECK ("collab_packages"."currency" ~ '^[A-Z]{3}$'),
	CONSTRAINT "collab_packages_delivery_check" CHECK ("collab_packages"."delivery_days" between 1 and 365)
);
--> statement-breakpoint
CREATE TABLE "collab_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_user_id" uuid NOT NULL,
	"creator_user_id" uuid NOT NULL,
	"package_id" uuid,
	"creator_name" text NOT NULL,
	"package_title" text,
	"package_platform" text,
	"package_price" integer,
	"business_name" text NOT NULL,
	"website" text,
	"message" text NOT NULL,
	"budget" integer,
	"currency" text,
	"needed_by" date,
	"business_email" text,
	"business_phone" text,
	"business_whatsapp" boolean DEFAULT false NOT NULL,
	"status" "collab_request_status" DEFAULT 'sent' NOT NULL,
	"reply_note" text,
	"responded_at" timestamp with time zone,
	"creator_email" text,
	"creator_phone" text,
	"creator_whatsapp" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "collab_requests_people_check" CHECK ("collab_requests"."business_user_id" <> "collab_requests"."creator_user_id"),
	CONSTRAINT "collab_requests_package_check" CHECK (num_nulls("collab_requests"."package_title", "collab_requests"."package_platform", "collab_requests"."package_price") in (0, 3) and ("collab_requests"."package_title" is null or "collab_requests"."budget" is null)),
	CONSTRAINT "collab_requests_business_name_check" CHECK (char_length("collab_requests"."business_name") between 1 and 120),
	CONSTRAINT "collab_requests_website_check" CHECK (char_length("collab_requests"."website") between 1 and 1000),
	CONSTRAINT "collab_requests_message_check" CHECK (char_length("collab_requests"."message") between 1 and 2000),
	CONSTRAINT "collab_requests_budget_check" CHECK ("collab_requests"."budget" between 1 and 1000000000),
	CONSTRAINT "collab_requests_currency_check" CHECK (("collab_requests"."currency" is null) = ("collab_requests"."package_price" is null and "collab_requests"."budget" is null) and "collab_requests"."currency" ~ '^[A-Z]{3}$'),
	CONSTRAINT "collab_requests_reply_note_check" CHECK (char_length("collab_requests"."reply_note") between 1 and 1000),
	CONSTRAINT "collab_requests_business_contact_check" CHECK (num_nonnulls("collab_requests"."business_email", "collab_requests"."business_phone") > 0),
	CONSTRAINT "collab_requests_creator_contact_check" CHECK (("collab_requests"."status" = 'accepted') = (num_nonnulls("collab_requests"."creator_email", "collab_requests"."creator_phone") > 0)),
	CONSTRAINT "collab_requests_whatsapp_check" CHECK ((not "collab_requests"."business_whatsapp" or "collab_requests"."business_phone" is not null) and (not "collab_requests"."creator_whatsapp" or "collab_requests"."creator_phone" is not null)),
	CONSTRAINT "collab_requests_responded_check" CHECK (("collab_requests"."status" = 'sent') = ("collab_requests"."responded_at" is null))
);
--> statement-breakpoint
ALTER TABLE "collab_packages" ADD CONSTRAINT "collab_packages_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collab_packages" ADD CONSTRAINT "collab_packages_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collab_requests" ADD CONSTRAINT "collab_requests_business_user_id_users_id_fk" FOREIGN KEY ("business_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collab_requests" ADD CONSTRAINT "collab_requests_creator_user_id_users_id_fk" FOREIGN KEY ("creator_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collab_requests" ADD CONSTRAINT "collab_requests_package_id_collab_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."collab_packages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "collab_packages_user_idx" ON "collab_packages" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "collab_packages_status_idx" ON "collab_packages" USING btree ("status","submitted_at");--> statement-breakpoint
CREATE UNIQUE INDEX "collab_requests_sent_pair_idx" ON "collab_requests" USING btree ("business_user_id","creator_user_id") WHERE "collab_requests"."status" = 'sent';--> statement-breakpoint
CREATE INDEX "collab_requests_business_idx" ON "collab_requests" USING btree ("business_user_id","created_at");--> statement-breakpoint
CREATE INDEX "collab_requests_creator_idx" ON "collab_requests" USING btree ("creator_user_id","created_at");--> statement-breakpoint
CREATE INDEX "collab_requests_status_idx" ON "collab_requests" USING btree ("status","created_at");