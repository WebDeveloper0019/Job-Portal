import multer from "multer";
import sharp from "sharp";
import ApiError from "../utils/ApiError.js";
import { scanBufferWithClamAv } from "../utils/clamAvScanner.js";

const storage = multer.memoryStorage();

const resumeMimeTypes = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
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
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": (buffer) =>
    buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04,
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

const replaceExtension = (fileName = "avatar", extension = ".webp") => {
  const cleanName = String(fileName || "avatar").replace(/\.[^.]+$/, "");
  return `${cleanName || "avatar"}${extension}`;
};

const reencodeAvatarImage = async (file) => {
  if (!file) return;

  try {
    const output = await sharp(file.buffer, {
      failOn: "warning",
      limitInputPixels: 16_000_000,
    })
      .rotate()
      .resize({ width: 512, height: 512, fit: "cover", withoutEnlargement: true })
      .webp({ quality: 82, effort: 4 })
      .toBuffer();

    file.buffer = output;
    file.mimetype = "image/webp";
    file.originalname = replaceExtension(file.originalname, ".webp");
    file.size = output.length;
    file.securityScan = file.securityScan || "clean";
    file.reencoded = true;
  } catch {
    throw new ApiError(400, "This image could not be processed. Please upload a clear JPG, PNG or WEBP image.");
  }
};

const createUpload = ({
  allowedMimeTypes,
  maxSizeBytes,
  fieldName,
  reencodeImage = false,
}) => {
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
    upload(req, res, async (error) => {
      if (error) return next(error);

      try {
        validateFileSignature(req.file, allowedMimeTypes);
        if (req.file?.buffer) {
          const scanResult = await scanBufferWithClamAv(req.file.buffer);
          req.file.securityScan = scanResult.status;
        }
        if (reencodeImage) {
          await reencodeAvatarImage(req.file);
          validateFileSignature(req.file, ["image/webp"]);
        }
        return next();
      } catch (validationError) {
        return next(validationError);
      }
    });
  };
};

export const uploadResumeFile = createUpload({
  allowedMimeTypes: resumeMimeTypes,
  maxSizeBytes: 5 * 1024 * 1024,
  fieldName: "resume",
});

export const uploadAvatarFile = createUpload({
  allowedMimeTypes: imageMimeTypes,
  maxSizeBytes: 300 * 1024,
  fieldName: "avatar",
  reencodeImage: true,
});

export const uploadBlogCoverImageFile = createUpload({
  allowedMimeTypes: imageMimeTypes,
  maxSizeBytes: 800 * 1024,
  fieldName: "coverImage",
});

export const uploadCompanyCoverImageFile = createUpload({
  allowedMimeTypes: imageMimeTypes,
  maxSizeBytes: 2 * 1024 * 1024,
  fieldName: "coverImage",
});

export const uploadCompanyMediaImageFile = createUpload({
  allowedMimeTypes: imageMimeTypes,
  maxSizeBytes: 2 * 1024 * 1024,
  fieldName: "media",
});

export const uploadVerificationDocumentFile = createUpload({
  allowedMimeTypes: verificationDocumentMimeTypes,
  maxSizeBytes: 10 * 1024 * 1024,
  fieldName: "document",
});

const supportAttachmentUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 3 },
  fileFilter: (req, file, cb) => {
    if (!verificationDocumentMimeTypes.includes(file.mimetype)) {
      return cb(new ApiError(400, "Support attachments must be PDF, DOCX, JPG, PNG or WEBP files."));
    }
    cb(null, true);
  },
}).array("attachments", 3);

export const uploadSupportAttachmentFiles = (req, res, next) => {
  supportAttachmentUpload(req, res, async (error) => {
    if (error) return next(error);
    try {
      for (const file of req.files || []) {
        validateFileSignature(file, verificationDocumentMimeTypes);
        const scanResult = await scanBufferWithClamAv(file.buffer);
        file.securityScan = scanResult.status;
      }
      return next();
    } catch (validationError) {
      return next(validationError);
    }
  });
};
