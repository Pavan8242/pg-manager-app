/**
 * add-license.js — CLI script to add a license key to Cloudflare KV
 *
 * Usage:
 *   node scripts/add-license.js <KEY> <SCHOOL_NAME> [plan] [days]
 *
 * Examples:
 *   node scripts/add-license.js SM25-ABCD-1234-WXYZ "Sunrise School" annual 365
 *   node scripts/add-license.js SM25-TEST-0000-TEST "Test School" trial 30
 *
 * This script generates the wrangler command you need to run.
 * (Wrangler CLI must be installed and authenticated)
 */

const [,, key, schoolName, plan = "annual", days = "365"] = process.argv;

if (!key || !schoolName) {
  console.error("Usage: node scripts/add-license.js <KEY> <SCHOOL_NAME> [plan] [days]");
  process.exit(1);
}

const license = {
  schoolName:  schoolName,
  plan:        plan,
  durationDays: parseInt(days, 10),
  createdAt:   new Date().toISOString().split("T")[0],
  used:        false,
  activatedAt: null,
  expiresAt:   null,
  deviceId:    null,
};

const value = JSON.stringify(license);

console.log("\n── License Key Details ──────────────────────────────");
console.log(`Key:         ${key.toUpperCase()}`);
console.log(`School:      ${schoolName}`);
console.log(`Plan:        ${plan}`);
console.log(`Duration:    ${days} days`);
console.log(`Created:     ${license.createdAt}`);
console.log("\n── Run this command to add it to KV ─────────────────");
console.log(`wrangler kv key put --binding=LICENSE_KEYS "${key.toUpperCase()}" '${value}'\n`);
console.log("── Or run it directly from this folder: ─────────────");
console.log(`npx wrangler kv key put --binding=LICENSE_KEYS "${key.toUpperCase()}" '${value}'\n`);
