import type { Context } from "../types.js";
import {
  getBookmarkById,
  listBookmarks,
  listBookmarksByTag,
  listBookmarksFiltered,
  countBookmarksFiltered,
  listBookmarksConnection
} from "../models/bookmark.js";

export const queryResolvers = {
  bookmarks: (
    _: unknown,
    args: { limit?: number; offset?: number },
    context: Context
  ) => {
    const limit = args.limit ?? 50;
    const offset = args.offset ?? 0;
    return listBookmarks(context.db, limit, offset);
  },
  bookmark: (_: unknown, args: { id: string }, context: Context) => {
    return getBookmarkById(context.db, args.id);
  },
  bookmarksByTag: (
    _: unknown,
    args: { tag: string; limit?: number; offset?: number },
    context: Context
  ) => {
    const limit = args.limit ?? 50;
    const offset = args.offset ?? 0;
    return listBookmarksByTag(context.db, args.tag, limit, offset);
  },
  bookmarksPage: (
    _: unknown,
    args: {
      limit?: number;
      offset?: number;
      filter?: {
        tagsAny?: string[] | null;
        tagsAll?: string[] | null;
        titleContains?: string | null;
        urlContains?: string | null;
      } | null;
    },
    context: Context
  ) => {
    const limit = args.limit ?? 50;
    const offset = args.offset ?? 0;
    const items = listBookmarksFiltered(context.db, args.filter, limit, offset);
    const totalCount = countBookmarksFiltered(context.db, args.filter);
    return {
      items,
      totalCount,
      hasMore: offset + items.length < totalCount
    };
  },
  bookmarksConnection: (
    _: unknown,
    args: {
      first?: number;
      after?: string | null;
      filter?: {
        tagsAny?: string[] | null;
        tagsAll?: string[] | null;
        titleContains?: string | null;
        urlContains?: string | null;
      } | null;
    },
    context: Context
  ) => {
    const first = args.first ?? 20;
    const result = listBookmarksConnection(
      context.db,
      args.filter,
      first,
      args.after
    );
    return {
      edges: result.edges,
      pageInfo: {
        endCursor: result.endCursor,
        hasNextPage: result.hasNextPage
      },
      totalCount: result.totalCount
    };
  }
};
