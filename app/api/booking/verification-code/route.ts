import { requestVerificationCode } from "@/lib/altegio/booking";
import {
  bookingErrorResponse,
  bookingJson,
  readJsonBody,
} from "@/lib/altegio/route-response";
import { parseFullName, parsePhone } from "@/lib/altegio/validation";

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    await requestVerificationCode({
      phone: parsePhone(body.phone),
      fullname: parseFullName(body.fullname),
    });
    return bookingJson({ sent: true });
  } catch (error) {
    return bookingErrorResponse(error);
  }
}
