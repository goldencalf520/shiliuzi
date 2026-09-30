ALTER TABLE "orders" ADD COLUMN "pay_trade_no" text;--> statement-breakpoint
CREATE UNIQUE INDEX "users_wx_openid_idx" ON "users" USING btree ("wx_openid");