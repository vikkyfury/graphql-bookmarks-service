import { v4 as uuidv4 } from "uuid";
import type Database from "better-sqlite3";

export type Bookmark = {
  id: string;
  title: string;
  url: string;
  tags: string[];
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type BookmarkEdge = {
  cursor: string;
  node: Bookmark;
};

export type BookmarkInput = {
  title: string;
  url: string;
  tags?: string[] | null;
  notes?: string | null;
};

export type BookmarkFilter = {
  tagsAny?: string[] | null;
  tagsAll?: string[] | null;
  titleContains?: string | null;
  urlContains?: string | null;
};

type BookmarkRow = {
  id: string;
  title: string;
  url: string;
  tags: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

const normalizeTags = (tags: string[] | null | undefined): string[] => {
  if (!tags || tags.length === 0) return [];
  const normalized = tags
    .map((tag) => tag.trim().toLowerCase())
    .filter((tag) => tag.length > 0);
  return Array.from(new Set(normalized));
};

const normalizeFilterTags = (
  tags: string[] | null | undefined
): string[] => {
  return normalizeTags(tags);
};

const serializeTags = (tags: string[] | null | undefined): string => {
  return JSON.stringify(normalizeTags(tags));
};

const deserializeTags = (tags: string): string[] => {
  try {
    const parsed = JSON.parse(tags);
    if (Array.isArray(parsed)) {
      return parsed.filter((tag) => typeof tag === "string");
    }
  } catch {
    // ignore JSON parse issues and fall through
  }
  return [];
};

const rowToBookmark = (row: BookmarkRow): Bookmark => ({
  id: row.id,
  title: row.title,
  url: row.url,
  tags: deserializeTags(row.tags),
  notes: row.notes,
  createdAt: row.created_at,
  updatedAt: row.updated_at
});

const buildFilterWhere = (filter?: BookmarkFilter | null) => {
  const clauses: string[] = [];
  const params: Array<string> = [];

  if (!filter) {
    return { clauses, params };
  }

  if (filter.titleContains && filter.titleContains.trim().length > 0) {
    clauses.push("title LIKE ?");
    params.push(`%${filter.titleContains.trim()}%`);
  }

  if (filter.urlContains && filter.urlContains.trim().length > 0) {
    clauses.push("url LIKE ?");
    params.push(`%${filter.urlContains.trim()}%`);
  }

  const tagsAny = normalizeFilterTags(filter.tagsAny);
  if (tagsAny.length > 0) {
    const anyClauses = tagsAny.map(() => "tags LIKE ?");
    clauses.push(`(${anyClauses.join(" OR ")})`);
    for (const tag of tagsAny) {
      params.push(`%\"${tag}\"%`);
    }
  }

  const tagsAll = normalizeFilterTags(filter.tagsAll);
  if (tagsAll.length > 0) {
    for (const tag of tagsAll) {
      clauses.push("tags LIKE ?");
      params.push(`%\"${tag}\"%`);
    }
  }

  return { clauses, params };
};

const buildWhereClause = (clauses: string[]): string => {
  if (clauses.length === 0) return "";
  return `WHERE ${clauses.join(" AND ")}`;
};

const encodeCursor = (bookmark: Bookmark): string => {
  const payload = JSON.stringify({
    createdAt: bookmark.createdAt,
    id: bookmark.id
  });
  return Buffer.from(payload, "utf8").toString("base64");
};

const decodeCursor = (cursor: string): { createdAt: string; id: string } | null => {
  try {
    const decoded = Buffer.from(cursor, "base64").toString("utf8");
    const parsed = JSON.parse(decoded) as { createdAt?: string; id?: string };
    if (!parsed.createdAt || !parsed.id) return null;
    return { createdAt: parsed.createdAt, id: parsed.id };
  } catch {
    return null;
  }
};

export const bookmarkToEdge = (bookmark: Bookmark): BookmarkEdge => ({
  node: bookmark,
  cursor: encodeCursor(bookmark)
});

export const listBookmarks = (
  db: Database.Database,
  limit = 50,
  offset = 0
): Bookmark[] => {
  const stmt = db.prepare<[number, number], BookmarkRow>(
    `SELECT * FROM bookmarks ORDER BY created_at DESC LIMIT ? OFFSET ?`
  );
  return stmt.all(limit, offset).map(rowToBookmark);
};

export const getBookmarkById = (
  db: Database.Database,
  id: string
): Bookmark | null => {
  const stmt = db.prepare<[string], BookmarkRow>(
    `SELECT * FROM bookmarks WHERE id = ?`
  );
  const row = stmt.get(id);
  return row ? rowToBookmark(row) : null;
};

export const listBookmarksByTag = (
  db: Database.Database,
  tag: string,
  limit = 50,
  offset = 0
): Bookmark[] => {
  const normalizedTag = tag.trim().toLowerCase();
  const stmt = db.prepare<[string, number, number], BookmarkRow>(
    `SELECT * FROM bookmarks WHERE tags LIKE ? ORDER BY created_at DESC LIMIT ? OFFSET ?`
  );
  return stmt
    .all(`%"${normalizedTag}"%`, limit, offset)
    .map(rowToBookmark);
};

export const listBookmarksFiltered = (
  db: Database.Database,
  filter: BookmarkFilter | null | undefined,
  limit = 50,
  offset = 0
): Bookmark[] => {
  const { clauses, params } = buildFilterWhere(filter);
  const where = buildWhereClause(clauses);
  const sql = `SELECT * FROM bookmarks ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`;
  const stmt = db.prepare<unknown[], BookmarkRow>(sql);
  return stmt.all(...params, limit, offset).map(rowToBookmark);
};

export const countBookmarksFiltered = (
  db: Database.Database,
  filter: BookmarkFilter | null | undefined
): number => {
  const { clauses, params } = buildFilterWhere(filter);
  const where = buildWhereClause(clauses);
  const sql = `SELECT COUNT(*) as count FROM bookmarks ${where}`;
  const stmt = db.prepare<unknown[], { count: number }>(sql);
  const row = stmt.get(...params);
  return row?.count ?? 0;
};

export const listBookmarksConnection = (
  db: Database.Database,
  filter: BookmarkFilter | null | undefined,
  first = 20,
  after?: string | null
): {
  edges: BookmarkEdge[];
  totalCount: number;
  hasNextPage: boolean;
  endCursor: string | null;
} => {
  const { clauses, params } = buildFilterWhere(filter);
  const cursor = after ? decodeCursor(after) : null;
  if (cursor) {
    clauses.push("(created_at < ? OR (created_at = ? AND id < ?))");
    params.push(cursor.createdAt, cursor.createdAt, cursor.id);
  }
  const where = buildWhereClause(clauses);
  const sql = `SELECT * FROM bookmarks ${where} ORDER BY created_at DESC, id DESC LIMIT ?`;
  const stmt = db.prepare<unknown[], BookmarkRow>(sql);
  const rows = stmt.all(...params, first + 1);
  const items = rows.slice(0, first).map(rowToBookmark);
  const hasNextPage = rows.length > first;
  const edges = items.map((item) => bookmarkToEdge(item));
  const endCursor = edges.length > 0 ? edges[edges.length - 1].cursor : null;
  const totalCount = countBookmarksFiltered(db, filter);
  return { edges, totalCount, hasNextPage, endCursor };
};

export const createBookmark = (
  db: Database.Database,
  input: BookmarkInput
): Bookmark => {
  const now = new Date().toISOString();
  const id = uuidv4();
  const stmt = db.prepare(
    `INSERT INTO bookmarks (id, title, url, tags, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  stmt.run(
    id,
    input.title.trim(),
    input.url.trim(),
    serializeTags(input.tags),
    input.notes?.trim() || null,
    now,
    now
  );
  return {
    id,
    title: input.title.trim(),
    url: input.url.trim(),
    tags: normalizeTags(input.tags),
    notes: input.notes?.trim() || null,
    createdAt: now,
    updatedAt: now
  };
};

export const updateBookmark = (
  db: Database.Database,
  id: string,
  input: BookmarkInput
): Bookmark | null => {
  const existing = getBookmarkById(db, id);
  if (!existing) return null;
  const now = new Date().toISOString();
  const title = input.title.trim();
  const url = input.url.trim();
  const tags = serializeTags(input.tags);
  const notes = input.notes?.trim() || null;

  const stmt = db.prepare(
    `UPDATE bookmarks
     SET title = ?, url = ?, tags = ?, notes = ?, updated_at = ?
     WHERE id = ?`
  );
  stmt.run(title, url, tags, notes, now, id);
  return {
    ...existing,
    title,
    url,
    tags: normalizeTags(input.tags),
    notes,
    updatedAt: now
  };
};

export const deleteBookmark = (db: Database.Database, id: string): boolean => {
  const stmt = db.prepare(`DELETE FROM bookmarks WHERE id = ?`);
  const result = stmt.run(id);
  return result.changes > 0;
};
