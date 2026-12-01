// Checks the vehicle lookup settings in .env.local and says, in plain words, what to change.
//
//   npm run check-lookup              checks the settings and signs in to DVSA
//   npm run check-lookup -- AB12CDE   also looks up that registration
//
// It never prints the client secret, the API key or the access token.

import { existsSync, readFileSync } from "node:fs";

const FILE = ".env.local";
const VEHICLE_URL = "https://history.mot.api.gov.uk/v1/trade/vehicles/registration";
const DEFAULT_SCOPE = "https://tapi.dvsa.gov.uk/.default";
const REQUIRED = ["MOT_CLIENT_ID", "MOT_CLIENT_SECRET", "MOT_API_KEY", "MOT_TOKEN_URL"];

const say = (text = "") => console.log(text);
const finish = (lines) => {
  say();
  say("WHAT TO DO");
  for (const line of lines) say("  " + line);
  say();
  process.exit(0);
};
const openFile = "Open the file with:  notepad .env.local";
const restart = "Then stop the site with Ctrl+C and start it again:  npm run dev";

/** Reads KEY=VALUE lines the way Next.js does: the last one wins, quotes are removed. */
function readSettings(text) {
  const values = {};
  const counts = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const equals = line.indexOf("=");
    if (equals === -1) continue;
    const name = line.slice(0, equals).trim();
    let value = line.slice(equals + 1).trim();
    if (/^(["'`]).*\1$/.test(value)) value = value.slice(1, -1);
    values[name] = value;
    counts[name] = (counts[name] ?? 0) + 1;
  }
  return { values, counts };
}

async function request(url, options) {
  try {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) });
    const body = await response.json().catch(() => null);
    return { status: response.status, body };
  } catch (error) {
    const code = error?.cause?.code;
    return { unreachable: typeof code === "string" ? code : (error?.name ?? "unknown") };
  }
}

say();
say("VEHICLE LOOKUP SETTINGS CHECK");
say("-----------------------------");

// 1. The settings file.
if (!existsSync(FILE)) {
  say(`Settings file: ${FILE} NOT FOUND in this folder`);
  const lookalike = [".env.local.txt", "env.local", ".env.local.env"].find((name) => existsSync(name));
  if (lookalike) {
    finish([
      `There is a file called "${lookalike}" instead. Rename it to exactly "${FILE}".`,
      `In Command Prompt:  ren "${lookalike}" ${FILE}`,
    ]);
  }
  finish(["Create it with:  copy .env.example .env.local", openFile, "Fill in the five MOT_ lines and save."]);
}
say(`Settings file: ${FILE} found`);

const { values, counts } = readSettings(readFileSync(FILE, "utf8"));

// 2. The five settings.
const describe = (name) => {
  const value = values[name] ?? "";
  if (!(name in values)) return "line is MISSING";
  if (value === "") return "EMPTY";
  if (name === "MOT_CLIENT_SECRET") return `set, ${value.length} characters`;
  if (name === "MOT_TOKEN_URL" || name === "MOT_SCOPE_URL") return value;
  return `set, ${value.length} characters, ends with "${value.slice(-4)}"`;
};
for (const name of [...REQUIRED, "MOT_SCOPE_URL"]) {
  const note = name === "MOT_SCOPE_URL" && !values[name] ? `not set, so ${DEFAULT_SCOPE} is used` : describe(name);
  say(`${(name + ":").padEnd(19)} ${note}`);
  if (counts[name] > 1) say(`${" ".repeat(19)} WARNING: this line appears ${counts[name]} times. Only the LAST one is used.`);
}

const blank = REQUIRED.filter((name) => !values[name]);
if (blank.length > 0) {
  finish([
    `These settings are missing or empty: ${blank.join(", ")}.`,
    openFile,
    "Each one needs its own line, for example:  MOT_API_KEY=  followed by the value DVSA sent you.",
    "Save, then run this check again.",
  ]);
}
const spaced = [...REQUIRED, "MOT_SCOPE_URL"].filter((name) => /\s/.test(values[name] ?? ""));
if (spaced.length > 0) {
  finish([
    `These settings contain spaces, so they are not what DVSA sent: ${spaced.join(", ")}.`,
    openFile,
    "Replace each with the exact value from DVSA, with no spaces, and save.",
  ]);
}
if (!/^https:\/\/login\.microsoftonline\.com\/[^/]+\/oauth2\/v2\.0\/token$/.test(values.MOT_TOKEN_URL)) {
  finish([
    "MOT_TOKEN_URL does not look like DVSA's access token URL.",
    "It should look like:  https://login.microsoftonline.com/<long id>/oauth2/v2.0/token",
    openFile,
    "Copy the Token URL from DVSA's email again, and save.",
  ]);
}

// 3. Sign in.
say();
say("Signing in to DVSA...");
const scope = values.MOT_SCOPE_URL || DEFAULT_SCOPE;
const signIn = await request(values.MOT_TOKEN_URL, {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({
    grant_type: "client_credentials",
    client_id: values.MOT_CLIENT_ID,
    client_secret: values.MOT_CLIENT_SECRET,
    scope,
  }),
});

if (signIn.unreachable) {
  say(`  no answer (${signIn.unreachable})`);
  finish([
    "This computer could not reach the sign-in service at login.microsoftonline.com.",
    "Check the internet connection, then any VPN, firewall or antivirus that may block it.",
  ]);
}

