import { catalog } from "@/lib/search-catalog";
export const dynamic = "force-static";
export function GET() {
  return Response.json(catalog());
}
