#!/usr/bin/env node
import { Command } from "commander";
import { login, logout, whoami } from "./auth";
import { list, getById, search, create, exportCsv } from "./profiles";

const program = new Command();

program
  .name("insighta")
  .description("Insighta CLI — query and manage profile intelligence")
  .version("1.0.0");

program.command("login").description("Authenticate with GitHub").action(login);
program.command("logout").description("Sign out and clear credentials").action(logout);
program.command("whoami").description("Show current user").action(whoami);

const profiles = program.command("profiles").description("Manage profiles");

profiles
  .command("list")
  .description("List profiles with optional filters")
  .option("--gender <gender>", "Filter by gender (male|female)")
  .option("--country <code>", "Filter by country code")
  .option("--age-group <group>", "Filter by age group")
  .option("--min-age <n>", "Minimum age")
  .option("--max-age <n>", "Maximum age")
  .option("--sort-by <field>", "Sort field")
  .option("--order <dir>", "Sort direction (asc|desc)")
  .option("--page <n>", "Page number")
  .option("--limit <n>", "Results per page")
  .action((opts) =>
    list({
      gender: opts.gender,
      country: opts.country,
      ageGroup: opts.ageGroup,
      minAge: opts.minAge,
      maxAge: opts.maxAge,
      sortBy: opts.sortBy,
      order: opts.order,
      page: opts.page,
      limit: opts.limit,
    })
  );

profiles
  .command("get <id>")
  .description("Get a profile by ID")
  .action(getById);

profiles
  .command("search <query>")
  .description("Natural-language search across profiles")
  .option("--page <n>", "Page number")
  .option("--limit <n>", "Results per page")
  .action((query, opts) => search(query, { page: opts.page, limit: opts.limit }));

profiles
  .command("create")
  .description("Create a new profile (admin only)")
  .requiredOption("--name <name>", "Full name for the profile")
  .action((opts) => create(opts.name));

profiles
  .command("export")
  .description("Export profiles to a file")
  .requiredOption("--format <fmt>", "Export format (csv)")
  .option("--gender <gender>", "Filter by gender")
  .option("--country <code>", "Filter by country code")
  .option("--age-group <group>", "Filter by age group")
  .option("--min-age <n>", "Minimum age")
  .option("--max-age <n>", "Maximum age")
  .option("--sort-by <field>", "Sort field")
  .option("--order <dir>", "Sort direction (asc|desc)")
  .action((opts) =>
    exportCsv({
      format: opts.format,
      gender: opts.gender,
      country: opts.country,
      ageGroup: opts.ageGroup,
      minAge: opts.minAge,
      maxAge: opts.maxAge,
      sortBy: opts.sortBy,
      order: opts.order,
    })
  );

program.parse(process.argv);
