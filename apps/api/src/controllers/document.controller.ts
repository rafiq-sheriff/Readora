import type { NextFunction, Request, Response } from 'express';
import * as documentService from '../services/document.service.js';
import { AppError } from '../utils/app-error.js';
import { sendSuccess } from '../utils/api-response.js';
import type { ListDocumentsQuery } from '../validators/document.validator.js';

export async function listDocuments(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> {
  try {
    const result = await documentService.listDocuments(
      req.user!.id,
      req.accessToken!,
      req.query as unknown as ListDocumentsQuery,
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Documents retrieved successfully',
      data: result,
      requestId: req.requestId,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getDocument(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> {
  try {
    const documentId = req.params.documentId as string;
    const document = await documentService.getDocumentById(
      req.user!.id,
      req.accessToken!,
      documentId,
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Document retrieved successfully',
      data: { document },
      requestId: req.requestId,
    });
  } catch (err) {
    return next(err);
  }
}

export function uploadDocumentReserved(
  _req: Request,
  _res: Response,
  next: NextFunction,
): void {
  next(
    AppError.notImplemented(
      'Document upload and PDF processing pipeline is reserved for Phase 4',
      'UPLOAD_NOT_IMPLEMENTED',
    ),
  );
}
