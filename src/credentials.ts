import * as fs from "fs";
import * as path from "path";
import * as os from "os";

const DIR = path.join(os.homedir(), ".insighta");
const FILE = path.join(DIR, "credentials.json");

export interface Credentials {
  access_token: string;
  refresh_token: string;
  username: string;
}

export function load(): Credentials | null {
  try {
    const raw = fs.readFileSync(FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function save(creds: Credentials): void {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(creds, null, 2), { mode: 0o600 });
}

export function clear(): void {
  try { fs.unlinkSync(FILE); } catch {}
}
