import * as fs from "fs";
import * as path from "path";
import ora from "ora";
import chalk from "chalk";
import { get, post } from "./api";
import { printTable, printProfile, printError, printSuccess } from "./display";

export async function list(opts: {
  gender?: string;
  country?: string;
  ageGroup?: string;
  minAge?: string;
  maxAge?: string;
  sortBy?: string;
  order?: string;
  page?: string;
  limit?: string;
}): Promise<void> {
  const spinner = ora("Fetching profiles...").start();
  try {
    const params: Record<string, any> = {};
    if (opts.gender) params.gender = opts.gender;
    if (opts.country) params.country_id = opts.country;
    if (opts.ageGroup) params.age_group = opts.ageGroup;
    if (opts.minAge) params.min_age = opts.minAge;
    if (opts.maxAge) params.max_age = opts.maxAge;
    if (opts.sortBy) params.sort_by = opts.sortBy;
    if (opts.order) params.order = opts.order;
    if (opts.page) params.page = opts.page;
    if (opts.limit) params.limit = opts.limit;

    const { data } = await get("/api/profiles", params);
    spinner.stop();

    const { page, limit, total, total_pages, data: profiles } = data;
    console.log(chalk.dim(`Page ${page}/${total_pages} · ${total} total profiles`));

    printTable(
      ["Name", "Gender", "Age", "Age Group", "Country", "Country Name"],
      profiles.map((p: any) => [
        p.name, p.gender, String(p.age), p.age_group, p.country_id, p.country_name ?? ""
      ])
    );
  } catch (err: any) {
    spinner.fail();
    printError(err.response?.data?.message ?? err.message);
  }
}

export async function getById(id: string): Promise<void> {
  const spinner = ora("Fetching profile...").start();
  try {
    const { data } = await get(`/api/profiles/${id}`);
    spinner.stop();
    printProfile(data.data);
  } catch (err: any) {
    spinner.fail();
    printError(err.response?.data?.message ?? err.message);
  }
}

export async function search(query: string, opts: { page?: string; limit?: string }): Promise<void> {
  const spinner = ora("Searching...").start();
  try {
    const params: Record<string, any> = { q: query };
    if (opts.page) params.page = opts.page;
    if (opts.limit) params.limit = opts.limit;

    const { data } = await get("/api/profiles/search", params);
    spinner.stop();

    const { page, total_pages, total, data: profiles } = data;
    console.log(chalk.dim(`Page ${page}/${total_pages} · ${total} results for: "${query}"`));

    printTable(
      ["Name", "Gender", "Age", "Age Group", "Country", "Country Name"],
      profiles.map((p: any) => [
        p.name, p.gender, String(p.age), p.age_group, p.country_id, p.country_name ?? ""
      ])
    );
  } catch (err: any) {
    spinner.fail();
    printError(err.response?.data?.message ?? err.message);
  }
}

export async function create(name: string): Promise<void> {
  const spinner = ora(`Creating profile for "${name}"...`).start();
  try {
    const { data } = await post("/api/profiles", { name });
    spinner.stop();

    if (data.message === "Profile already exists") {
      console.log(chalk.yellow("Profile already exists:"));
    } else {
      printSuccess("Profile created:");
    }
    printProfile(data.data);
  } catch (err: any) {
    spinner.fail();
    if (err.response?.status === 403) {
      printError("Only admins can create profiles.");
    } else {
      printError(err.response?.data?.message ?? err.message);
    }
  }
}

export async function exportCsv(opts: {
  format: string;
  gender?: string;
  country?: string;
  ageGroup?: string;
  minAge?: string;
  maxAge?: string;
  sortBy?: string;
  order?: string;
}): Promise<void> {
  if (opts.format !== "csv") {
    printError("Only --format csv is supported.");
    return;
  }

  const spinner = ora("Exporting profiles to CSV...").start();
  try {
    const params: Record<string, any> = {};
    if (opts.gender) params.gender = opts.gender;
    if (opts.country) params.country_id = opts.country;
    if (opts.ageGroup) params.age_group = opts.ageGroup;
    if (opts.minAge) params.min_age = opts.minAge;
    if (opts.maxAge) params.max_age = opts.maxAge;
    if (opts.sortBy) params.sort_by = opts.sortBy;
    if (opts.order) params.order = opts.order;

    const { data: csv, headers } = await get("/api/profiles/export", params);
    spinner.stop();

    const disposition = headers["content-disposition"] ?? "";
    const match = disposition.match(/filename="([^"]+)"/);
    const filename = match ? match[1] : `profiles_${Date.now()}.csv`;
    const dest = path.join(process.cwd(), filename);

    fs.writeFileSync(dest, csv);
    printSuccess(`Exported to ${dest}`);
  } catch (err: any) {
    spinner.fail();
    printError(err.response?.data?.message ?? err.message);
  }
}
