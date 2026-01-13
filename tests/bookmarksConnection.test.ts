import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createApolloServer, createContext } from "../src/server.js";
import { initDb, openDb } from "../src/db/connection.js";
import { createBookmark } from "../src/models/bookmark.js";

const CONNECTION_QUERY = `#graphql
  query Connection($first: Int!, $after: String, $filter: BookmarkFilter) {
    bookmarksConnection(first: $first, after: $after, filter: $filter) {
      totalCount
      pageInfo { endCursor hasNextPage }
      edges { cursor node { id title tags } }
    }
  }
`;

const ADD_WITH_EDGE = `#graphql
  mutation AddWithEdge($input: BookmarkInput!) {
    addBookmarkWithEdge(input: $input) {
      bookmark { id title }
      edge { cursor node { id title } }
    }
  }
`;

describe("bookmarksConnection", () => {
  const db = openDb(":memory:");
  const server = createApolloServer();

  beforeAll(async () => {
    initDb(db);
    await server.start();

    createBookmark(db, {
      title: "GraphQL Docs",
      url: "https://spec.graphql.org/",
      tags: ["graphql", "spec"],
      notes: "Spec"
    });
    createBookmark(db, {
      title: "SQLite Docs",
      url: "https://www.sqlite.org/docs.html",
      tags: ["sqlite", "database"],
      notes: "SQLite"
    });
    createBookmark(db, {
      title: "Node Docs",
      url: "https://nodejs.org/en/docs",
      tags: ["node", "runtime"],
      notes: "Node"
    });
  });

  afterAll(async () => {
    await server.stop();
    db.close();
  });

  it("paginates with cursors", async () => {
    const firstResult = await server.executeOperation(
      {
        query: CONNECTION_QUERY,
        variables: { first: 2 }
      },
      { contextValue: createContext(db) }
    );

    expect(firstResult.body.kind).toBe("single");
    if (firstResult.body.kind !== "single") return;

    const page1 = firstResult.body.singleResult.data?.bookmarksConnection;
    expect(page1.totalCount).toBe(3);
    expect(page1.pageInfo.hasNextPage).toBe(true);
    expect(page1.edges).toHaveLength(2);

    const secondResult = await server.executeOperation(
      {
        query: CONNECTION_QUERY,
        variables: { first: 2, after: page1.pageInfo.endCursor }
      },
      { contextValue: createContext(db) }
    );

    expect(secondResult.body.kind).toBe("single");
    if (secondResult.body.kind !== "single") return;

    const page2 = secondResult.body.singleResult.data?.bookmarksConnection;
    expect(page2.pageInfo.hasNextPage).toBe(false);
    expect(page2.edges).toHaveLength(1);

    const ids = new Set([
      ...page1.edges.map((edge: { node: { id: string } }) => edge.node.id),
      ...page2.edges.map((edge: { node: { id: string } }) => edge.node.id)
    ]);
    expect(ids.size).toBe(3);
  });

  it("filters with tagsAll", async () => {
    const result = await server.executeOperation(
      {
        query: CONNECTION_QUERY,
        variables: { first: 5, filter: { tagsAll: ["graphql"] } }
      },
      { contextValue: createContext(db) }
    );

    expect(result.body.kind).toBe("single");
    if (result.body.kind !== "single") return;

    const page = result.body.singleResult.data?.bookmarksConnection;
    expect(page.totalCount).toBe(1);
    expect(page.edges).toHaveLength(1);
    expect(page.edges[0].node.tags).toContain("graphql");
  });

  it("returns edge payload on addBookmarkWithEdge", async () => {
    const result = await server.executeOperation(
      {
        query: ADD_WITH_EDGE,
        variables: {
          input: {
            title: "OpenAI",
            url: "https://openai.com",
            tags: ["ai"]
          }
        }
      },
      { contextValue: createContext(db) }
    );

    expect(result.body.kind).toBe("single");
    if (result.body.kind !== "single") return;

    const payload = result.body.singleResult.data?.addBookmarkWithEdge;
    expect(payload.bookmark.id).toBeTruthy();
    expect(payload.edge.cursor).toBeTruthy();
    expect(payload.edge.node.id).toBe(payload.bookmark.id);
  });
});
