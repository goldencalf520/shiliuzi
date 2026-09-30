CREATE TABLE "ind_cities" (
	"id" serial PRIMARY KEY NOT NULL,
	"province_id" integer NOT NULL,
	"name" text NOT NULL,
	"industries" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"lead_industry" text NOT NULL,
	"feature_industry" text DEFAULT '' NOT NULL,
	"chain_position" text DEFAULT '' NOT NULL,
	"scale" text DEFAULT '' NOT NULL,
	"park_count" integer DEFAULT 0 NOT NULL,
	"key_products" text DEFAULT '' NOT NULL,
	"chain" jsonb,
	"core_stat" integer DEFAULT 0 NOT NULL,
	"hue" integer DEFAULT 220 NOT NULL,
	"sort" integer DEFAULT 100 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ind_companies" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"logo_text" text NOT NULL,
	"logo_color" text DEFAULT '#1f63ff' NOT NULL,
	"logo" text,
	"province_id" integer NOT NULL,
	"city_id" integer,
	"district" text,
	"industry" text NOT NULL,
	"products" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"founded_year" integer,
	"employees" integer DEFAULT 0 NOT NULL,
	"plant_area" text,
	"capacity" text,
	"intro" text DEFAULT '' NOT NULL,
	"certificates" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"contact_name" text,
	"contact_phone" text,
	"website" text,
	"recommended" boolean DEFAULT false NOT NULL,
	"province_leader" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'listed' NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"sort" integer DEFAULT 100 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ind_demands" (
	"id" serial PRIMARY KEY NOT NULL,
	"no" text NOT NULL,
	"user_id" integer NOT NULL,
	"kind" text NOT NULL,
	"description" text NOT NULL,
	"province_id" integer,
	"city_id" integer,
	"region" text,
	"company_id" integer,
	"company_name" text,
	"contact_name" text NOT NULL,
	"contact_phone" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"admin_note" text,
	"handled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ind_favorites" (
	"user_id" integer NOT NULL,
	"target_type" text NOT NULL,
	"target_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ind_favorites_user_id_target_type_target_id_pk" PRIMARY KEY("user_id","target_type","target_id")
);
--> statement-breakpoint
CREATE TABLE "ind_provinces" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"abbr" text NOT NULL,
	"letter" text NOT NULL,
	"slogan" text DEFAULT '' NOT NULL,
	"lead_industry" text NOT NULL,
	"industries" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"park_count" integer DEFAULT 0 NOT NULL,
	"company_stat" integer DEFAULT 0 NOT NULL,
	"gov_url" text,
	"hot" boolean DEFAULT false NOT NULL,
	"hue" integer DEFAULT 220 NOT NULL,
	"sort" integer DEFAULT 100 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ind_views" (
	"user_id" integer NOT NULL,
	"target_type" text NOT NULL,
	"target_id" integer NOT NULL,
	"viewed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ind_views_user_id_target_type_target_id_pk" PRIMARY KEY("user_id","target_type","target_id")
);
--> statement-breakpoint
CREATE INDEX "ind_cities_province_idx" ON "ind_cities" USING btree ("province_id");--> statement-breakpoint
CREATE INDEX "ind_companies_province_idx" ON "ind_companies" USING btree ("province_id");--> statement-breakpoint
CREATE INDEX "ind_companies_city_idx" ON "ind_companies" USING btree ("city_id");--> statement-breakpoint
CREATE INDEX "ind_demands_user_idx" ON "ind_demands" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ind_demands_no_idx" ON "ind_demands" USING btree ("no");--> statement-breakpoint
CREATE UNIQUE INDEX "ind_provinces_code_idx" ON "ind_provinces" USING btree ("code");