import multer from "multer";
import ApiError from "../utils/ApiError.js";

const storage = multer.memoryStorage();

const resumeMimeTypes = [
  "application/pdf",
];

const imageMimeTypes = ["image/jpeg", "image/png", "image/webp"];
const verificationDocumentMimeTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

const createUpload = ({ allowedMimeTypes, maxSizeBytes, fieldName }) => {
  return multer({
    storage,
    limits: {
      fileSize: maxSizeBytes,
      files: 1,
    },
    fileFilter: (req, file, cb) => {
      if (!allowedMimeTypes.includes(file.mimetype)) {
        return cb(
          new ApiError(
            400,
            `Invalid file type. Allowed types: ${allowedMimeTypes.join(", ")}`
          )
        );
      }

      cb(null, true);
    },
  }).single(fieldName);
};

export const uploadResumeFile = createUpload({
  allowedMimeTypes: resumeMimeTypes,
  maxSizeBytes: 1 * 1024 * 1024,
  fieldName: "resume",
});

export const uploadAvatarFile = createUpload({
  allowedMimeTypes: imageMimeTypes,
  maxSizeBytes: 300 * 1024,
  fieldName: "avatar",
});

export const uploadVerificationDocumentFile = createUpload({
  allowedMimeTypes: verificationDocumentMimeTypes,
  maxSizeBytes: 1 * 1024 * 1024,
  fieldName: "document",
});
