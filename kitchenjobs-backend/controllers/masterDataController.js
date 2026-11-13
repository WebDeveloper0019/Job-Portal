import MasterData from "../models/MasterData.js";
import Recruiter from "../models/Recruiter.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { buildCacheKey, deleteCacheByPattern, getOrSetCache } from "../utils/cache.js";
import { masterDataDefaults } from "../utils/masterDataDefaults.js";
import { getSafePagination, getSafeSearchRegex } from "../utils/querySafety.js";

const PUBLIC_TYPES = new Set(["country", "state", "city", "institute", "company", "job_role", "skill"]);
const ADMIN_TYPES = new Set(["country", "state", "city", "institute", "company", "job_role", "skill"]);
let seedPromise = null;
let seedCompleted = false;


const DEFAULT_ROLE_SUGGESTION_ORDER = [
  "Executive Chef",
  "Head Chef",
  "Sous Chef",
  "Chef de Partie",
  "Commis Chef",
  "Tandoor Chef",
  "Continental Chef",
  "Bakery Chef",
  "Cook",
  "Canteen Cook",
  "Biryani Cook",
  "Baker",
  "Kitchen Manager",
  "Kitchen Supervisor",
  "Steward",
  "QSR Crew",
  "Food Packing Staff",
  "Momos Maker",
  "Chinese Fast Food Cook",
  "Chaat Maker",
  "Pani Puri Maker",
  "Dosa Maker",
  "Tea Maker",
  "Juice Maker",
  "Street Food Cook",
  "Restaurant Manager",
  "Cloud Kitchen Manager",
  "Food Safety Executive",
  "Operations Manager",
  "Kitchen Helper",
  "Kitchen Cleaner",
  "Dishwasher",
  "Utility Staff",
];

const roleSuggestionTier = (name) => {
  const value = String(name || "").toLowerCase();
  if (/chef|commis|sous|garde manger|saucier/.test(value)) return 0;
  if (/cook|baker|bakery|pastry|halwai|food maker/.test(value)) return 1;
  if (/manager|supervisor|captain|operations|food safety|quality/.test(value)) return 2;
  return 3;
};

const DEFAULT_SKILL_SUGGESTION_ORDER = [
  "Food Preparation",
  "Kitchen Cleaning",
  "Dishwashing",
  "Kitchen Hygiene",
  "Tandoor",
  "Indian Cuisine",
  "Continental Cuisine",
  "Bakery",
  "Food Packing",
  "Order Dispatch",
  "Inventory Management",
  "Stewarding",
  "Food Safety",
  "Team Handling",
];

const rankByPreferredOrder = (records, preferredNames = [], tierForName = () => 0) => {
  const rankMap = new Map(preferredNames.map((name, index) => [name.toLowerCase(), index]));
  return [...records].sort((a, b) => {
    const tierDifference = tierForName(a.name) - tierForName(b.name);
    if (tierDifference) return tierDifference;
    const aRank = rankMap.has(String(a.name).toLowerCase()) ? rankMap.get(String(a.name).toLowerCase()) : 9999;
    const bRank = rankMap.has(String(b.name).toLowerCase()) ? rankMap.get(String(b.name).toLowerCase()) : 9999;
    if (aRank !== bRank) return aRank - bRank;
    if (Boolean(a.verified) !== Boolean(b.verified)) return b.verified ? 1 : -1;
    return (a.priority || 100) - (b.priority || 100) || String(a.name).localeCompare(String(b.name));
  });
};

const rankSearchResults = (records, q = "") => {
  const keyword = String(q || "").toLowerCase().trim();
  if (!keyword) return records;
  return [...records].sort((a, b) => {
    const aName = String(a.name || "").toLowerCase();
    const bName = String(b.name || "").toLowerCase();
    const aStarts = aName.startsWith(keyword) ? 0 : 1;
    const bStarts = bName.startsWith(keyword) ? 0 : 1;
    if (aStarts !== bStarts) return aStarts - bStarts;
    const aIndex = aName.indexOf(keyword);
    const bIndex = bName.indexOf(keyword);
    if (aIndex !== bIndex) return aIndex - bIndex;
    return (a.priority || 100) - (b.priority || 100) || aName.localeCompare(bName);
  });
};

const normalizeText = (value = "", max = 180) =>
  String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

const normalizeLimit = (value, fallback = 10, max = 25) =>
  Math.min(Math.max(Number(value) || fallback, 1), max);

