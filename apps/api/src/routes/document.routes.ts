import { Router } from 'express';
import {
  deleteDocument,
  getDocument,
  listDocuments,
  retryDocumentProcessing,
  uploadDocument,
  uploadDocumentVersion,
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
documentRouter.post(
  '/upload',
  pdfUpload.single('file'),
  validate({ body: uploadDocumentBodySchema }),
  uploadDocument,
);
documentRouter.post(
  '/:documentId/versions',
  validate({ params: documentIdParamsSchema }),
  pdfUpload.single('file'),
  uploadDocumentVersion,
);
documentRouter.post(
  '/:documentId/retry',
  validate({ params: documentIdParamsSchema }),
  retryDocumentProcessing,
);
documentRouter.delete('/:documentId', validate({ params: documentIdParamsSchema }), deleteDocument);
