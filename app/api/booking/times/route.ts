import { fetchAvailableTimes } from "@/lib/altegio/booking";
import { bookingErrorResponse, bookingJson } from "@/lib/altegio/route-response";
import { parseDate, parseServiceIds, parseStaffId } from "@/lib/altegio/validation";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const serviceIds = parseServiceIds(searchParams.getAll("service_ids"));
    const staffId = parseStaffId(searchParams.get("staff_id"));
    const date = parseDate(searchParams.get("date"));
    return bookingJson({ slots: await fetchAvailableTimes({ serviceIds, staffId, date }) });
  } catch (error) {
    return bookingErrorResponse(error);
  }
}
