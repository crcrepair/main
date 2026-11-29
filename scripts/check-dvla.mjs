// Checks the DVLA settings in .env.local and says, in plain words, what to change.
// Run it from the project folder with:  npm run check-dvla
// It never prints the key itself, only its length and last four characters.

import { existsSync, readFileSync } from "node:fs";

const LIVE = "https://driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles";
const TEST = "https://uat.driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles";
const FILE = ".env.local";

const say = (text = "") => console.log(text);
const finish = (lines) => {
  say();
  say("WHAT TO DO");
  for (const line of lines) say("  " + line);
  say();
  process.exit(0);
};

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
    const quoted = /^(["'`]).*\1$/.test(value);
    if (quoted) value = value.slice(1, -1);
    values[name] = value;
    counts[name] = (counts[name] ?? 0) + 1;
  }
  return { values, counts };
}

/** Asks one DVLA service whether it accepts the key. */
async function ask(url, key) {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "x-api-key": key, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ registrationNumber: "AA19AAA" }),
      signal: AbortSignal.timeout(10000),
    });
    // 200 and 404 both mean DVLA accepted the key and looked the plate up.
    if ([200, 400, 404].includes(response.status)) return { result: "accepted", status: response.status };
    if ([401, 403].includes(response.status)) return { result: "refused", status: response.status };
    if (response.status === 429) return { result: "busy", status: 429 };
    return { result: "error", status: response.status };
  } catch (error) {
    const code = error?.cause?.code;
    return { result: "unreachable", detail: typeof code === "string" ? code : (error?.name ?? "unknown") };
  }
}

say();
say("DVLA SETTINGS CHECK");
say("-------------------");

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
  finish([
    "Create it with:  copy .env.example .env.local",
    "Then open it with:  notepad .env.local   and fill in DVLA_API_KEY.",
  ]);
}
say(`Settings file: ${FILE} found`);

const { values, counts } = readSettings(readFileSync(FILE, "utf8"));
const key = values.DVLA_API_KEY ?? "";
const address = values.DVLA_API_URL ?? "";

// 2. The key line.
if (!("DVLA_API_KEY" in values)) {
  say("DVLA_API_KEY:  line is missing");
  finish(["Open the file with:  notepad .env.local", "Add a line:  DVLA_API_KEY=  followed by your key."]);
}
if (key === "") {
  say("DVLA_API_KEY:  empty");
  finish(["Open the file with:  notepad .env.local", "Put your key straight after  DVLA_API_KEY=  and save."]);
}
say(`DVLA_API_KEY:  set, ${key.length} characters, ends with "${key.slice(-4)}"`);
if (counts.DVLA_API_KEY > 1) {
  say(`               WARNING: this line appears ${counts.DVLA_API_KEY} times. Only the LAST one is used.`);
}
if (/\s/.test(key)) {
  finish([
    "The key contains spaces, so it is not a real key (it may still be the example text).",
    "Open the file with:  notepad .env.local",
    "Replace everything after  DVLA_API_KEY=  with the key from DVLA, with no spaces, and save.",
  ]);
}

// 3. The address line.
const tidy = (url) => url.trim().replace(/\/+$/, "");
const configured = address === "" || tidy(address) === LIVE ? "live" : tidy(address) === TEST ? "test" : "other";

if (address === "") say("DVLA_API_URL:  empty, so the LIVE service is used");
else if (configured === "live") say("DVLA_API_URL:  the LIVE service address");
else if (configured === "test") say("DVLA_API_URL:  the TEST service address");
else say(`DVLA_API_URL:  "${address}"  <-- this is NOT one of DVLA's two addresses`);
if (counts.DVLA_API_URL > 1) {
  say(`               WARNING: this line appears ${counts.DVLA_API_URL} times. Only the LAST one is used.`);
}

// 4. Find out which DVLA service this key belongs to, by asking both.
say();
say("Asking the LIVE service with this key...");
const live = await ask(LIVE, key);
say(`  ${live.result}${live.status ? ` (HTTP ${live.status})` : ""}`);

let test = { result: "not asked" };
if (live.result !== "accepted") {
  say("Asking the TEST service with this key...");
  test = await ask(TEST, key);
  say(`  ${test.result}${test.status ? ` (HTTP ${test.status})` : ""}`);
}

const openFile = "Open the file with:  notepad .env.local";
const restart = "Then stop the site with Ctrl+C and start it again:  npm run dev";
const tidyUp =
  counts.DVLA_API_KEY > 1 || counts.DVLA_API_URL > 1
    ? ["Also tidy the file so each setting appears only once."]
    : [];

if (live.result === "accepted") {
  if (configured === "live") {
    finish([
      "The settings are correct: this is a LIVE key and the site uses the LIVE service.",
      "Real plates will show a make.",
      "If the site is running, stop it with Ctrl+C and start it again:  npm run dev",
      ...tidyUp,
    ]);
  }
  finish([
    configured === "test"
      ? "This is a LIVE key, but the file points at the TEST service."
      : "This is a LIVE key, but the address in DVLA_API_URL is wrong.",
    openFile,
    "Delete everything after  DVLA_API_URL=  so the line ends at the equals sign, and save.",
    "(With that line empty the site uses the live address by itself.)",
    restart,
    ...tidyUp,
  ]);
}

if (test.result === "accepted") {
  if (configured === "test") {
    finish([
      "The settings are correct: this is a TEST key and the site uses the TEST service.",
      "Only test plates such as AA19AAA will show a make. Real plates need the live key.",
      "If the site is running, stop it with Ctrl+C and start it again:  npm run dev",
      ...tidyUp,
    ]);
  }
  finish([
    `The key in the file (ending "${key.slice(-4)}") is a TEST key, not the live one.`,
    openFile,
    "Replace everything after  DVLA_API_KEY=  with your LIVE key, and save.",
    "If that line appears more than once, delete the old one.",
    restart,
  ]);
}

if (live.result === "unreachable" && test.result === "unreachable") {
  finish([
    `This computer could not reach DVLA at all (${live.detail}).`,
    "Check the internet connection, then any VPN, firewall or antivirus that may block it.",
  ]);
}

if ([live.result, test.result].some((result) => result === "busy" || result === "error")) {
  finish(["DVLA is busy or having trouble. Wait a minute and run this check again."]);
}

finish([
  `Neither DVLA service accepts the key in the file (ending "${key.slice(-4)}").`,
  "It is probably mistyped or incomplete. Copy it again from DVLA and paste it",
  "straight after  DVLA_API_KEY=  with nothing else on the line. Then run this check again.",
  "A brand new key can also take a little while before DVLA accepts it.",
]);
