import multer from 'multer';
import { AppError } from '../utils/app-error.js';

export const MAX_PDF_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB (matches readora-documents bucket limit)

export const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PDF_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    if (file.mimetype !== 'application/pdf') {
      return callback(
        new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Only application/pdf files are supported'),
      );
    }
    return callback(null, true);
  },
});
