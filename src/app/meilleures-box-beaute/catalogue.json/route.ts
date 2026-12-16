import { getBeautyBoxCatalog } from "@/lib/beauty-box-catalog";
import { paris } from "@/lib/box-plans";
export const dynamic = "force-static";
export function GET() {
  return Response.json(getBeautyBoxCatalog(paris()));
}
