import { startStandaloneServer } from "@apollo/server/standalone";
import { GraphQLError } from "graphql";
import { initDb, openDb } from "./db/connection.js";
import type { Context } from "./types.js";
import { createApolloServer } from "./server.js";

const PORT = Number.parseInt(process.env.PORT || "4000", 10);
const API_KEY = process.env.API_KEY?.trim();

const db = openDb();
initDb(db);

const server = createApolloServer();

const { url } = await startStandaloneServer(server, {
  listen: { port: PORT },
  context: async ({ req }): Promise<Context> => {
    if (API_KEY) {
      const headerKey = req.headers["x-api-key"];
      if (headerKey !== API_KEY) {
        throw new GraphQLError("Unauthorized", {
          extensions: { code: "UNAUTHENTICATED" }
        });
      }
    }
    return { db };
  }
});

console.log(`GraphQL server ready at ${url}`);
