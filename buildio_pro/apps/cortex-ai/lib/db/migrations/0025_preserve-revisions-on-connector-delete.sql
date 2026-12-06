ALTER TABLE "connector_tools" DROP CONSTRAINT "connector_tools_connection_id_connections_id_fk";
--> statement-breakpoint
ALTER TABLE "connector_tools" ALTER COLUMN "connection_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "connector_tools" ADD CONSTRAINT "connector_tools_connection_id_connections_id_fk" FOREIGN KEY ("connection_id") REFERENCES "public"."connections"("id") ON DELETE set null ON UPDATE no action;