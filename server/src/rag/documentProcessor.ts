import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database.js';
import { CourseDocument, DocumentChunk } from '../types/index.js';
import fs from 'fs/promises';
import path from 'path';

export function chunkText(text: string, chunkSize: number = 512, overlap: number = 50): string[] {
  const chunks: string[] = [];
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  
  let currentChunk = '';
  
  for (const sentence of sentences) {
    if (currentChunk.length + sentence.length <= chunkSize) {
      currentChunk += sentence;
    } else {
      if (currentChunk) chunks.push(currentChunk.trim());
      // Keep overlap from previous chunk
      currentChunk = currentChunk.slice(-overlap) + sentence;
    }
  }
  
  if (currentChunk) {
    chunks.push(currentChunk.trim());
  }
  
  return chunks;
}

export async function processDocument(
  file: { path: string, originalname: string, mimetype: string, size: number },
  sessionId: string,
  teacherId: string
): Promise<CourseDocument> {
  let text = '';
  
  try {
    if (file.mimetype === 'application/pdf') {
      const { PDFParse } = await import('pdf-parse');
      const dataBuffer = await fs.readFile(file.path);
      const parser = new PDFParse({ data: dataBuffer });
      const textResult = await parser.getText();
      text = textResult.text;
    } else if (file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const mammoth = (await import('mammoth')).default;
      const result = await mammoth.extractRawText({ path: file.path });
      text = result.value;
    } else {
      text = await fs.readFile(file.path, 'utf8');
    }
    
    const chunks = chunkText(text);
    
    const docId = uuidv4();
    const document: CourseDocument = {
      id: docId,
      sessionId,
      teacherId,
      filename: path.basename(file.path),
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      chunkCount: chunks.length,
      status: 'ready',
      uploadedAt: new Date().toISOString()
    };
    
    await db.courseDocuments.insert(document);
    
    const docChunks: DocumentChunk[] = chunks.map((content, idx) => ({
      id: uuidv4(),
      documentId: docId,
      sessionId,
      content,
      chunkIndex: idx,
      metadata: { source: file.originalname, page: String(1) }
    } as DocumentChunk));
    
    for (const chunk of docChunks) {
      await db.documentChunks.insert(chunk);
    }
    
    return document;
  } catch (err) {
    throw new Error(`Failed to process document: ${err}`);
  }
}

export async function getDocumentChunks(documentId: string): Promise<DocumentChunk[]> {
  const chunks = await db.documentChunks.find({ documentId }).sort({ chunkIndex: 1 });
  return chunks as unknown as DocumentChunk[];
}

export async function getSessionDocuments(sessionId: string): Promise<CourseDocument[]> {
  const docs = await db.courseDocuments.find({ sessionId });
  return docs as unknown as CourseDocument[];
}

export async function deleteDocument(documentId: string): Promise<void> {
  await db.courseDocuments.remove({ id: documentId }, {});
  await db.documentChunks.remove({ documentId }, { multi: true });
}
