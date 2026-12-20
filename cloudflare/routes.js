// The app's screens. Any other path that isn't a file answers 404 (with the app's not-found page).
// Same list as services/pages.ts; tests/routes.test.ts fails if they differ.
export const APP_ROUTES = /^\/(|home|scan|dashboard|calculator|chat|globe|guide|materials|marketplace|about|contact|your-data)\/?$/;
