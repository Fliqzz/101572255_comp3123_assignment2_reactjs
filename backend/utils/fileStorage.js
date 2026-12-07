const fs = require('fs/promises');
const path = require('path');
const logger = require('./logger');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const PUBLIC_PREFIX = '/uploads/';

// Converts a stored filename into the public path saved in MongoDB.
const toPublicPath = (filename) => `${PUBLIC_PREFIX}${filename}`;

// Deletes a previously stored picture. Only ever deletes inside UPLOAD_DIR:
// path.basename strips any "../" so a tampered value cannot escape the folder.
async function removeStoredFile(publicPath) {
  if (!publicPath || typeof publicPath !== 'string') return;
  const filename = path.basename(publicPath);
  if (!filename || filename === '.gitkeep') return;
  const fullPath = path.join(UPLOAD_DIR, filename);
  try {
    await fs.unlink(fullPath);
    logger.info(`Deleted upload ${filename}`);
  } catch (err) {
    if (err.code !== 'ENOENT') logger.warn(`Could not delete upload ${filename}: ${err.message}`);
  }
}

// Deletes the temp file multer just wrote (used when a later step fails).
async function discardUploadedFile(file) {
  if (file && file.filename) await removeStoredFile(toPublicPath(file.filename));
}

module.exports = { UPLOAD_DIR, toPublicPath, removeStoredFile, discardUploadedFile };
