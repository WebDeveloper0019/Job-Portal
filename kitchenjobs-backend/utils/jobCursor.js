import crypto from "crypto";
import mongoose from "mongoose";

const CURSOR_VERSION = 1;
const DEFAULT_TTL_SECONDS = 24 * 60 * 60;

const getSecret = () => {
  const secret =
    process.env.JOB_CURSOR_SECRET ||
    process.env.JWT_ACCESS_SECRET;

  if (!secret) {
    throw new Error("JOB_CURSOR_SECRET or JWT_ACCESS_SECRET is required.");
  }

  return secret;
};

const sign = (encodedPayload) =>
  crypto
    .createHmac("sha256", getSecret())
    .update(encodedPayload)
    .digest("base64url");

export const encodeJobCursor = (
  payload,
  ttlSeconds = Number(
    process.env.JOB_CURSOR_TTL_SECONDS || DEFAULT_TTL_SECONDS
  )
) => {
  const encodedPayload = Buffer.from(
    JSON.stringify({
      ...payload,
      v: CURSOR_VERSION,
      exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    })
  ).toString("base64url");

  return `${encodedPayload}.${sign(encodedPayload)}`;
};

export const decodeJobCursor = (cursor) => {
  if (!cursor || typeof cursor !== "string" || cursor.length > 1500) {
    return null;
  }

  const [encodedPayload, signature, extra] = cursor.split(".");
  if (!encodedPayload || !signature || extra) return null;

  const expectedSignature = sign(encodedPayload);
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (
    actualBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(actualBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    );

    if (
      payload.v !== CURSOR_VERSION ||
      !payload.exp ||
      payload.exp < Math.floor(Date.now() / 1000) ||
      !mongoose.isValidObjectId(payload.id)
    ) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
};

export const getJobSortDefinition = (sort = "latest") => {
  switch (sort) {
    case "salary_high_to_low":
      return {
        name: sort,
        fields: [
          { path: "salary.max", direction: -1, cursorKey: "salaryMax" },
          { path: "publishedAt", direction: -1, cursorKey: "publishedAt" },
          { path: "_id", direction: -1, cursorKey: "id" },
        ],
      };
    case "most_relevant":
      return {
        name: sort,
        fields: [
          { path: "isFeatured", direction: -1, cursorKey: "isFeatured" },
          {
            path: "applicationsCount",
            direction: -1,
            cursorKey: "applicationsCount",
          },
          { path: "publishedAt", direction: -1, cursorKey: "publishedAt" },
          { path: "_id", direction: -1, cursorKey: "id" },
        ],
      };
    case "oldest":
      return {
        name: sort,
        fields: [
          { path: "publishedAt", direction: 1, cursorKey: "publishedAt" },
          { path: "_id", direction: 1, cursorKey: "id" },
        ],
      };
    case "latest":
    default:
      return {
        name: "latest",
        fields: [
          { path: "publishedAt", direction: -1, cursorKey: "publishedAt" },
          { path: "_id", direction: -1, cursorKey: "id" },
        ],
      };
  }
};

const normalizeCursorValue = (field, value) => {
  if (field.path === "_id") return new mongoose.Types.ObjectId(value);
  if (field.path === "publishedAt") return new Date(value);
  return value;
};

export const buildCursorFilter = (cursorPayload, sortDefinition) => {
  if (!cursorPayload || cursorPayload.sort !== sortDefinition.name) return null;

  const conditions = sortDefinition.fields.map((field, index) => {
    const condition = {};

    for (let previousIndex = 0; previousIndex < index; previousIndex += 1) {
      const previousField = sortDefinition.fields[previousIndex];
      condition[previousField.path] = normalizeCursorValue(
        previousField,
        cursorPayload[previousField.cursorKey]
      );
    }

    condition[field.path] = {
      [field.direction === -1 ? "$lt" : "$gt"]: normalizeCursorValue(
        field,
        cursorPayload[field.cursorKey]
      ),
    };

    return condition;
  });

  return { $or: conditions };
};

export const buildMongoSort = (sortDefinition) =>
  Object.fromEntries(
    sortDefinition.fields.map((field) => [field.path, field.direction])
  );

export const buildNextCursor = (job, sortDefinition) => {
  if (!job) return null;

  const payload = { sort: sortDefinition.name };

  sortDefinition.fields.forEach((field) => {
    let value = field.path
      .split(".")
      .reduce((current, key) => current?.[key], job);

    if (field.path === "salary.max") {
      value = value === undefined || value === null ? null : Number(value);
    }
    if (field.path === "applicationsCount") value = Number(value || 0);
    if (field.path === "isFeatured") value = Boolean(value);

    payload[field.cursorKey] =
      value instanceof Date ? value.toISOString() : value;
  });

  payload.id = String(job._id);
  return encodeJobCursor(payload);
};
