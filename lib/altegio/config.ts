// Server-only configuration for the Altegio Online Booking API.
// These variables are deliberately NOT prefixed with NEXT_PUBLIC_, so the
// partner token is never bundled into browser JavaScript.

const DEFAULT_API_BASE = "https://api.alteg.io/api/v1";

export type AltegioConfig = {
  apiBase: string;
  partnerToken: string;
  locationId: number;
};

export class AltegioNotConfiguredError extends Error {
  constructor() {
    super("Altegio online booking is not configured.");
    this.name = "AltegioNotConfiguredError";
  }
}

function parseLocationId(value: string | undefined): number | null {
  if (!value || !/^\d+$/.test(value.trim())) return null;
  const id = Number(value.trim());
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/** True when the production environment supplies a partner token and location. */
export function isAltegioConfigured(): boolean {
  return Boolean(
    process.env.ALTEGIO_PARTNER_TOKEN?.trim() &&
      parseLocationId(process.env.ALTEGIO_LOCATION_ID) !== null,
  );
}

export function getAltegioConfig(): AltegioConfig {
  const partnerToken = process.env.ALTEGIO_PARTNER_TOKEN?.trim();
  const locationId = parseLocationId(process.env.ALTEGIO_LOCATION_ID);
  if (!partnerToken || locationId === null) {
    throw new AltegioNotConfiguredError();
  }
  const apiBase = (process.env.ALTEGIO_API_BASE?.trim() || DEFAULT_API_BASE).replace(
    /\/+$/,
    "",
  );
  return { apiBase, partnerToken, locationId };
}
