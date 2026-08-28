import {
  sqliteTable,
  text,
  integer,
  uniqueIndex,
  index,
} from "drizzle-orm/sqlite-core";

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  role: text("role").notNull().default("viewer"),
});

export const session = sqliteTable("session", {
  id: text("id").primaryKey(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp_ms" }),
  refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp_ms" }),
  scope: text("scope"),
  password: text("password"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }),
});

export const camera = sqliteTable("camera", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  host: text("host").notNull(),
  port: integer("port").notNull().default(554),
  username: text("username").notNull().default("admin"),
  passwordEnc: text("password_enc").notNull(),
  quotaBytes: integer("quota_bytes").notNull(),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const channel = sqliteTable(
  "channel",
  {
    id: text("id").primaryKey(),
    cameraId: text("camera_id")
      .notNull()
      .references(() => camera.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    mtxPath: text("mtx_path").notNull(),
    recordUrl: text("record_url").notNull(),
    previewUrl: text("preview_url"),
    videoCodec: text("video_codec"),
    audioCodec: text("audio_codec"),
    width: integer("width"),
    height: integer("height"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (t) => ({
    mtxPathUq: uniqueIndex("channel_mtx_path_uq").on(t.mtxPath),
  }),
);

export const storageRoot = sqliteTable("storage_root", {
  id: text("id").primaryKey(),
  path: text("path").notNull().unique(),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(false),
  addedAt: integer("added_at", { mode: "timestamp" }).notNull(),
});

export const segment = sqliteTable(
  "segment",
  {
    id: text("id").primaryKey(),
    channelId: text("channel_id")
      .notNull()
      .references(() => channel.id, { onDelete: "cascade" }),
    storageRootId: text("storage_root_id")
      .notNull()
      .references(() => storageRoot.id),
    relPath: text("rel_path").notNull(),
    startedAt: integer("started_at", { mode: "timestamp" }).notNull(),
    durationSec: integer("duration_sec").notNull(),
    bytes: integer("bytes").notNull(),
  },
  (t) => ({
    chTime: index("segment_channel_started").on(t.channelId, t.startedAt),
    ch: index("segment_channel").on(t.channelId),
  }),
);

export const channelEvent = sqliteTable("channel_event", {
  id: text("id").primaryKey(),
  channelId: text("channel_id")
    .notNull()
    .references(() => channel.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  at: integer("at", { mode: "timestamp" }).notNull(),
});

export const setting = sqliteTable("setting", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