const inferRoleMetadata = (item) => {
  const configured = item.metadata || {};
  const name = String(item.name || "").toLowerCase();
  const inferredCategory =
    /bakery|baker|pastry|cake|confection|chocol/.test(name)
      ? "bakery"
      : /barista|beverage|tea|juice|bartender/.test(name)
        ? "barista"
        : /helper|kitchen cleaner|dishwasher|washer|utility|porter|packing/.test(name)
          ? "kitchen_staff"
          : /housekeep|room attendant|laundry/.test(name)
            ? "housekeeping"
            : /front office|guest service|bell boy|reception/.test(name)
            ? "front_office"
            : /waiter|steward|restaurant|service|captain|hostess/.test(name)
              ? "restaurant"
              : /chef|cook|tandoor|momos|chaat|dosa|halwai|kitchen/.test(name)
                ? "chef"
                : "other";

  return {
    ...configured,
    roleKey: configured.roleKey || String(item.normalizedName || item.name || "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    aliases: Array.isArray(configured.aliases)
      ? configured.aliases
      : Array.isArray(configured.alternateTitles)
        ? configured.alternateTitles
        : [],
    opportunityTypes:
      Array.isArray(configured.opportunityTypes) && configured.opportunityTypes.length
        ? configured.opportunityTypes
        : /\bintern\b|\btrainee\b/.test(name)
          ? ["internship"]
          : ["job", "internship"],
    categories:
      Array.isArray(configured.categories) && configured.categories.length
        ? configured.categories
        : configured.category
          ? [configured.category]
          : [inferredCategory],
  };
};

const formatMasterData = (item) => ({
  id: item._id,
  type: item.type,
  name: item.name,
  country: item.country || "",
  countryCode: item.countryCode || "",
  state: item.state || "",
  city: item.city || "",
  phoneCode: item.phoneCode || "",
  source: item.source || "system",
  verified: Boolean(item.verified),
  active: item.active !== false,
  priority: item.priority ?? 100,
  metadata: item.type === "job_role" ? inferRoleMetadata(item) : item.metadata || {},
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
});

const buildRecord = (payload, actorId) => {
  const type = normalizeText(payload.type, 40);
  if (!ADMIN_TYPES.has(type)) throw new ApiError(400, "Invalid master-data type.");

  const name = normalizeText(payload.name, 180);
  if (!name || name.length < 2) throw new ApiError(400, "Name must be at least 2 characters.");

  return {
    type,
    name,
    normalizedName: name.toLowerCase(),
    country: normalizeText(payload.country, 100),
    countryCode: normalizeText(payload.countryCode, 3).toUpperCase(),
    state: normalizeText(payload.state, 100),
    city: normalizeText(payload.city, 100),
    phoneCode: normalizeText(payload.phoneCode, 12),
    source: payload.source && ["system", "imported", "recruiter", "user_submitted", "admin"].includes(payload.source)
      ? payload.source
      : "admin",
    verified: Boolean(payload.verified),
    active: payload.active !== false,
    priority: Math.min(Math.max(Number(payload.priority) || 100, 1), 999),
    metadata: typeof payload.metadata === "object" && payload.metadata ? payload.metadata : {},
    updatedBy: actorId,
  };
};

export const ensureMasterDataSeeded = async () => {
  if (seedCompleted) return false;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    const authoritativeTypes = new Set(["job_role", "skill"]);
    const operations = masterDataDefaults.map((item) => ({
      updateOne: {
        filter: {
          type: item.type,
          normalizedName: String(item.name).toLowerCase(),
          country: item.country || "",
          state: item.state || "",
          city: item.city || "",
        },
        update: authoritativeTypes.has(item.type)
          ? {
            $set: {
              ...item,
              normalizedName: String(item.name).toLowerCase(),
              source: item.source || "imported",
              active: true,
            },
          }
          : {
            $setOnInsert: {
              ...item,
              normalizedName: String(item.name).toLowerCase(),
              source: item.source || "system",
              active: item.active !== false,
            },
          },
        upsert: true,
      },
    }));

    if (!operations.length) return false;
    const result = await MasterData.bulkWrite(operations, { ordered: false });
    const verifiedNamesByType = new Map(
      ["job_role", "skill"].map((type) => [
        type,
        masterDataDefaults
          .filter((item) => item.type === type)
          .map((item) => String(item.name).toLowerCase()),
      ])
    );
    const staleResults = await Promise.all(
      [...verifiedNamesByType].map(([type, normalizedNames]) =>
        MasterData.updateMany(
          {
            type,
            source: { $in: ["system", "imported"] },
            normalizedName: { $nin: normalizedNames },
            active: true,
          },
          { $set: { active: false } }
        )
      )
    );
    const changed =
      (result?.upsertedCount || 0) +
      (result?.modifiedCount || 0) +
      staleResults.reduce((total, staleResult) => total + (staleResult?.modifiedCount || 0), 0);
    if (changed > 0) await deleteCacheByPattern("master-data:*");
    seedCompleted = true;
    return changed > 0;
  })().finally(() => {
    seedPromise = null;
  });

  return seedPromise;
};

