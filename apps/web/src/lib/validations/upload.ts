export const MAX_PDF_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB (matches backend Multer & Supabase Storage limit)

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export function validatePdfFile(file: File): FileValidationResult {
  const isPdfMime = file.type === 'application/pdf';
  const hasPdfExtension = file.name.toLowerCase().endsWith('.pdf');

  if (!isPdfMime && !hasPdfExtension) {
    return {
      valid: false,
      error: 'Only PDF files (.pdf) are supported.',
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected file is empty.',
    };
  }

  if (file.size > MAX_PDF_SIZE_BYTES) {
    return {
      valid: false,
      error: 'File size exceeds the 20 MB maximum upload limit.',
    };
  }

  return { valid: true };
}
