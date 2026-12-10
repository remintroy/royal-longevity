import { createAppointment } from "@/lib/altegio/booking";
import {
  bookingErrorResponse,
  bookingJson,
  readJsonBody,
} from "@/lib/altegio/route-response";
import {
  parseComment,
  parseDateTime,
  parseEmail,
  parseFullName,
  parsePhone,
  parseServiceIds,
  parseStaffId,
  parseVerificationCode,
} from "@/lib/altegio/validation";

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const serviceIds = parseServiceIds(
      Array.isArray(body.serviceIds) ? body.serviceIds.map(String) : [],
    );
    const staffId = parseStaffId(
      body.staffId === undefined || body.staffId === null ? null : String(body.staffId),
    );
    const record = await createAppointment({
      serviceIds,
      staffId,
      datetime: parseDateTime(body.datetime),
      phone: parsePhone(body.phone),
      fullname: parseFullName(body.fullname),
      email: parseEmail(body.email),
      comment: parseComment(body.comment),
      code: body.code === undefined || body.code === "" ? undefined : parseVerificationCode(body.code),
    });
    return bookingJson({ booked: true, recordId: record.record_id });
  } catch (error) {
    return bookingErrorResponse(error);
  }
}
