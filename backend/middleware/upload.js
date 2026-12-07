// Profile picture upload handling with multer.
//  - only JPEG / PNG / WebP (checked by MIME type AND by the file's magic bytes)
//  - max size from MAX_UPLOAD_BYTES (2 MB default), one file only
//  - random file name; the client's original file name is never used on disk
const crypto = require('crypto');
const fs = require('fs/promises');
const multer = require('multer');
const { maxUploadBytes } = require('../config/env');
const AppError = require('../utils/AppError');
const { UPLOAD_DIR, discardUploadedFile } = require('../utils/fileStorage');
const logger = require('../utils/logger');

const FIELD_NAME = 'profile_picture';
const MIME_TO_EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const maxMb = (maxUploadBytes / (1024 * 1024)).toFixed(0);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${MIME_TO_EXT[file.mimetype]}`),
});

const fileFilter = (_req, file, cb) => {
  if (MIME_TO_EXT[file.mimetype]) return cb(null, true);
  return cb(new AppError(400, 'Profile picture must be a JPEG, PNG or WebP image.'));
};

const multerUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: maxUploadBytes, files: 1, fields: 20 },
}).single(FIELD_NAME);

// Reads the first bytes of the file to confirm it really is the image type it claims.
async function hasImageSignature(filePath, mimetype) {
  const handle = await fs.open(filePath, 'r');
  try {
    const buf = Buffer.alloc(12);
    await handle.read(buf, 0, 12, 0);
    if (mimetype === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    if (mimetype === 'image/png') return buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    if (mimetype === 'image/webp') return buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
    return false;
  } finally {
    await handle.close();
  }
}

// Express middleware wrapping multer so its errors become clean JSON 400s.
module.exports = function uploadProfilePicture(req, res, next) {
  multerUpload(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? `Profile picture is too large. Maximum size is ${maxMb} MB.`
          : err.code === 'LIMIT_UNEXPECTED_FILE'
            ? `Upload exactly one image in the "${FIELD_NAME}" field.`
            : 'The uploaded file could not be processed.';
      logger.warn(`Upload rejected (${err.code}) user=${req.user && req.user.id}`);
      return next(new AppError(400, message));
    }
    if (err) {
      if (err.statusCode === 400) logger.warn(`Upload rejected (bad type) user=${req.user && req.user.id}`);
      return next(err);
    }
    if (!req.file) return next();

    try {
      const ok = await hasImageSignature(req.file.path, req.file.mimetype);
      if (!ok) {
        await discardUploadedFile(req.file);
        logger.warn(`Upload rejected (content does not match type) user=${req.user.id}`);
        return next(new AppError(400, 'Profile picture must be a JPEG, PNG or WebP image.'));
      }
      return next();
    } catch (e) {
      await discardUploadedFile(req.file);
      return next(e);
    }
  });
};
