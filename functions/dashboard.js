import { adminDashboard } from "./lib/admin-dashboard.js";

export async function onRequest(context) {
  return adminDashboard(context);
}
