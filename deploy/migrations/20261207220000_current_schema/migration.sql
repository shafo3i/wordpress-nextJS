CREATE TABLE "account" (
	"id" text PRIMARY KEY,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);

--> statement-breakpoint
CREATE TABLE "rate_limit" (
	"id" text PRIMARY KEY,
	"key" text NOT NULL UNIQUE,
	"count" integer DEFAULT 0 NOT NULL,
	"last_request" bigint NOT NULL
);

--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL UNIQUE,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"impersonated_by" text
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
CREATE TABLE "user" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"email" text NOT NULL UNIQUE,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"two_factor_enabled" boolean DEFAULT false,
	"role" text,
	"banned" boolean DEFAULT false,
	"ban_reason" text,
	"ban_expires" timestamp
);

--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

--> statement-breakpoint
CREATE TABLE "wp_postmeta" (
	"meta_id" bigserial PRIMARY KEY,
	"post_id" bigint NOT NULL,
	"meta_key" varchar(255),
	"meta_value" text
);

--> statement-breakpoint
CREATE TABLE "wp_posts" (
	"ID" bigserial PRIMARY KEY,
	"post_author" text,
	"post_date" timestamp DEFAULT now() NOT NULL,
	"post_date_gmt" timestamp DEFAULT now() NOT NULL,
	"post_content" text DEFAULT '' NOT NULL,
	"post_title" text DEFAULT '' NOT NULL,
	"post_excerpt" text DEFAULT '' NOT NULL,
	"post_status" varchar(20) DEFAULT 'publish' NOT NULL,
	"comment_status" varchar(20) DEFAULT 'open' NOT NULL,
	"ping_status" varchar(20) DEFAULT 'open' NOT NULL,
	"post_password" varchar(255) DEFAULT '' NOT NULL,
	"post_name" varchar(200) DEFAULT '' NOT NULL,
	"to_ping" text DEFAULT '' NOT NULL,
	"pinged" text DEFAULT '' NOT NULL,
	"post_modified" timestamp DEFAULT now() NOT NULL,
	"post_modified_gmt" timestamp DEFAULT now() NOT NULL,
	"post_content_filtered" text DEFAULT '' NOT NULL,
	"post_parent" bigint DEFAULT 0 NOT NULL,
	"guid" varchar(255) DEFAULT '' NOT NULL,
	"menu_order" integer DEFAULT 0 NOT NULL,
	"post_type" varchar(20) DEFAULT 'post' NOT NULL,
	"post_mime_type" varchar(100) DEFAULT '' NOT NULL,
	"comment_count" bigint DEFAULT 0 NOT NULL
);

--> statement-breakpoint
CREATE TABLE "wp_usermeta" (
	"umeta_id" bigserial PRIMARY KEY,
	"user_id" text NOT NULL,
	"meta_key" varchar(255),
	"meta_value" text
);

--> statement-breakpoint
CREATE TABLE "wp_term_relationships" (
	"object_id" bigint NOT NULL,
	"term_taxonomy_id" bigint NOT NULL,
	"term_order" integer DEFAULT 0 NOT NULL
);

--> statement-breakpoint
CREATE TABLE "wp_term_taxonomy" (
	"term_taxonomy_id" bigserial PRIMARY KEY,
	"term_id" bigint NOT NULL,
	"taxonomy" varchar(32) DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"parent" bigint DEFAULT 0 NOT NULL,
	"count" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "wp_term_taxonomy_term_taxonomy_unique" UNIQUE("term_id","taxonomy")
);

--> statement-breakpoint
CREATE TABLE "wp_termmeta" (
	"meta_id" bigserial PRIMARY KEY,
	"term_id" bigint NOT NULL,
	"meta_key" varchar(255),
	"meta_value" text
);

--> statement-breakpoint
CREATE TABLE "wp_terms" (
	"term_id" bigserial PRIMARY KEY,
	"name" varchar(200) DEFAULT '' NOT NULL,
	"slug" varchar(200) NOT NULL UNIQUE,
	"term_group" bigint DEFAULT 0 NOT NULL
);