const token = signIn.body?.access_token;
if (signIn.status !== 200 || !token) {
  const description = String(signIn.body?.error_description ?? "");
  const code = /AADSTS\d+/.exec(description)?.[0] ?? "";
  say(`  REFUSED (HTTP ${signIn.status}, ${signIn.body?.error ?? "no reason given"}${code ? ", " + code : ""})`);
  const hints = {
    AADSTS7000215: ["MOT_CLIENT_SECRET is wrong. Copy the Client Secret from DVSA again."],
    AADSTS7000222: ["The client secret has expired. Ask DVSA for a new one (they expire every 2 years)."],
    AADSTS700016: ["MOT_CLIENT_ID is wrong. Copy the Client ID from DVSA again."],
    AADSTS90002: ["MOT_TOKEN_URL is wrong: the long id in the middle is not recognised. Copy the Token URL again."],
    AADSTS900023: ["MOT_TOKEN_URL is wrong: the long id in the middle is not valid. Copy the Token URL again."],
    AADSTS1002012: [`MOT_SCOPE_URL is wrong. It should be exactly:  ${DEFAULT_SCOPE}`],
    AADSTS70011: [`MOT_SCOPE_URL is wrong. It should be exactly:  ${DEFAULT_SCOPE}`],
    AADSTS500011: [`MOT_SCOPE_URL is wrong. It should be exactly:  ${DEFAULT_SCOPE}`],
  };
  finish([
    ...(hints[code] ?? ["One of the Client ID, Client Secret, Scope URL or Token URL is wrong. Copy all four again."]),
    openFile,
    "Paste the value straight after the equals sign, with nothing else on the line, and save.",
    "Then run this check again.",
  ]);
}
say("  signed in");

// 4. Ask DVSA about a vehicle. Without a registration, a made-up one still proves the API key.
const typed = (process.argv[2] ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const registration = typed || "AA19AAA";
say();
say(typed ? `Looking up ${registration}...` : "Checking the API key with a made-up registration...");
const lookup = await request(`${VEHICLE_URL}/${encodeURIComponent(registration)}`, {
  headers: { Authorization: `Bearer ${token}`, "X-API-Key": values.MOT_API_KEY, Accept: "application/json" },
});

if (lookup.unreachable) {
  say(`  no answer (${lookup.unreachable})`);
  finish([
    "This computer could not reach DVSA at history.mot.api.gov.uk.",
    "Check the internet connection, then any VPN, firewall or antivirus that may block it.",
  ]);
}

const errorCode = lookup.body?.errorCode ?? "";
const tidy = counts && Object.values(counts).some((count) => count > 1)
  ? ["Also tidy the file so each setting appears only once."]
  : [];

if (lookup.status === 200) {
  const year = /^\d{4}/.exec(
    String(lookup.body.manufactureDate ?? lookup.body.manufactureYear ?? lookup.body.registrationDate ?? ""),
  )?.[0];
  const expiries = (lookup.body.motTests ?? []).map((test) => test?.expiryDate).filter(Boolean).sort();
  const mot = expiries.at(-1) ?? (lookup.body.motTestDueDate ? `first due ${lookup.body.motTestDueDate}` : "none");
  say(`  found: ${lookup.body.make ?? "?"} ${lookup.body.model ?? ""}${year ? ", " + year : ""}`);
  say(`         colour: ${lookup.body.primaryColour ?? "not held"}, MOT expiry: ${mot}`);
  finish([
    "The settings are correct and DVSA knows this vehicle.",
    "If the site is running, stop it with Ctrl+C and start it again:  npm run dev",
    ...tidy,
  ]);
}

if (lookup.status === 404 && errorCode === "MOTH-NF-01") {
  say("  DVSA accepted the credentials (and has no vehicle with that registration)");
  finish([
    typed
      ? `The settings are correct, but DVSA has no vehicle registered as ${registration}. Check the plate.`
      : "The settings are correct.",
    ...(typed ? [] : ["To try a real plate:  npm run check-lookup -- AB12CDE"]),
    "If the site is running, stop it with Ctrl+C and start it again:  npm run dev",
    ...tidy,
  ]);
}

if (lookup.status === 400) {
  say(`  DVSA accepted the credentials but rejected "${registration}" as not a registration`);
  finish(["The settings are correct. Try a real plate:  npm run check-lookup -- AB12CDE", ...tidy]);
}

say(`  REFUSED (HTTP ${lookup.status}${errorCode ? ", " + errorCode : ""})`);
if (errorCode === "MOTH-FB-03") {
  finish([
    `MOT_API_KEY (ending "${values.MOT_API_KEY.slice(-4)}") is not recognised by DVSA.`,
    openFile,
    "Copy the API key from DVSA again, paste it straight after  MOT_API_KEY=  and save.",
    "DVSA also switches off a key that has not been used for 90 days.",
    restart,
  ]);
}
if (lookup.status === 429) {
  finish([
    errorCode === "MOTH-RL-01"
      ? "The daily allowance is used up. DVSA restores access 24 hours later."
      : "Too many requests in a short time. Wait a few minutes and run this check again.",
  ]);
}
finish([
  "DVSA refused the request even though sign-in worked.",
  "Check that MOT_API_KEY is the API key DVSA sent with these credentials, then run this check again.",
  `If it keeps failing, give DVSA support this code: ${errorCode || "HTTP " + lookup.status}`,
]);
