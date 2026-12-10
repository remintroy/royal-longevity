import { fetchBookableServices } from "@/lib/altegio/booking";
import { bookingErrorResponse, bookingJson } from "@/lib/altegio/route-response";

export async function GET() {
  try {
    return bookingJson(await fetchBookableServices());
  } catch (error) {
    return bookingErrorResponse(error);
  }
}
