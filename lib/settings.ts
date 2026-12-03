// Site-wide switches. When the admin panel is added these come from the `website_settings` table.
export const SETTINGS = {
  showPrices: true, // false hides every price and replaces it with an enquiry button
  enquiryOnly: false,
  floatingWhatsApp: true,
};
export type Settings = typeof SETTINGS;