--> statement-breakpoint
CREATE TABLE "wp_commentmeta" (
	"meta_id" bigserial PRIMARY KEY,
	"comment_id" bigint NOT NULL,
	"meta_key" varchar(255),
	"meta_value" text
);

--> statement-breakpoint
CREATE TABLE "wp_comments" (
	"comment_ID" bigserial PRIMARY KEY,
	"comment_post_ID" bigint,
	"comment_author" text DEFAULT '' NOT NULL,
	"comment_author_email" varchar(100) DEFAULT '' NOT NULL,
	"comment_author_url" varchar(200) DEFAULT '' NOT NULL,
	"comment_author_IP" varchar(100) DEFAULT '' NOT NULL,
	"comment_date" timestamp DEFAULT now() NOT NULL,
	"comment_date_gmt" timestamp DEFAULT now() NOT NULL,
	"comment_content" text DEFAULT '' NOT NULL,
	"comment_karma" integer DEFAULT 0 NOT NULL,
	"comment_approved" varchar(20) DEFAULT '1' NOT NULL,
	"comment_agent" varchar(255) DEFAULT '' NOT NULL,
	"comment_type" varchar(20) DEFAULT 'comment' NOT NULL,
	"comment_parent" bigint DEFAULT 0 NOT NULL,
	"user_id" text
);

--> statement-breakpoint
CREATE TABLE "wp_links" (
	"link_id" bigserial PRIMARY KEY,
	"link_url" varchar(255) DEFAULT '' NOT NULL,
	"link_name" varchar(255) DEFAULT '' NOT NULL,
	"link_image" varchar(255) DEFAULT '' NOT NULL,
	"link_target" varchar(25) DEFAULT '' NOT NULL,
	"link_description" varchar(255) DEFAULT '' NOT NULL,
	"link_visible" varchar(20) DEFAULT 'Y' NOT NULL,
	"link_owner" text,
	"link_rating" integer DEFAULT 0 NOT NULL,
	"link_updated" timestamp DEFAULT now() NOT NULL,
	"link_rel" varchar(255) DEFAULT '' NOT NULL,
	"link_notes" text DEFAULT '' NOT NULL,
	"link_rss" varchar(255) DEFAULT '' NOT NULL
);

