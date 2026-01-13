export const typeDefs = `#graphql
  type Bookmark {
    id: ID!
    title: String!
    url: String!
    tags: [String!]!
    notes: String
    createdAt: String!
    updatedAt: String!
  }

  input BookmarkInput {
    title: String!
    url: String!
    tags: [String!]
    notes: String
  }

  input BookmarkFilter {
    tagsAny: [String!]
    tagsAll: [String!]
    titleContains: String
    urlContains: String
  }

  type BookmarkPage {
    items: [Bookmark!]!
    totalCount: Int!
    hasMore: Boolean!
  }

  type BookmarkEdge {
    cursor: String!
    node: Bookmark!
  }

  type PageInfo {
    endCursor: String
    hasNextPage: Boolean!
  }

  type BookmarkConnection {
    edges: [BookmarkEdge!]!
    pageInfo: PageInfo!
    totalCount: Int!
  }

  type BookmarkMutationPayload {
    bookmark: Bookmark!
    edge: BookmarkEdge!
  }

  type DeleteBookmarkPayload {
    deletedId: ID!
    success: Boolean!
  }

  type Query {
    bookmarks(limit: Int, offset: Int): [Bookmark!]!
    bookmark(id: ID!): Bookmark
    bookmarksByTag(tag: String!, limit: Int, offset: Int): [Bookmark!]!
    bookmarksPage(limit: Int, offset: Int, filter: BookmarkFilter): BookmarkPage!
    bookmarksConnection(first: Int, after: String, filter: BookmarkFilter): BookmarkConnection!
  }

  type Mutation {
    addBookmark(input: BookmarkInput!): Bookmark!
    updateBookmark(id: ID!, input: BookmarkInput!): Bookmark
    deleteBookmark(id: ID!): Boolean!
    addBookmarkWithEdge(input: BookmarkInput!): BookmarkMutationPayload!
    updateBookmarkWithEdge(id: ID!, input: BookmarkInput!): BookmarkMutationPayload
    deleteBookmarkWithEdge(id: ID!): DeleteBookmarkPayload!
  }
`;
