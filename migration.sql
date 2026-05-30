-- Initial PostgreSQL schema for the GitHub-ready MVP.
CREATE TYPE "RoomKind" AS ENUM ('COUPLE', 'GROUP_OF_FOUR');
CREATE TYPE "GroupMatchPolicy" AS ENUM ('ALL_FOUR_ONLY', 'ANONYMOUS_SUBGROUPS', 'DISCUSSION_ONLY');
CREATE TYPE "ParticipantStatus" AS ENUM ('JOINED', 'IN_PROGRESS', 'COMPLETED', 'DELETED');
CREATE TYPE "AdminRole" AS ENUM ('admin_sensitive_data_viewer');

CREATE TABLE "Room" (
  "id" UUID NOT NULL,
  "inviteCode" TEXT NOT NULL,
  "pinHash" TEXT,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "deleteAfterViewing" BOOLEAN NOT NULL DEFAULT false,
  "noResultRetention" BOOLEAN NOT NULL DEFAULT false,
  "deletedAt" TIMESTAMP(3),
  "testMode" TEXT NOT NULL DEFAULT 'short',
  "selectedSections" TEXT[],
  "kind" "RoomKind" NOT NULL DEFAULT 'COUPLE',
  "maxParticipants" INTEGER NOT NULL DEFAULT 2,
  "groupMatchPolicy" "GroupMatchPolicy" NOT NULL DEFAULT 'ALL_FOUR_ONLY',
  "joiningClosed" BOOLEAN NOT NULL DEFAULT false,
  "revealAliasesOnMatches" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Room_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Participant" (
  "id" UUID NOT NULL,
  "roomId" UUID NOT NULL,
  "slotNumber" INTEGER NOT NULL,
  "status" "ParticipantStatus" NOT NULL DEFAULT 'JOINED',
  "agreementAcceptedAt" TIMESTAMP(3),
  "encryptedSubmission" TEXT,
  "pseudonym" TEXT,
  "pseudonymNormalized" TEXT,
  "allowMatchIdentityReveal" BOOLEAN NOT NULL DEFAULT false,
  "completedAt" TIMESTAMP(3),
  "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Participant_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "InviteToken" (
  "id" UUID NOT NULL,
  "roomId" UUID NOT NULL,
  "slotNumber" INTEGER NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "usedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  CONSTRAINT "InviteToken_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ParticipantSession" (
  "id" UUID NOT NULL,
  "participantId" UUID NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastUsedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "revokedAt" TIMESTAMP(3),
  CONSTRAINT "ParticipantSession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MatchRevealConsent" (
  "id" UUID NOT NULL,
  "roomId" UUID NOT NULL,
  "matchId" TEXT NOT NULL,
  "participantId" UUID NOT NULL,
  "revealMembership" BOOLEAN NOT NULL DEFAULT false,
  "decidedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MatchRevealConsent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RoomEvent" (
  "id" UUID NOT NULL,
  "roomId" UUID NOT NULL,
  "eventType" TEXT NOT NULL,
  "slotNumber" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RoomEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RoomResult" (
  "id" UUID NOT NULL,
  "roomId" UUID NOT NULL,
  "encryptedPayload" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "viewedAt" TIMESTAMP(3),
  CONSTRAINT "RoomResult_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DiagnosticConsent" (
  "id" UUID NOT NULL,
  "roomId" UUID NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "enabledAt" TIMESTAMP(3),
  "expiresAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "usedAt" TIMESTAMP(3),
  "grantedByParticipantId" UUID,
  CONSTRAINT "DiagnosticConsent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AdminSession" (
  "id" UUID NOT NULL,
  "adminId" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "role" "AdminRole" NOT NULL,
  "totpVerified" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "revokedAt" TIMESTAMP(3),
  CONSTRAINT "AdminSession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AdminDataGrant" (
  "id" UUID NOT NULL,
  "roomId" UUID NOT NULL,
  "adminSessionId" UUID NOT NULL,
  "reason" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "closedAt" TIMESTAMP(3),
  CONSTRAINT "AdminDataGrant_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AuditLog" (
  "id" UUID NOT NULL,
  "action" TEXT NOT NULL,
  "outcome" TEXT NOT NULL,
  "adminId" TEXT,
  "roomId" UUID,
  "adminSessionId" UUID,
  "reason" TEXT,
  "viewedSections" TEXT[],
  "ipAddressHash" TEXT,
  "ipAddressEncrypted" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Room_inviteCode_key" ON "Room"("inviteCode");
CREATE INDEX "Room_expiresAt_idx" ON "Room"("expiresAt");
CREATE INDEX "Room_deletedAt_idx" ON "Room"("deletedAt");
CREATE UNIQUE INDEX "Participant_roomId_slotNumber_key" ON "Participant"("roomId", "slotNumber");
CREATE UNIQUE INDEX "Participant_roomId_pseudonymNormalized_key" ON "Participant"("roomId", "pseudonymNormalized");
CREATE INDEX "Participant_roomId_idx" ON "Participant"("roomId");
CREATE UNIQUE INDEX "InviteToken_tokenHash_key" ON "InviteToken"("tokenHash");
CREATE INDEX "InviteToken_roomId_slotNumber_idx" ON "InviteToken"("roomId", "slotNumber");
CREATE INDEX "InviteToken_expiresAt_idx" ON "InviteToken"("expiresAt");
CREATE UNIQUE INDEX "ParticipantSession_tokenHash_key" ON "ParticipantSession"("tokenHash");
CREATE INDEX "ParticipantSession_participantId_idx" ON "ParticipantSession"("participantId");
CREATE INDEX "ParticipantSession_expiresAt_idx" ON "ParticipantSession"("expiresAt");
CREATE UNIQUE INDEX "MatchRevealConsent_matchId_participantId_key" ON "MatchRevealConsent"("matchId", "participantId");
CREATE INDEX "MatchRevealConsent_roomId_matchId_idx" ON "MatchRevealConsent"("roomId", "matchId");
CREATE INDEX "RoomEvent_roomId_createdAt_idx" ON "RoomEvent"("roomId", "createdAt");
CREATE UNIQUE INDEX "RoomResult_roomId_key" ON "RoomResult"("roomId");
CREATE UNIQUE INDEX "DiagnosticConsent_roomId_key" ON "DiagnosticConsent"("roomId");
CREATE UNIQUE INDEX "AdminSession_tokenHash_key" ON "AdminSession"("tokenHash");
CREATE INDEX "AdminSession_expiresAt_idx" ON "AdminSession"("expiresAt");
CREATE INDEX "AdminSession_revokedAt_idx" ON "AdminSession"("revokedAt");
CREATE INDEX "AdminDataGrant_roomId_expiresAt_idx" ON "AdminDataGrant"("roomId", "expiresAt");
CREATE INDEX "AdminDataGrant_adminSessionId_idx" ON "AdminDataGrant"("adminSessionId");
CREATE INDEX "AuditLog_roomId_createdAt_idx" ON "AuditLog"("roomId", "createdAt");
CREATE INDEX "AuditLog_adminId_createdAt_idx" ON "AuditLog"("adminId", "createdAt");

ALTER TABLE "Participant" ADD CONSTRAINT "Participant_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InviteToken" ADD CONSTRAINT "InviteToken_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ParticipantSession" ADD CONSTRAINT "ParticipantSession_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "Participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MatchRevealConsent" ADD CONSTRAINT "MatchRevealConsent_participantId_fkey" FOREIGN KEY ("participantId") REFERENCES "Participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RoomEvent" ADD CONSTRAINT "RoomEvent_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RoomResult" ADD CONSTRAINT "RoomResult_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DiagnosticConsent" ADD CONSTRAINT "DiagnosticConsent_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DiagnosticConsent" ADD CONSTRAINT "DiagnosticConsent_grantedByParticipantId_fkey" FOREIGN KEY ("grantedByParticipantId") REFERENCES "Participant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AdminDataGrant" ADD CONSTRAINT "AdminDataGrant_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AdminDataGrant" ADD CONSTRAINT "AdminDataGrant_adminSessionId_fkey" FOREIGN KEY ("adminSessionId") REFERENCES "AdminSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_adminSessionId_fkey" FOREIGN KEY ("adminSessionId") REFERENCES "AdminSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;
