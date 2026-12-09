import { extractText, getDocumentProxy } from 'unpdf';
import { HttpError } from '../utils/httpError.js';

export const MAX_RESUME_CHARS = 8000;

/** Remove contact details before the text goes to an AI provider. Names and addresses are not detected. */
export const redactContacts = (text) =>
  text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email]')
    .replace(/(?<!\w)\+?\d[\d ()-]{8,}\d(?!\w)/g, (match) =>
      // Ten or more digits is a phone number; shorter runs are usually year ranges.
      match.replace(/\D/g, '').length >= 10 ? '[phone]' : match,
    );

export async function readResume(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.subarray(0, 5).toString() !== '%PDF-') {
    throw new HttpError(400, 'Upload a PDF file.');
  }
  let text;
  try {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    if (pdf.numPages > 10) throw new HttpError(400, 'Upload a resume of 10 pages or fewer.');
    ({ text } = await extractText(pdf, { mergePages: true }));
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(400, 'Could not read that PDF. Paste your resume text instead.');
  }
  const clean = redactContacts(text).trim().slice(0, MAX_RESUME_CHARS);
  if (clean.length < 50) {
    throw new HttpError(400, 'No text found in that PDF (it may be a scan). Paste your resume text instead.');
  }
  return clean;
}
