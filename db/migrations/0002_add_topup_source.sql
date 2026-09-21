ALTER TABLE "topups" ADD COLUMN "source" varchar(32) DEFAULT 'topup' NOT NULL;
-- Rollback: ALTER TABLE "topups" DROP COLUMN "source";