--> statement-breakpoint
CREATE TABLE "wp_options" (
	"option_id" bigserial PRIMARY KEY,
	"option_name" varchar(191) NOT NULL UNIQUE,
	"option_value" text DEFAULT '' NOT NULL,
	"autoload" varchar(20) DEFAULT 'yes' NOT NULL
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
CREATE INDEX "account_userId_idx" ON "account" ("user_id");
--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" ("user_id");
--> statement-breakpoint
CREATE INDEX "twoFactor_secret_idx" ON "two_factor" ("secret");
--> statement-breakpoint
CREATE INDEX "twoFactor_userId_idx" ON "two_factor" ("user_id");
--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" ("identifier");
--> statement-breakpoint
CREATE INDEX "wp_postmeta_post_id_idx" ON "wp_postmeta" ("post_id");
--> statement-breakpoint
CREATE INDEX "wp_postmeta_key_idx" ON "wp_postmeta" ("meta_key");
--> statement-breakpoint
CREATE INDEX "wp_posts_name_idx" ON "wp_posts" ("post_name");
--> statement-breakpoint
CREATE INDEX "wp_posts_type_status_date_idx" ON "wp_posts" ("post_type","post_status","post_date","ID");
--> statement-breakpoint
CREATE INDEX "wp_posts_parent_idx" ON "wp_posts" ("post_parent");
--> statement-breakpoint
CREATE INDEX "wp_posts_author_idx" ON "wp_posts" ("post_author");
--> statement-breakpoint
CREATE INDEX "wp_usermeta_user_id_idx" ON "wp_usermeta" ("user_id");
--> statement-breakpoint
CREATE INDEX "wp_usermeta_key_idx" ON "wp_usermeta" ("meta_key");
--> statement-breakpoint
CREATE INDEX "wp_term_taxonomy_taxonomy_idx" ON "wp_term_taxonomy" ("taxonomy");
--> statement-breakpoint
CREATE INDEX "wp_termmeta_term_id_idx" ON "wp_termmeta" ("term_id");
--> statement-breakpoint
CREATE INDEX "wp_termmeta_key_idx" ON "wp_termmeta" ("meta_key");
--> statement-breakpoint
CREATE INDEX "wp_terms_slug_idx" ON "wp_terms" ("slug");
--> statement-breakpoint
CREATE INDEX "wp_terms_name_idx" ON "wp_terms" ("name");
--> statement-breakpoint
CREATE INDEX "wp_commentmeta_comment_id_idx" ON "wp_commentmeta" ("comment_id");
--> statement-breakpoint
CREATE INDEX "wp_commentmeta_key_idx" ON "wp_commentmeta" ("meta_key");
--> statement-breakpoint
CREATE INDEX "wp_comments_post_id_idx" ON "wp_comments" ("comment_post_ID");
--> statement-breakpoint
CREATE INDEX "wp_comments_approved_date_idx" ON "wp_comments" ("comment_approved","comment_date_gmt");
--> statement-breakpoint
CREATE INDEX "wp_comments_date_gmt_idx" ON "wp_comments" ("comment_date_gmt");
--> statement-breakpoint
CREATE INDEX "wp_comments_parent_idx" ON "wp_comments" ("comment_parent");
--> statement-breakpoint
CREATE INDEX "wp_comments_email_idx" ON "wp_comments" ("comment_author_email");
--> statement-breakpoint
CREATE INDEX "wp_links_visible_idx" ON "wp_links" ("link_visible");
--> statement-breakpoint
CREATE INDEX "wp_options_autoload_idx" ON "wp_options" ("autoload");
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
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "two_factor" ADD CONSTRAINT "two_factor_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "wp_postmeta" ADD CONSTRAINT "wp_postmeta_post_id_wp_posts_ID_fkey" FOREIGN KEY ("post_id") REFERENCES "wp_posts"("ID") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "wp_posts" ADD CONSTRAINT "wp_posts_post_author_user_id_fkey" FOREIGN KEY ("post_author") REFERENCES "user"("id") ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE "wp_usermeta" ADD CONSTRAINT "wp_usermeta_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "wp_term_relationships" ADD CONSTRAINT "wp_term_relationships_ZkJUZzZfYTnL_fkey" FOREIGN KEY ("term_taxonomy_id") REFERENCES "wp_term_taxonomy"("term_taxonomy_id") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "wp_term_taxonomy" ADD CONSTRAINT "wp_term_taxonomy_term_id_wp_terms_term_id_fkey" FOREIGN KEY ("term_id") REFERENCES "wp_terms"("term_id") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "wp_termmeta" ADD CONSTRAINT "wp_termmeta_term_id_wp_terms_term_id_fkey" FOREIGN KEY ("term_id") REFERENCES "wp_terms"("term_id") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "wp_commentmeta" ADD CONSTRAINT "wp_commentmeta_comment_id_wp_comments_comment_ID_fkey" FOREIGN KEY ("comment_id") REFERENCES "wp_comments"("comment_ID") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "wp_comments" ADD CONSTRAINT "wp_comments_comment_post_ID_wp_posts_ID_fkey" FOREIGN KEY ("comment_post_ID") REFERENCES "wp_posts"("ID") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "wp_comments" ADD CONSTRAINT "wp_comments_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE "wp_links" ADD CONSTRAINT "wp_links_link_owner_user_id_fkey" FOREIGN KEY ("link_owner") REFERENCES "user"("id") ON DELETE SET NULL;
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