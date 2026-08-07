import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "crypto";
import path from "path";
import { r2Client } from "../config/r2.js";
import ApiError from "./ApiError.js";

const normalizeBucketAccess = ({ access, isPublic } = {}) => {
  if (access === "public" || isPublic === true) return "public";
  return "private";
};

const getBucketName = (options = {}) => {
  const bucketAccess = normalizeBucketAccess(options);
  const bucketName =
    bucketAccess === "public"
      ? process.env.R2_PUBLIC_BUCKET ||
        process.env.R2_PUBLIC_BUCKET_NAME ||
        process.env.R2_BUCKET_NAME
      : process.env.R2_PRIVATE_BUCKET ||
        process.env.R2_PRIVATE_BUCKET_NAME ||
        process.env.R2_BUCKET_NAME;

  if (!bucketName) {
    const envName = bucketAccess === "public" ? "R2_PUBLIC_BUCKET" : "R2_PRIVATE_BUCKET";
    throw new ApiError(500, `${envName} is missing in .env`);
  }

  return bucketName;
};

const normalizePublicUrl = () => {
  const publicUrl = process.env.R2_PUBLIC_URL?.trim();
  return publicUrl ? publicUrl.replace(/\/$/, "") : "";
};

const safeFileName = (fileName = "file") => {
  const ext = path.extname(fileName).toLowerCase();
  const baseName = path
    .basename(fileName, ext)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);

  return `${baseName || "file"}${ext}`;
};

export const buildR2Key = ({ folder, ownerId, originalName }) => {
  const randomId = crypto.randomBytes(8).toString("hex");
  const timestamp = Date.now();
  const cleanName = safeFileName(originalName);

  return `${folder}/${ownerId}/${timestamp}-${randomId}-${cleanName}`;
};

export const getPublicR2Url = (key) => {
  const publicUrl = normalizePublicUrl();
  return publicUrl ? `${publicUrl}/${key}` : "";
};

export const buildR2GetObjectCommand = (key, options = {}) =>
  new GetObjectCommand({
    Bucket: getBucketName(options),
    Key: key,
    ...(options.responseContentDisposition
      ? { ResponseContentDisposition: options.responseContentDisposition }
      : {}),
    ...(options.responseContentType
      ? { ResponseContentType: options.responseContentType }
      : {}),
  });

export const getR2Object = async (key, options = {}) =>
  r2Client.send(buildR2GetObjectCommand(key, options));

export const getR2SignedUrl = async (key, expiresIn = 60 * 10, options = {}) => {
  const command = buildR2GetObjectCommand(key, options);

  return getSignedUrl(r2Client, command, { expiresIn });
};

export const uploadBufferToR2 = async ({
  key,
  buffer,
  contentType,
  cacheControl,
  contentDisposition,
  isPublic = false,
  access,
  metadata = {},
}) => {
  if (!buffer) {
    throw new ApiError(400, "File buffer is required for upload.");
  }

  const bucketAccess = normalizeBucketAccess({ access, isPublic });
  const bucketName = getBucketName({ access: bucketAccess });

  try {
    await r2Client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        CacheControl: cacheControl,
        ContentDisposition: contentDisposition,
        Metadata: metadata,
      })
    );
  } catch (error) {
    if (error?.name === "AccessDenied" || error?.Code === "AccessDenied") {
      const storageError = new ApiError(
        503,
        `R2 denied write access to the configured ${bucketAccess} bucket. ` +
          "Verify that the API token has Object Read & Write permission for this bucket.",
        { code: "STORAGE_ACCESS_DENIED" }
      );
      storageError.cause = error;
      throw storageError;
    }

    throw error;
  }

  return {
    key,
    bucket: bucketName,
    access: bucketAccess,
    url: bucketAccess === "public" ? getPublicR2Url(key) : "",
  };
};

export const deleteFromR2 = async (key, options = {}) => {
  if (!key) return;

  await r2Client.send(
    new DeleteObjectCommand({
      Bucket: getBucketName(options),
      Key: key,
    })
  );
};

