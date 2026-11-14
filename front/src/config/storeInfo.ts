// PLACEHOLDERS. Replace every "[REPLACE: ...]" with real business information.
// Later this should come from Store settings (admin). Before launch, search the
// project for "[REPLACE" and make sure nothing is left.
export const storeInfo = {
  legalName: "[REPLACE: legal business name]",
  tradingName: "[REPLACE: trading name]",
  address: "[REPLACE: registered business address]",
  email: "[REPLACE: support email address]",
  phone: "[REPLACE: support phone number, or remove]",
  hours: "[REPLACE: support hours]",
  registrationNumber: "[REPLACE: company registration number]",
  taxNumber: "[REPLACE: VAT or tax number, if applicable]",
};

export const hasRealEmail = (): boolean =>
  !storeInfo.email.startsWith("[REPLACE");
