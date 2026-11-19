import net from "net";
import ApiError from "./ApiError.js";

const DEFAULT_TIMEOUT_MS = 10000;
const CHUNK_SIZE = 64 * 1024;

const isScanRequired = () =>
  String(process.env.MALWARE_SCAN_REQUIRED || "").toLowerCase() === "true" ||
  (process.env.NODE_ENV === "production" && String(process.env.MALWARE_SCAN_REQUIRED || "").toLowerCase() !== "false");

export const checkClamAvHealth = async ({ timeoutMs = 3000 } = {}) => {
  const host = process.env.CLAMAV_HOST?.trim();
  const port = Number(process.env.CLAMAV_PORT || 3310);
  if (!host) return { configured: false, ready: !isScanRequired(), status: "not_configured" };

  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    let response = "";
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve({ configured: true, ...result });
    };
    socket.setTimeout(Math.max(250, Number(timeoutMs) || 3000));
    socket.on("connect", () => socket.write("zPING\0"));
    socket.on("data", (data) => {
      response += data.toString("utf8");
      if (/PONG/i.test(response)) finish({ ready: true, status: "ready" });
    });
    socket.on("end", () => finish({ ready: /PONG/i.test(response), status: /PONG/i.test(response) ? "ready" : "invalid_response" }));
    socket.on("timeout", () => finish({ ready: false, status: "timeout" }));
    socket.on("error", (error) => finish({ ready: false, status: error?.code || "unavailable" }));
  });
};

export const scanBufferWithClamAv = async (buffer) => {
  const host = process.env.CLAMAV_HOST?.trim();
  const port = Number(process.env.CLAMAV_PORT || 3310);
  const timeoutMs = Number(process.env.CLAMAV_TIMEOUT_MS || DEFAULT_TIMEOUT_MS);

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { status: "skipped", reason: "empty_buffer" };
  }

  if (!host) {
    if (isScanRequired()) {
      throw new ApiError(503, "File security check is temporarily unavailable. Please try again shortly.", {
        code: "MALWARE_SCANNER_UNAVAILABLE",
      });
    }
    return { status: "skipped", reason: "clamav_not_configured" };
  }

  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port });
    let response = "";
    let settled = false;

    const settle = (callback, value) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      callback(value);
    };

    socket.setTimeout(timeoutMs);

    socket.on("connect", () => {
      socket.write("zINSTREAM\0");
      for (let offset = 0; offset < buffer.length; offset += CHUNK_SIZE) {
        const chunk = buffer.subarray(offset, offset + CHUNK_SIZE);
        const size = Buffer.alloc(4);
        size.writeUInt32BE(chunk.length, 0);
        socket.write(size);
        socket.write(chunk);
      }
      socket.write(Buffer.alloc(4));
    });

    socket.on("data", (data) => {
      response += data.toString("utf8");
    });

    socket.on("end", () => {
      const cleanResponse = response.trim();
      if (/\bOK\b/i.test(cleanResponse)) {
        return settle(resolve, { status: "clean", response: cleanResponse });
      }
      if (/\bFOUND\b/i.test(cleanResponse)) {
        return settle(
          reject,
          new ApiError(400, "This file did not pass security checks. Please upload a different file.", {
            code: "MALWARE_DETECTED",
            details: { scannerResponse: cleanResponse },
          })
        );
      }
      return settle(
        reject,
        new ApiError(503, "File security check is temporarily unavailable. Please try again shortly.", {
          code: "MALWARE_SCAN_FAILED",
          details: { scannerResponse: cleanResponse },
        })
      );
    });

    socket.on("timeout", () => {
      settle(
        reject,
        new ApiError(503, "File security check took too long. Please try again shortly.", {
          code: "MALWARE_SCAN_TIMEOUT",
        })
      );
    });

    socket.on("error", (error) => {
      if (!isScanRequired()) {
        return settle(resolve, { status: "skipped", reason: error.code || "scanner_error" });
      }
      return settle(
        reject,
        new ApiError(503, "File security check is temporarily unavailable. Please try again shortly.", {
          code: "MALWARE_SCANNER_UNAVAILABLE",
        })
      );
    });
  });
};
