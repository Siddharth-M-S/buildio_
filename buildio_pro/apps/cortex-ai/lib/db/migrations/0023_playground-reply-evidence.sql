ALTER TABLE "chat_messages" ADD COLUMN "agent_config_hash" text;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD COLUMN "sources" jsonb;