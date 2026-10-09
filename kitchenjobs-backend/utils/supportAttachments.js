import { buildR2Key, deleteFromR2, getR2SignedUrl, uploadBufferToR2 } from "./r2Storage.js";

const safeDownloadName = (value = "attachment") =>
  String(value || "attachment")
    .replace(/["\\\r\n]/g, "_")
    .replace(/[^\x20-\x7E]/g, "_")
    .slice(0, 180) || "attachment";

const attachmentDisposition = (fileName) => `attachment; filename="${safeDownloadName(fileName)}"`;

export const storeSupportAttachments = async ({ files = [], ticketId, uploaderId }) => {
  const stored = [];
  try {
    for (const file of files) {
      const key = buildR2Key({
        folder: `support/tickets/${ticketId}`,
        ownerId: uploaderId,
        originalName: file.originalname,
      });
      const uploaded = await uploadBufferToR2({
        key,
        buffer: file.buffer,
        contentType: file.mimetype,
        contentDisposition: attachmentDisposition(file.originalname),
        metadata: {
          ticketId: String(ticketId),
          uploadedBy: String(uploaderId),
          originalName: safeDownloadName(file.originalname),
          securityScan: file.securityScan || "skipped",
        },
      });
      stored.push({
        key: uploaded.key,
        originalName: safeDownloadName(file.originalname),
        fileType: file.mimetype,
        size: file.size,
        securityScan: file.securityScan || "skipped",
        uploadedAt: new Date(),
      });
    }
    return stored;
  } catch (error) {
    await Promise.allSettled(stored.map((attachment) => deleteFromR2(attachment.key)));
    throw error;
  }
};

export const withSupportAttachmentUrls = async (ticketValue) => {
  const ticket = ticketValue?.toObject ? ticketValue.toObject() : ticketValue;
  if (!ticket) return ticket;
  return {
    ...ticket,
    messages: await Promise.all((ticket.messages || []).map(async (message) => ({
      ...message,
      attachments: await Promise.all((message.attachments || []).map(async (attachment) => ({
        ...attachment,
        url: await getR2SignedUrl(attachment.key, 60 * 10, {
          responseContentDisposition: attachmentDisposition(attachment.originalName),
          responseContentType: attachment.fileType || "application/octet-stream",
        }),
      }))),
    }))),
  };
};
