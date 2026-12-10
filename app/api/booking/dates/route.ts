import { fetchAvailableDates } from "@/lib/altegio/booking";
import { bookingErrorResponse, bookingJson } from "@/lib/altegio/route-response";
import {
  BookingValidationError,
  parseDate,
  parseServiceIds,
  parseStaffId,
} from "@/lib/altegio/validation";

// Limits one lookup to roughly two months so the endpoint cannot be used to
// pull large date ranges.
const MAX_RANGE_DAYS = 62;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const serviceIds = parseServiceIds(searchParams.getAll("service_ids"));
    const staffId = parseStaffId(searchParams.get("staff_id"));
    const dateFrom = parseDate(searchParams.get("date_from"), "Start date");
    const dateTo = parseDate(searchParams.get("date_to"), "End date");
    const rangeDays =
      (Date.parse(dateTo) - Date.parse(dateFrom)) / 86_400_000;
    if (rangeDays < 0 || rangeDays > MAX_RANGE_DAYS) {
      throw new BookingValidationError("Choose a date range of up to two months.");
    }
    const dates = await fetchAvailableDates({ serviceIds, staffId, dateFrom, dateTo });
    return bookingJson({ dates });
  } catch (error) {
    return bookingErrorResponse(error);
  }
}
