import * as http from "http";
import * as crypto from "crypto";
import * as url from "url";
import open from "open";
import ora from "ora";
import chalk from "chalk";
import * as credentials from "./credentials";
import { authPost } from "./api";

const BACKEND = process.env.INSIGHTA_API ?? "https://profile-intelligence-tau.vercel.app";
const CLI_PORT = 7837;

function randomBase64url(bytes: number): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

function sha256Base64url(input: string): string {
  return crypto.createHash("sha256").update(input).digest("base64url");
}

export async function login(): Promise<void> {
  const state = randomBase64url(16);
  const codeVerifier = randomBase64url(32);
  const codeChallenge = sha256Base64url(codeVerifier);
  const redirectUri = `http://localhost:${CLI_PORT}/callback`;

  const spinner = ora("Waiting for GitHub authentication...").start();

  await new Promise<void>((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      const parsed = url.parse(req.url ?? "", true);
      if (parsed.pathname !== "/callback") return;

      const { access_token, refresh_token, username, error } = parsed.query as Record<string, string>;

      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(`
        <html><body style="font-family:sans-serif;text-align:center;padding:40px">
          <h2>${error ? "❌ Authentication failed" : "✅ Logged in! You can close this tab."}</h2>
        </body></html>
      `);

      server.close();

      if (error || !access_token || !refresh_token) {
        spinner.fail("Authentication failed");
        reject(new Error(error ?? "Missing tokens in callback"));
        return;
      }

      credentials.save({ access_token, refresh_token, username: username ?? "" });
      spinner.succeed(`Logged in as @${username}`);
      resolve();
    });

    server.listen(CLI_PORT, () => {
      const githubUrl = `${BACKEND}/auth/github?redirect_uri=${encodeURIComponent(redirectUri)}&state=${state}&code_challenge=${codeChallenge}`;
      open(githubUrl).catch(() => {
        console.log(chalk.yellow(`Open this URL in your browser:\n${githubUrl}`));
      });
    });

    server.on("error", (err) => {
      spinner.fail("Failed to start local server");
      reject(err);
    });

    setTimeout(() => {
      server.close();
      spinner.fail("Login timed out (2 minutes)");
      reject(new Error("Timeout"));
    }, 120_000);
  });
}

export async function logout(): Promise<void> {
  const creds = credentials.load();
  if (!creds) {
    console.log(chalk.yellow("Not logged in."));
    return;
  }

  try {
    await authPost("/auth/logout", { refresh_token: creds.refresh_token });
  } catch {}

  credentials.clear();
  console.log(chalk.green("Logged out."));
}

export async function whoami(): Promise<void> {
  const creds = credentials.load();
  if (!creds) {
    console.log(chalk.yellow("Not logged in. Run `insighta login`."));
    return;
  }

  const { get } = await import("./api");
  const { data } = await get("/auth/me");
  const user = data.data;
  console.log(chalk.cyan(`@${user.username}`) + `  role: ${chalk.bold(user.role)}`);
}
