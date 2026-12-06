CREATE TABLE "connector_tool_revisions" (
	"id" text PRIMARY KEY NOT NULL,
	"tool_id" text NOT NULL,
	"definition" jsonb NOT NULL,
	"bindings" jsonb NOT NULL,
	"target_hash" text NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "connector_tools" (
	"id" text PRIMARY KEY NOT NULL,
	"connection_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "connector_tool_revisions" ADD CONSTRAINT "connector_tool_revisions_tool_id_connector_tools_id_fk" FOREIGN KEY ("tool_id") REFERENCES "public"."connector_tools"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "connector_tool_revisions" ADD CONSTRAINT "connector_tool_revisions_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "connector_tools" ADD CONSTRAINT "connector_tools_connection_id_connections_id_fk" FOREIGN KEY ("connection_id") REFERENCES "public"."connections"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "connector_tool_revisions_tool_idx" ON "connector_tool_revisions" USING btree ("tool_id","created_at");--> statement-breakpoint
CREATE INDEX "connector_tools_connection_idx" ON "connector_tools" USING btree ("connection_id");