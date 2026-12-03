// Entry point for the backend, like server.js in an Express app.
// Cloudflare runs this file for every request to /api/*, and the
// [[route]] file name means "match any path under /api".
// It hands each request to the Hono app in server/app.js.
import { handle } from "hono/cloudflare-pages";
import app from "#app";

export const onRequest = handle(app);
