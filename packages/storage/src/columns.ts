import { c } from "@foundry/database/factory";

/**
 * The domain columns of the file tables for any database, matching `./schema/files.ts`. Spread each into the app's own
 * `defineTable` with `c.updatable("fsy" | "fap" | "fsk")`. The app adds the `parent_id` self reference (cascade), the four
 * indexes on `files_file_system`, a unique on `files_secured_access_key.access_key`, and checks limiting `resource_type`
 * to "static" | "secured" and `file_type` to "file" | "directory" (the Postgres enums).
 */
export const FILE_RESOURCE_TYPES = ["static", "secured"] as const;
export const FILE_SYSTEM_NODE_TYPES = ["file", "directory"] as const;

export const fileSystemColumns = () => ({
  resourceType: c.string("resource_type", 16).notNull().default("static"),
  name: c.text("name").notNull(),
  fileType: c.string("file_type", 16).notNull().default("file"),
  size: c.time("size"),
  parentId: c.ref("parent_id"),
  path: c.string("path", 512).notNull().default(""),
});

export const filesAccessPathColumns = () => ({
  resourceType: c.string("resource_type", 16).notNull().default("static"),
  /** RoleValue: admin | member | user; null = any role. */
  accessName: c.text("access_name"),
  writeAccess: c.bool("write_access").notNull().default(false),
  path: c.text("path").notNull().default(""),
  allowSubPathAccess: c.bool("allow_sub_path_access").notNull().default(true),
});

export const filesSecuredAccessKeyColumns = () => ({
  path: c.text("path").notNull(),
  accessKey: c.string("access_key", 128).notNull(),
  /** Epoch ms. */
  accessTill: c.time("access_till").notNull(),
  accessLimit: c.time("access_limit"),
  accessedCount: c.time("accessed_count").notNull().default(0),
});
