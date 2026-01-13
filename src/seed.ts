import { initDb, openDb } from "./db/connection.js";
import { createBookmark } from "./models/bookmark.js";

const db = openDb();
initDb(db);

const countRow = db.prepare("SELECT COUNT(*) as count FROM bookmarks").get() as {
  count: number;
};

if (countRow.count > 0) {
  console.log("Seed skipped: bookmarks table already has data.");
  process.exit(0);
}

const samples = [
  {
    title: "Apollo Server Docs",
    url: "https://www.apollographql.com/docs/apollo-server/",
    tags: ["graphql", "apollo", "docs"],
    notes: "GraphQL server reference"
  },
  {
    title: "SQLite Documentation",
    url: "https://www.sqlite.org/docs.html",
    tags: ["sqlite", "database"],
    notes: "SQLite official docs"
  },
  {
    title: "TypeScript Handbook",
    url: "https://www.typescriptlang.org/docs/",
    tags: ["typescript", "language"],
    notes: "TS core concepts"
  },
  {
    title: "GraphQL Spec",
    url: "https://spec.graphql.org/",
    tags: ["graphql", "spec"],
    notes: "GraphQL specification"
  },
  {
    title: "Node.js Guides",
    url: "https://nodejs.org/en/docs/guides",
    tags: ["node", "runtime"],
    notes: "Node.js official guides"
  }
];

for (const sample of samples) {
  createBookmark(db, sample);
}

console.log(`Seeded ${samples.length} bookmarks.`);
