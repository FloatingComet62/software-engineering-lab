import { Database } from "bun:sqlite";
import { betterAuth } from "better-auth";
import { config } from "./lib/config";

const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
const google = clientId && clientSecret ? { clientId, clientSecret } : undefined;
export const googleSignInEnabled = Boolean(google);

export const auth = betterAuth({
  database: new Database(config.authFile),
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: google ? { google } : {},
  trustedOrigins: config.frontendUrls,
});
