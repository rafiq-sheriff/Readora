import type { NextFunction, Request, Response } from 'express';
import * as documentService from '../services/document.service.js';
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

export async function uploadDocument(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> {
  try {
    const { title, description } = req.body as { title?: string; description?: string };
    const result = await documentService.uploadDocument(
      req.user!.id,
      req.accessToken!,
      req.file,
      { title, description },
    );
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Document uploaded to private storage successfully',
      data: result,
      requestId: req.requestId,
    });
  } catch (err) {
    return next(err);
  }
}

export async function uploadDocumentVersion(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> {
  try {
    const documentId = req.params.documentId as string;
    const result = await documentService.uploadDocumentVersion(
      req.user!.id,
      req.accessToken!,
      documentId,
      req.file,
    );
    return sendSuccess(res, {
      statusCode: 201,
      message: 'New document version processed and activated',
      data: result,
      requestId: req.requestId,
    });
  } catch (err) {
    return next(err);
  }
}

export async function retryDocumentProcessing(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> {
  try {
    const documentId = req.params.documentId as string;
    const result = await documentService.retryDocumentProcessing(
      req.user!.id,
      req.accessToken!,
      documentId,
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Document processing retried successfully',
      data: result,
      requestId: req.requestId,
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteDocument(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> {
  try {
    const documentId = req.params.documentId as string;
    await documentService.deleteDocument(req.user!.id, req.accessToken!, documentId);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Document deleted successfully',
      data: { deleted: true, documentId },
      requestId: req.requestId,
    });
  } catch (err) {
    return next(err);
  }
}
