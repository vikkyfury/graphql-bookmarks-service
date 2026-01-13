# GraphQL Bookmarks Service

![CI](https://github.com/vikkyfury/graphql-bookmarks-service/actions/workflows/ci.yml/badge.svg)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

A backend-only GraphQL service for storing personal knowledge items (bookmarks) with tags and notes, backed by SQLite.

## Features
- GraphQL queries and mutations for bookmarks
- SQLite storage with automatic initialization
- Filtered pagination with total counts
- Cursor-based pagination with Relay-style connections
- Optional API key auth via `x-api-key`
- Seed script for sample data

## Setup

```bash
npm install
npm run seed
npm run dev
```

GraphQL server runs at `http://localhost:4000/`.

### Optional API Key

```bash
API_KEY=changeme npm run dev
```

Send the header `x-api-key: changeme` in requests.

## Example Queries

```graphql
query ListBookmarks {
  bookmarks(limit: 10, offset: 0) {
    id
    title
    url
    tags
    notes
    createdAt
  }
}
```

```graphql
query ByTag {
  bookmarksByTag(tag: "graphql") {
    id
    title
    url
    tags
  }
}
```

```graphql
query FilteredPage {
  bookmarksPage(limit: 5, offset: 0, filter: {
    tagsAny: ["graphql", "sqlite"]
    titleContains: "Docs"
  }) {
    totalCount
    hasMore
    items {
      id
      title
      tags
    }
  }
}
```

```graphql
query CursorPagination {
  bookmarksConnection(first: 2, filter: { tagsAny: ["graphql"] }) {
    totalCount
    pageInfo { endCursor hasNextPage }
    edges {
      cursor
      node { id title tags }
    }
  }
}
```

```graphql
mutation AddWithEdge {
  addBookmarkWithEdge(input: {
    title: "OpenAI"
    url: "https://openai.com"
    tags: ["ai"]
    notes: "Edge payload example"
  }) {
    bookmark { id title }
    edge { cursor node { id title } }
  }
}
```

```graphql
mutation AddBookmark {
  addBookmark(input: {
    title: "OpenAI"
    url: "https://openai.com"
    tags: ["ai", "research"]
    notes: "Primary site"
  }) {
    id
    title
  }
}
```

## Build

```bash
npm run build
npm start
```

## Tests

```bash
npm test
npm run test:coverage
```

## Environment
- `PORT` (default: 4000)
- `DB_PATH` (default: `./data/bookmarks.db`)
- `API_KEY` (optional)

## Resume Notes
- GraphQL service with filtered pagination, cursor-based connections, and mutation edge payloads.
- SQLite-backed persistence with typed resolvers and input validation.
- Containerized build and test coverage for consistent deployment.

## Docker

```bash
docker build -t graphql-bookmarks .
docker run -p 4000:4000 graphql-bookmarks
```
