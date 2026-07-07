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

const fileSignatures = {
  "application/pdf": (buffer) =>
    buffer.length >= 4 && buffer.subarray(0, 4).toString("ascii") === "%PDF",
  "image/jpeg": (buffer) =>
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff,
  "image/png": (buffer) =>
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a,
  "image/webp": (buffer) =>
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP",
};

const validateFileSignature = (file, allowedMimeTypes) => {
  if (!file) return;

  const validator = fileSignatures[file.mimetype];
  if (!validator || !allowedMimeTypes.includes(file.mimetype)) {
    throw new ApiError(400, "Invalid file type.");
  }

  if (!Buffer.isBuffer(file.buffer) || !validator(file.buffer)) {
    throw new ApiError(
      400,
      "Uploaded file content does not match the selected file type."
    );
  }
};

const createUpload = ({ allowedMimeTypes, maxSizeBytes, fieldName }) => {
  const upload = multer({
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

  return (req, res, next) => {
    upload(req, res, (error) => {
      if (error) return next(error);

      try {
        validateFileSignature(req.file, allowedMimeTypes);
        return next();
      } catch (validationError) {
        return next(validationError);
      }
    });
  };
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

export const uploadBlogCoverImageFile = createUpload({
  allowedMimeTypes: imageMimeTypes,
  maxSizeBytes: 800 * 1024,
  fieldName: "coverImage",
});

export const uploadVerificationDocumentFile = createUpload({
  allowedMimeTypes: verificationDocumentMimeTypes,
  maxSizeBytes: 1 * 1024 * 1024,
  fieldName: "document",
});
