import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";

const convexUrl = process.env.CONVEX_URL || process.env.NEXT_PUBLIC_CONVEX_URL;
const client = new ConvexHttpClient(convexUrl);
const id = await client.mutation(api.meetings.create, {
  title: "Firecrawl Probe",
  source: "note",
  status: "ready",
});
try {
  const res = await client.action(api.context.importUrl, {
    meetingId: id,
    url: "https://en.wikipedia.org/wiki/Minutes",
  });
  console.log("FIRECRAWL V2 OK:", JSON.stringify(res));
} finally {
  await client.mutation(api.meetings.removePermanently, { id });
  console.log("Cleaned up Firecrawl probe meeting.");
}
