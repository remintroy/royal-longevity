import { fetchTeamMembers } from "@/lib/altegio/booking";
import { bookingErrorResponse, bookingJson } from "@/lib/altegio/route-response";
import { parseServiceIds } from "@/lib/altegio/validation";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const serviceIds = parseServiceIds(searchParams.getAll("service_ids"));
    return bookingJson({ teamMembers: await fetchTeamMembers(serviceIds) });
  } catch (error) {
    return bookingErrorResponse(error);
  }
}
