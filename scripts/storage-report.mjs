import fs from "node:fs";
import path from "node:path";

const dbPath = path.resolve(process.env.CCS_DB_PATH || "./data/ccs.db");
const mediaDir = path.resolve(process.env.CCS_MEDIA_DIR || "./storage/media");
const limitMb = Number(process.env.CCS_VOLUME_LIMIT_MB || "500");
const limitBytes =
  Number.isFinite(limitMb) && limitMb > 0 ? limitMb * 1024 * 1024 : 500 * 1024 * 1024;

function fileSize(filePath) {
  try {
    return fs.statSync(filePath).size;
  } catch {
    return 0;
  }
}

function dirStats(dir) {
  let bytes = 0;
  let files = 0;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return { bytes: 0, files: 0 };
  }
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = dirStats(fullPath);
      bytes += nested.bytes;
      files += nested.files;
    } else if (entry.isFile()) {
      bytes += fileSize(fullPath);
      files += 1;
    }
  }
  return { bytes, files };
}

const dbBytes =
  fileSize(dbPath) +
  fileSize(`${dbPath}-wal`) +
  fileSize(`${dbPath}-shm`) +
  fileSize(`${dbPath}-journal`);
const media = dirStats(mediaDir);
const totalBytes = dbBytes + media.bytes;
const usagePercent = (totalBytes / limitBytes) * 100;
const status = usagePercent >= 95 ? "critical" : usagePercent >= 80 ? "warning" : "ok";

console.log(
  JSON.stringify(
    {
      dbPath,
      mediaDir,
      dbBytes,
      mediaBytes: media.bytes,
      mediaFiles: media.files,
      totalBytes,
      limitMb: Math.round((limitBytes / (1024 * 1024)) * 100) / 100,
      usagePercent: Math.round(usagePercent * 100) / 100,
      status,
    },
    null,
    2,
  ),
);

// Non-zero exit makes this script usable by monitoring/cron.
if (status === "critical") {
  console.error("Storage usage is at or above 95% of the configured volume limit.");
  process.exit(1);
}