export const getMasterCountries = asyncHandler(async (req, res) => {
  await ensureMasterDataSeeded();
  const cacheKey = "master-data:countries:v1";
  const { value, cacheStatus } = await getOrSetCache(
    cacheKey,
    async () => {
      const countries = await MasterData.find({ type: "country", active: true })
        .sort({ priority: 1, name: 1 })
        .limit(300)
        .lean();
      return countries.map(formatMasterData);
    },
    { ttlSeconds: 60 * 60 * 24 }
  );

  res.setHeader("X-Cache", cacheStatus);
  res.status(200).json({ success: true, data: { countries: value } });
});

const searchMasterRecords = async ({ type, q, country, state, city, opportunityType, category, limit }) => {
  await ensureMasterDataSeeded();
  if (type === "state") {
    const filter = { type: "city", active: true, state: { $exists: true, $ne: "" } };
    const keyword = getSafeSearchRegex(q, 80);
    if (keyword) filter.state = keyword;
    if (country) filter.country = getSafeSearchRegex(country, 100) || country;

    const states = await MasterData.aggregate([
      { $match: filter },
      {
        $group: {
          _id: { state: "$state", country: "$country", countryCode: "$countryCode" },
          priority: { $min: "$priority" },
          verified: { $max: "$verified" },
        },
      },
      { $sort: { priority: 1, "_id.state": 1 } },
      { $limit: limit },
    ]);

    return states.map((item) => ({
      id: `${item._id.country || ""}:${item._id.state}`,
      type: "state",
      name: item._id.state,
      country: item._id.country || "",
      countryCode: item._id.countryCode || "",
      state: item._id.state,
      city: "",
      source: "system",
      verified: Boolean(item.verified),
      active: true,
      priority: item.priority ?? 100,
      metadata: {},
    }));
  }

  const filter = { type, active: true };
  const keyword = getSafeSearchRegex(q, 80);
  if (keyword) {
    filter.$or = [{ name: keyword }, { "metadata.aliases": keyword }];
  }
  if (country) filter.country = getSafeSearchRegex(country, 100) || country;
  if (state && type !== "state") filter.state = getSafeSearchRegex(state, 100) || state;
  if (city && type !== "city") filter.city = getSafeSearchRegex(city, 100) || city;

  const fetchLimit = ["job_role", "skill"].includes(type) ? Math.max(limit * 10, 300) : limit;
  const records = await MasterData.find(filter)
    .sort({ verified: -1, priority: 1, name: 1 })
    .limit(fetchLimit)
    .lean();

  let eligibleRecords = records;
  if (type === "job_role" && opportunityType) {
    eligibleRecords = eligibleRecords.filter((record) =>
      inferRoleMetadata(record).opportunityTypes.includes(opportunityType)
    );
  }
  if (type === "job_role" && category) {
    eligibleRecords = eligibleRecords.filter((record) =>
      inferRoleMetadata(record).categories.includes(category)
    );
  }

  let rankedRecords = rankSearchResults(eligibleRecords, q);
  if (!q && type === "job_role") {
    rankedRecords = rankByPreferredOrder(
      eligibleRecords,
      DEFAULT_ROLE_SUGGESTION_ORDER,
      roleSuggestionTier
    );
  }
  if (!q && type === "skill") rankedRecords = rankByPreferredOrder(eligibleRecords, DEFAULT_SKILL_SUGGESTION_ORDER);

  return rankedRecords.slice(0, limit).map(formatMasterData);
};

