import { GraphQLError } from "graphql";
import type { Context } from "../types.js";
import type { BookmarkInput } from "../models/bookmark.js";
import {
  bookmarkToEdge,
  createBookmark,
  updateBookmark,
  deleteBookmark
} from "../models/bookmark.js";

const validateBookmarkInput = (input: BookmarkInput) => {
  if (!input.title || input.title.trim().length === 0) {
    throw new GraphQLError("Title is required.", {
      extensions: { code: "BAD_USER_INPUT" }
    });
  }
  if (!input.url || input.url.trim().length === 0) {
    throw new GraphQLError("URL is required.", {
      extensions: { code: "BAD_USER_INPUT" }
    });
  }
  try {
    const parsed = new URL(input.url.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Invalid protocol");
    }
  } catch {
    throw new GraphQLError("URL must be http or https.", {
      extensions: { code: "BAD_USER_INPUT" }
    });
  }
};

export const mutationResolvers = {
  addBookmark: (
    _: unknown,
    args: { input: BookmarkInput },
    context: Context
  ) => {
    validateBookmarkInput(args.input);
    return createBookmark(context.db, args.input);
  },
  updateBookmark: (
    _: unknown,
    args: { id: string; input: BookmarkInput },
    context: Context
  ) => {
    validateBookmarkInput(args.input);
    return updateBookmark(context.db, args.id, args.input);
  },
  deleteBookmark: (
    _: unknown,
    args: { id: string },
    context: Context
  ) => {
    return deleteBookmark(context.db, args.id);
  },
  addBookmarkWithEdge: (
    _: unknown,
    args: { input: BookmarkInput },
    context: Context
  ) => {
    validateBookmarkInput(args.input);
    const bookmark = createBookmark(context.db, args.input);
    return {
      bookmark,
      edge: bookmarkToEdge(bookmark)
    };
  },
  updateBookmarkWithEdge: (
    _: unknown,
    args: { id: string; input: BookmarkInput },
    context: Context
  ) => {
    validateBookmarkInput(args.input);
    const bookmark = updateBookmark(context.db, args.id, args.input);
    if (!bookmark) return null;
    return {
      bookmark,
      edge: bookmarkToEdge(bookmark)
    };
  },
  deleteBookmarkWithEdge: (
    _: unknown,
    args: { id: string },
    context: Context
  ) => {
    const success = deleteBookmark(context.db, args.id);
    return { deletedId: args.id, success };
  }
};
