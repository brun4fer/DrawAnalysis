ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "ssoSubject" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "User_ssoSubject_key" ON "User"("ssoSubject");