const searchRegisteredCompanies = async ({ q, country, city, limit }) => {
  const keyword = getSafeSearchRegex(q, 80);
  const filter = { companyName: { $exists: true, $ne: "" } };
  if (keyword) {
    filter.$or = [
      { companyName: keyword },
      { "verification.companyLegalName": keyword },
    ];
  }
  if (country) filter["address.country"] = getSafeSearchRegex(country, 100) || country;
  if (city) filter["address.city"] = getSafeSearchRegex(city, 100) || city;

  const recruiters = await Recruiter.find(filter)
    .select("companyName verification.companyLegalName address.city address.state address.country verification.status")
    .sort({ "verification.status": -1, companyName: 1 })
    .limit(limit)
    .lean();

  return recruiters
    .map((recruiter) => ({
      id: recruiter._id,
      type: "company",
      name: recruiter.companyName || recruiter.verification?.companyLegalName || "",
      country: recruiter.address?.country || "India",
      countryCode: recruiter.address?.country === "United Arab Emirates" ? "AE" : "IN",
      state: recruiter.address?.state || "",
      city: recruiter.address?.city || "",
      source: "recruiter",
      verified: recruiter.verification?.status === "verified",
      active: true,
      priority: recruiter.verification?.status === "verified" ? 1 : 50,
      metadata: { recruiterId: recruiter._id, verificationStatus: recruiter.verification?.status || "not_started" },
    }))
    .filter((item) => item.name);
};

export const searchMasterData = asyncHandler(async (req, res) => {
  const type = normalizeText(req.query.type, 40);
  if (!PUBLIC_TYPES.has(type) || type === "country") {
    throw new ApiError(400, "Invalid autocomplete type.");
  }

  await ensureMasterDataSeeded();

  const q = normalizeText(req.query.q, 80);
  const country = normalizeText(req.query.country, 100);
  const state = normalizeText(req.query.state, 100);
  const city = normalizeText(req.query.city, 100);
  const opportunityType = ["job", "internship"].includes(req.query.opportunityType)
    ? req.query.opportunityType
    : "";
  const category = normalizeText(req.query.category, 40);
  const limit = normalizeLimit(req.query.limit, 10, 25);
  const cacheKey = buildCacheKey("master-data:search:v4", { type, q, country, state, city, opportunityType, category, limit });

  const { value, cacheStatus } = await getOrSetCache(
    cacheKey,
    async () => {
      if (type === "company") {
        const [registeredCompanies, masterCompanies] = await Promise.all([
          searchRegisteredCompanies({ q, country, city, limit }),
          searchMasterRecords({ type: "company", q, country, state, city, limit }),
        ]);
        const seen = new Set();
        return [...registeredCompanies, ...masterCompanies]
          .filter((item) => {
            const key = item.name.toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          })
          .slice(0, limit);
      }
      return searchMasterRecords({ type, q, country, state, city, opportunityType, category, limit });
    },
    { ttlSeconds: 60 * 60 }
  );

  res.setHeader("X-Cache", cacheStatus);
  res.status(200).json({ success: true, data: { suggestions: value } });
});

export const listAdminMasterData = asyncHandler(async (req, res) => {
  await ensureMasterDataSeeded();
  const { page, limit, skip } = getSafePagination(req.query, { defaultLimit: 30, maxLimit: 100 });
  const filter = {};
  const type = normalizeText(req.query.type, 40);
  if (type && ADMIN_TYPES.has(type)) filter.type = type;
  if (req.query.active && req.query.active !== "all") filter.active = req.query.active === "true";
  const keyword = getSafeSearchRegex(req.query.q, 80);
  if (keyword) filter.$or = [{ name: keyword }, { country: keyword }, { state: keyword }, { city: keyword }];

  const [items, total] = await Promise.all([
    MasterData.find(filter).sort({ type: 1, priority: 1, name: 1 }).skip(skip).limit(limit).lean(),
    MasterData.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      items: items.map(formatMasterData),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    },
  });
});

export const createAdminMasterData = asyncHandler(async (req, res) => {
  await ensureMasterDataSeeded();
  const payload = buildRecord(req.body, req.user?._id);
  payload.createdBy = req.user?._id;
  const item = await MasterData.create(payload);
  await deleteCacheByPattern("master-data:*");
  res.status(201).json({ success: true, message: "Master data added.", data: { item: formatMasterData(item) } });
});

export const updateAdminMasterData = asyncHandler(async (req, res) => {
  const payload = buildRecord(req.body, req.user?._id);
  const item = await MasterData.findByIdAndUpdate(req.params.itemId, payload, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!item) throw new ApiError(404, "Master data item not found.");
  await deleteCacheByPattern("master-data:*");
  res.status(200).json({ success: true, message: "Master data updated.", data: { item: formatMasterData(item) } });
});

export const deleteAdminMasterData = asyncHandler(async (req, res) => {
  const item = await MasterData.findByIdAndUpdate(
    req.params.itemId,
    { active: false, updatedBy: req.user?._id },
    { returnDocument: "after" }
  );
  if (!item) throw new ApiError(404, "Master data item not found.");
  await deleteCacheByPattern("master-data:*");
  res.status(200).json({ success: true, message: "Master data disabled.", data: { item: formatMasterData(item) } });
});
