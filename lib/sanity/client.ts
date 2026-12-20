import "server-only";
import { createClient } from "next-sanity";
const token = process.env.SANITY_API_READ_TOKEN || undefined;
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
/** False until NEXT_PUBLIC_SANITY_PROJECT_ID is set. While false the site runs with no listings instead of crashing. */
export const sanityConfigured = Boolean(projectId);
/** perspective "published": draft documents are never returned. Token (if any) is server-only. */
export const client = createClient({
  projectId: projectId || "unconfigured", dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2025-01-01", useCdn: !token, perspective: "published", token,
});
export const sanityFetch = <T,>(query: string, params: Record<string, unknown> = {}, fallback?: T): Promise<T> =>
  sanityConfigured ? client.fetch<T>(query, params, { next: { revalidate: 60, tags: ["property"] } }) : Promise.resolve(fallback as T);
