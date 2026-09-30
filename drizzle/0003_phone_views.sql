CREATE TABLE "ind_phone_views" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"company_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "ind_phone_views_user_idx" ON "ind_phone_views" USING btree ("user_id","created_at");