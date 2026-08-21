import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
export const VERIFIED_KITCHEN_MASTER_DATA_PATH = path.resolve(
  moduleDirectory,
  "../data/verified_kitchen_master_data.tsv"
);

const CATEGORY_MAP = new Map([
  ["chef", ["chef"]],
  ["cold kitchen", ["chef"]],
  ["chef/waiter", ["chef", "restaurant"]],
  ["bakery", ["bakery"]],
  ["kitchen stewarding", ["kitchen_staff"]],
  ["kitchen_staff", ["kitchen_staff"]],
  ["barista", ["barista"]],
  ["house keeping", ["housekeeping"]],
  ["front office", ["front_office"]],
  ["hygiene", ["kitchen_staff"]],
  ["purchase", ["other"]],
  ["sales & purchase", ["other"]],
  ["other", ["other"]],
]);

const splitList = (value, pattern = /;/) =>
  [...new Set(String(value || "").split(pattern).map((item) => item.trim()).filter(Boolean))];

const parseRows = (contents) => {
  const lines = String(contents || "").replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];

  const headers = lines[0].split("\t").map((header) => header.trim());
  const requiredHeaders = ["type", "name", "category", "work_settings", "skills"];
  if (!requiredHeaders.every((header) => headers.includes(header))) {
    throw new Error(`Verified kitchen master data is missing required columns: ${requiredHeaders.join(", ")}`);
  }

  return lines.slice(1).map((line, index) => {
    const values = line.split("\t");
    const row = Object.fromEntries(headers.map((header, column) => [header, values[column]?.trim() || ""]));
    if (row.type !== "job_role" || !row.name) {
      throw new Error(`Invalid verified kitchen master-data row ${index + 2}`);
    }
    return row;
  });
};

const normalizedCategories = (category) =>
  CATEGORY_MAP.get(String(category || "").trim().toLowerCase()) || ["other"];

const chefPriority = (row) => normalizedCategories(row.category).includes("chef") ? 0 : 1;

export const loadVerifiedKitchenMasterData = (filePath = VERIFIED_KITCHEN_MASTER_DATA_PATH) => {
  const rows = parseRows(fs.readFileSync(filePath, "utf8"));
  const seenNames = new Set();

  for (const row of rows) {
    const normalizedName = row.name.toLowerCase();
    if (seenNames.has(normalizedName)) throw new Error(`Duplicate verified kitchen role: ${row.name}`);
    seenNames.add(normalizedName);
  }

  const orderedRows = rows
    .map((row, sourceIndex) => ({ row, sourceIndex }))
    .sort((left, right) => chefPriority(left.row) - chefPriority(right.row) || left.sourceIndex - right.sourceIndex);

  const roles = orderedRows.map(({ row }, index) => {
    const categories = normalizedCategories(row.category);
    return {
      type: "job_role",
      name: row.name,
      priority: index + 1,
      verified: true,
      source: "imported",
      metadata: {
        category: categories[0],
        categories,
        sourceCategory: row.category,
        workSettings: splitList(row.work_settings, /[;,]/),
        skills: splitList(row.skills),
        dataset: "verified_kitchen_master_data",
      },
    };
  });

  const skillNames = [...new Set(orderedRows.flatMap(({ row }) => splitList(row.skills)))];
  const skills = skillNames.map((name, index) => ({
    type: "skill",
    name,
    priority: index + 1,
    verified: true,
    source: "imported",
    metadata: { dataset: "verified_kitchen_master_data" },
  }));

  return { roles, skills };
};

const verifiedMasterData = loadVerifiedKitchenMasterData();
export const verifiedKitchenRoles = verifiedMasterData.roles;
export const verifiedKitchenSkills = verifiedMasterData.skills;
