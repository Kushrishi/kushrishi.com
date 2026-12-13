import { handlePost, handleStatus } from "@/server/ask/core";
import { corpusTopics, relevantPassages } from "@/server/harbor/retrieval";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export function GET() {
  return handleStatus(process.env);
}

export function POST(request: Request) {
  return handlePost(request, { env: process.env, fetch, retrieve: relevantPassages, topics: corpusTopics });
}
