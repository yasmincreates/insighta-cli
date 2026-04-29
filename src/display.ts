import Table from "cli-table3";
import chalk from "chalk";

export function printTable(headers: string[], rows: string[][]): void {
  const table = new Table({
    head: headers.map((h) => chalk.cyan(h)),
    style: { compact: false },
  });
  rows.forEach((r) => table.push(r));
  console.log(table.toString());
}

export function printProfile(p: Record<string, any>): void {
  const table = new Table({ style: { compact: false } });
  const fields = [
    ["ID", p.id],
    ["Name", p.name],
    ["Gender", p.gender],
    ["Gender Probability", String(p.gender_probability)],
    ["Age", String(p.age)],
    ["Age Group", p.age_group],
    ["Country ID", p.country_id],
    ["Country Name", p.country_name ?? ""],
    ["Country Probability", String(p.country_probability)],
    ["Created At", p.created_at],
  ];
  fields.forEach(([k, v]) => table.push({ [chalk.cyan(k)]: v }));
  console.log(table.toString());
}

export function printError(msg: string): void {
  console.error(chalk.red(`Error: ${msg}`));
}

export function printSuccess(msg: string): void {
  console.log(chalk.green(msg));
}
