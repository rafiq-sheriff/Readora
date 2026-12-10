import { Router } from 'express';
import {
  getDocument,
  listDocuments,
  uploadDocumentReserved,
} from '../controllers/document.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { pdfUpload } from '../middleware/upload.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  documentIdParamsSchema,
  listDocumentsQuerySchema,
  uploadDocumentBodySchema,
} from '../validators/document.validator.js';

export const documentRouter = Router();

documentRouter.use(requireAuth);

documentRouter.get('/', validate({ query: listDocumentsQuerySchema }), listDocuments);
documentRouter.get('/:documentId', validate({ params: documentIdParamsSchema }), getDocument);

// Reserved for Phase 4: PDF validation, private Storage upload, and background processing
documentRouter.post(
  '/upload',
  pdfUpload.single('file'),
  validate({ body: uploadDocumentBodySchema }),
  uploadDocumentReserved,
);
