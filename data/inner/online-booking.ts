import { localized } from "./localization";

/** Prices from Altegio are shown in this currency. Confirm with the business. */
export const onlineBookingCurrency = "AED";

/** Days ahead that guests can book online. */
export const onlineBookingWindowDays = 60;

export const onlineBookingUi = {
  steps: {
    service: localized("Service", "الخدمة"),
    specialist: localized("Specialist", "الأخصائية"),
    date: localized("Date", "التاريخ"),
    time: localized("Time", "الوقت"),
    details: localized("Your details", "بياناتكِ"),
  },
  back: localized("Back", "رجوع"),
  next: localized("Continue", "متابعة"),
  loading: localized("Loading availability…", "جارٍ تحميل المواعيد…"),
  loadFailed: localized(
    "We couldn’t load availability. Please try again.",
    "تعذّر تحميل المواعيد. يرجى المحاولة مرة أخرى.",
  ),
  retry: localized("Try again", "حاول مرة أخرى"),
  noSlots: localized(
    "No times are free on this day. Please choose another date.",
    "لا توجد أوقات متاحة في هذا اليوم. يرجى اختيار تاريخ آخر.",
  ),
  noDates: localized(
    "No dates are available for this selection in the next two months.",
    "لا توجد تواريخ متاحة لهذا الاختيار خلال الشهرين القادمين.",
  ),
  anySpecialist: localized("Any available specialist", "أي أخصائية متاحة"),
  anySpecialistHint: localized(
    "We’ll match you with the first available specialist.",
    "سنوفّر لكِ أول أخصائية متاحة.",
  ),
  from: localized("From", "ابتداءً من"),
  minutes: localized("min", "دقيقة"),
  name: localized("Full name", "الاسم الكامل"),
  phone: localized("Mobile number", "رقم الجوال"),
  phoneHint: localized(
    "International format, e.g. +971 50 123 4567.",
    "بالصيغة الدولية، مثل +971 50 123 4567.",
  ),
  email: localized("Email (optional)", "البريد الإلكتروني (اختياري)"),
  comment: localized("Notes (optional)", "ملاحظات (اختياري)"),
  sendCode: localized("Send SMS code", "إرسال رمز SMS"),
  codeSent: localized(
    "We’ve sent a code by SMS. Enter it below.",
    "أرسلنا رمزاً عبر الرسائل النصية. أدخليه أدناه.",
  ),
  code: localized("SMS code (if requested)", "رمز SMS (إن طُلب)"),
  confirm: localized("Confirm booking", "تأكيد الحجز"),
  submitting: localized("Booking…", "جارٍ الحجز…"),
  confirmedTitle: localized("Your appointment is booked", "تم تأكيد موعدكِ"),
  confirmedBody: localized(
    "Thank you. We look forward to welcoming you to Royal Longevity.",
    "شكراً لكِ. نتطلع إلى استقبالكِ في رويال لونجيفيتي.",
  ),
  whatsappFallback: localized(
    "Prefer to talk to us first? Continue on WhatsApp",
    "تفضلين التحدث معنا أولاً؟ تابعي عبر واتساب",
  ),
  invalidPhone: localized(
    "Enter your mobile number in international format.",
    "أدخلي رقم جوالكِ بالصيغة الدولية.",
  ),
  invalidName: localized("Enter your full name.", "أدخلي اسمكِ الكامل."),
};
