-- Дополнительные поля для одноразового сброса пароля и отзыва JWT-сессий.
ALTER TABLE "users"
  ADD COLUMN "password_reset_token_hash" TEXT,
  ADD COLUMN "password_reset_expires" TIMESTAMP(3),
  ADD COLUMN "password_reset_requested_at" TIMESTAMP(3),
  ADD COLUMN "session_version" INTEGER NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX "users_password_reset_token_hash_key"
  ON "users"("password_reset_token_hash");
