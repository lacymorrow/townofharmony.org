import { buildGuidelinesPdf } from "@/lib/community-center-guidelines-pdf";
import { getBuilderSettings } from "@/lib/town-settings-server";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET() {
  const settings = await getBuilderSettings();
  const pdf = buildGuidelinesPdf({
    phone: settings.contactInfo.phone,
    address: settings.contactInfo.address,
  });
  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="harmony-community-center-guidelines.pdf"',
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
