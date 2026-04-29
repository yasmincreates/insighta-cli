import axios, { AxiosRequestConfig } from "axios";
import * as credentials from "./credentials";
import chalk from "chalk";

const BACKEND = process.env.INSIGHTA_API ?? "https://profile-intelligence-tau.vercel.app";

export function buildClient() {
  const creds = credentials.load();

  const client = axios.create({
    baseURL: BACKEND,
    headers: {
      "X-API-Version": "1",
      ...(creds ? { Authorization: `Bearer ${creds.access_token}` } : {}),
    },
  });

  // Auto-refresh on 401
  client.interceptors.response.use(
    (res) => res,
    async (err) => {
      if (err.response?.status !== 401) throw err;

      const creds = credentials.load();
      if (!creds?.refresh_token) {
        console.error(chalk.red("Session expired. Run `insighta login`."));
        process.exit(1);
      }

      try {
        const { data } = await axios.post(`${BACKEND}/auth/refresh`, {
          refresh_token: creds.refresh_token,
        });
        credentials.save({
          access_token: data.access_token,
          refresh_token: data.refresh_token,
          username: creds.username,
        });

        // Retry original request with new token
        err.config.headers["Authorization"] = `Bearer ${data.access_token}`;
        return axios(err.config);
      } catch {
        credentials.clear();
        console.error(chalk.red("Session expired. Run `insighta login`."));
        process.exit(1);
      }
    }
  );

  return client;
}

export async function get(path: string, params?: Record<string, any>) {
  return buildClient().get(path, { params });
}

export async function post(path: string, data?: any) {
  return buildClient().post(path, data);
}

export async function del(path: string) {
  return buildClient().delete(path);
}

export async function authPost(path: string, data?: any) {
  return axios.post(`${BACKEND}${path}`, data);
}
