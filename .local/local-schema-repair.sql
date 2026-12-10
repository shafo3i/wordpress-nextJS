CREATE TABLE "rate_limit" (
	"id" text PRIMARY KEY,
	"key" text NOT NULL UNIQUE,
	"count" integer DEFAULT 0 NOT NULL,
	"last_request" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "two_factor" (
	"id" text PRIMARY KEY,
	"secret" text NOT NULL,
	"backup_codes" text NOT NULL,
	"user_id" text NOT NULL,
	"verified" boolean DEFAULT true,
	"failed_verification_count" integer DEFAULT 0,
	"locked_until" timestamp
);
--> statement-breakpoint
CREATE TABLE "cms_languages" (
	"code" varchar(10) PRIMARY KEY,
	"name" varchar(100) NOT NULL,
	"native_name" varchar(100) DEFAULT '' NOT NULL,
	"direction" varchar(3) DEFAULT 'ltr' NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cms_post_translations" (
	"id" bigserial PRIMARY KEY,
	"post_id" bigint NOT NULL,
	"language_code" varchar(10) NOT NULL,
	"translation_group_id" varchar(64) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cms_term_translations" (
	"id" bigserial PRIMARY KEY,
	"term_taxonomy_id" bigint NOT NULL,
	"language_code" varchar(10) NOT NULL,
	"translation_group_id" varchar(64) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cms_translations" (
	"id" bigserial PRIMARY KEY,
	"language_code" varchar(10) NOT NULL,
	"key" varchar(255) NOT NULL,
	"value" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cms_newsletter_rate_limits" (
	"key" text PRIMARY KEY,
	"count" integer NOT NULL,
	"resets_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cms_newsletter_subscribers" (
	"email" text PRIMARY KEY,
	"id" text NOT NULL UNIQUE,
	"name" text,
	"source" text,
	"locale" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"subscribed_at" timestamp DEFAULT now() NOT NULL,
	"confirmation_hash" text,
	"confirmation_expires" timestamp,
	"next_request_at" timestamp
);
--> statement-breakpoint
CREATE INDEX "twoFactor_secret_idx" ON "two_factor" ("secret");
--> statement-breakpoint
CREATE INDEX "twoFactor_userId_idx" ON "two_factor" ("user_id");
--> statement-breakpoint
CREATE INDEX "cms_languages_active_idx" ON "cms_languages" ("is_active");
--> statement-breakpoint
CREATE INDEX "cms_languages_order_idx" ON "cms_languages" ("display_order");
--> statement-breakpoint
CREATE UNIQUE INDEX "cms_post_trans_post_idx" ON "cms_post_translations" ("post_id");
--> statement-breakpoint
CREATE INDEX "cms_post_trans_group_idx" ON "cms_post_translations" ("translation_group_id");
--> statement-breakpoint
CREATE INDEX "cms_post_trans_lang_group_idx" ON "cms_post_translations" ("translation_group_id","language_code");
--> statement-breakpoint
CREATE UNIQUE INDEX "cms_term_trans_tax_idx" ON "cms_term_translations" ("term_taxonomy_id");
--> statement-breakpoint
CREATE INDEX "cms_term_trans_group_idx" ON "cms_term_translations" ("translation_group_id");
--> statement-breakpoint
CREATE INDEX "cms_term_trans_lang_group_idx" ON "cms_term_translations" ("translation_group_id","language_code");
--> statement-breakpoint
CREATE UNIQUE INDEX "cms_translations_lang_key_idx" ON "cms_translations" ("language_code","key");
--> statement-breakpoint
CREATE INDEX "cms_translations_key_idx" ON "cms_translations" ("key");
--> statement-breakpoint
ALTER TABLE "two_factor" ADD CONSTRAINT "two_factor_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "cms_post_translations" ADD CONSTRAINT "cms_post_translations_post_id_wp_posts_ID_fkey" FOREIGN KEY ("post_id") REFERENCES "wp_posts"("ID") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "cms_post_translations" ADD CONSTRAINT "cms_post_translations_language_code_cms_languages_code_fkey" FOREIGN KEY ("language_code") REFERENCES "cms_languages"("code") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "cms_term_translations" ADD CONSTRAINT "cms_term_translations_564t1V5nGCZ8_fkey" FOREIGN KEY ("term_taxonomy_id") REFERENCES "wp_term_taxonomy"("term_taxonomy_id") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "cms_term_translations" ADD CONSTRAINT "cms_term_translations_language_code_cms_languages_code_fkey" FOREIGN KEY ("language_code") REFERENCES "cms_languages"("code") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "cms_translations" ADD CONSTRAINT "cms_translations_language_code_cms_languages_code_fkey" FOREIGN KEY ("language_code") REFERENCES "cms_languages"("code") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "two_factor_enabled" boolean DEFAULT false;