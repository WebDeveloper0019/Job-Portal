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

const getBucketName = () => {
  if (!process.env.R2_BUCKET_NAME) {
    throw new ApiError(500, "R2_BUCKET_NAME is missing in .env");
  }

  return process.env.R2_BUCKET_NAME;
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

export const buildR2GetObjectCommand = (key) =>
  new GetObjectCommand({
    Bucket: getBucketName(),
    Key: key,
  });

export const getR2Object = async (key) => r2Client.send(buildR2GetObjectCommand(key));

export const getR2SignedUrl = async (key, expiresIn = 60 * 10) => {
  const command = buildR2GetObjectCommand(key);

  return getSignedUrl(r2Client, command, { expiresIn });
};

export const uploadBufferToR2 = async ({
  key,
  buffer,
  contentType,
  metadata = {},
}) => {
  if (!buffer) {
    throw new ApiError(400, "File buffer is required for upload.");
  }

  await r2Client.send(
    new PutObjectCommand({
      Bucket: getBucketName(),
      Key: key,
      Body: buffer,
      ContentType: contentType,
      Metadata: metadata,
    })
  );

  return {
    key,
    url: getPublicR2Url(key),
  };
};

export const deleteFromR2 = async (key) => {
  if (!key) return;

  await r2Client.send(
    new DeleteObjectCommand({
      Bucket: getBucketName(),
      Key: key,
    })
  );
};

