import mongoose from "mongoose";
import { requireEnv } from "./env";

// Cache the connection across hot reloads / serverless invocations.
const globalCache = globalThis as typeof globalThis & {
  _mongooseConn?: Promise<typeof mongoose>;
};

export function connectDb(): Promise<typeof mongoose> {
  if (!globalCache._mongooseConn) {
    globalCache._mongooseConn = mongoose.connect(requireEnv("MONGODB_URI"), {
      serverSelectionTimeoutMS: 5000,
    });
  }
  return globalCache._mongooseConn;
}
