import { ApolloServer } from "@apollo/server";
import type Database from "better-sqlite3";
import { typeDefs } from "./schema.js";
import { queryResolvers } from "./resolvers/query.js";
import { mutationResolvers } from "./resolvers/mutation.js";
import type { Context } from "./types.js";

export const createApolloServer = () => {
  return new ApolloServer<Context>({
    typeDefs,
    resolvers: {
      Query: queryResolvers,
      Mutation: mutationResolvers
    }
  });
};

export const createContext = (db: Database.Database): Context => ({ db });
