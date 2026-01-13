import type Database from "better-sqlite3";

export type Context = {
  db: Database.Database;
};
