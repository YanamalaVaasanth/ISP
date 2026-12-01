import { CourseDocument, DocumentChunk } from '../types/index.js';
export declare function chunkText(text: string, chunkSize?: number, overlap?: number): string[];
export declare function processDocument(file: {
    path: string;
    originalname: string;
    mimetype: string;
    size: number;
}, sessionId: string, teacherId: string): Promise<CourseDocument>;
export declare function getDocumentChunks(documentId: string): Promise<DocumentChunk[]>;
export declare function getSessionDocuments(sessionId: string): Promise<CourseDocument[]>;
export declare function deleteDocument(documentId: string): Promise<void>;
