DELETE FROM sessions WHERE lower(email) LIKE '%@tikfynum.test';
--> statement-breakpoint
DELETE FROM dashboard_settings WHERE lower(email) LIKE '%@tikfynum.test';
--> statement-breakpoint
DELETE FROM support_messages WHERE email IS NOT NULL AND lower(email) LIKE '%@tikfynum.test';
--> statement-breakpoint
DELETE FROM settings WHERE key LIKE 'overlay_token:%@tikfynum.test';
--> statement-breakpoint
DELETE FROM accounts WHERE lower(email) LIKE '%@tikfynum.test';
