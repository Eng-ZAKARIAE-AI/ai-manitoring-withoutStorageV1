CREATE TABLE "alerts" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"equipment_id" varchar,
	"level" text NOT NULL,
	"message" text NOT NULL,
	"timestamp" timestamp DEFAULT now(),
	"resolved" integer DEFAULT 0,
	"whatsapp_sent" integer DEFAULT 0,
	"ai_analysis" text
);
--> statement-breakpoint
CREATE TABLE "equipment" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"area" text NOT NULL,
	"location" text NOT NULL,
	"status" text DEFAULT 'UP' NOT NULL,
	"uptime" text DEFAULT '99.9%',
	"last_update" timestamp DEFAULT now(),
	"metadata" jsonb DEFAULT '{}'::jsonb
);
--> statement-breakpoint
CREATE TABLE "system_stats" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"global_availability" text DEFAULT '0%',
	"resolved_incidents" integer DEFAULT 0,
	"avg_resolution_time" text DEFAULT '0m',
	"whatsapp_alerts" integer DEFAULT 0,
	"last_update" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"password" text NOT NULL,
	"role" text DEFAULT 'technician',
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_equipment_id_equipment_id_fk" FOREIGN KEY ("equipment_id") REFERENCES "public"."equipment"("id") ON DELETE no action ON UPDATE no action;