import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { authMiddleware } from '../middleware/auth.js';
import { processDocument, getSessionDocuments, deleteDocument } from '../rag/documentProcessor.js';
import { config } from '../config/env.js';
import fs from 'fs';
import { db } from '../config/database.js';
const uploadDir = 'uploads/';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        // Sanitize filename: remove path separators and null bytes
        const safeName = file.originalname.replace(/[/\\:\0]/g, '_');
        cb(null, `${Date.now()}-${safeName}`);
    }
});
const upload = multer({
    storage,
    limits: { fileSize: config.maxFileSize || 10 * 1024 * 1024 }, // 10MB default
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['.pdf', '.docx', '.txt'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowedTypes.includes(ext)) {
            cb(null, true);
        }
        else {
            cb(new Error('Invalid file type'));
        }
    }
});
/** Helper: resolve a document's file path safely within the uploads dir */
function resolveDocPath(doc) {
    const safeFilename = path.basename(doc.filename || '');
    const safeOriginalName = path.basename(doc.originalName || '');
    const uploadsAbsolute = path.resolve('uploads');
    // Try stored filename first
    let candidate = path.resolve('uploads', safeFilename);
    if (candidate.startsWith(uploadsAbsolute) && fs.existsSync(candidate))
        return candidate;
    // Fallback: original name
    candidate = path.resolve('uploads', safeOriginalName);
    if (candidate.startsWith(uploadsAbsolute) && fs.existsSync(candidate))
        return candidate;
    // Legacy search
    const files = fs.readdirSync('uploads');
    const matched = files.find(f => f.endsWith(safeOriginalName));
    if (matched) {
        candidate = path.resolve('uploads', matched);
        if (candidate.startsWith(uploadsAbsolute))
            return candidate;
    }
    return null;
}
const router = Router();
// Upload document
router.post('/upload', authMiddleware, upload.single('document'), async (req, res) => {
    try {
        const file = req.file;
        const { sessionId } = req.body;
        if (!file)
            return res.status(400).json({ error: 'No file uploaded' });
        if (!sessionId)
            return res.status(400).json({ error: 'Session ID is required' });
        if (!req.teacherId)
            return res.status(401).json({ error: 'Unauthorized' });
        const doc = await processDocument(file, sessionId, req.teacherId);
        res.json(doc);
    }
    catch (error) {
        console.error('Document upload processing error:', error);
        res.status(500).json({ error: 'Failed to process document' });
    }
});
// IMPORTANT: Specific routes MUST come before the catch-all /:sessionId route
// Otherwise Express treats "download", "view" etc. as a sessionId parameter
// Download document file
router.get('/download/:documentId', async (req, res) => {
    try {
        const { documentId } = req.params;
        const doc = await db.courseDocuments.findOne({ id: documentId });
        if (!doc) {
            return res.status(404).json({ error: 'Document not found' });
        }
        const finalPath = resolveDocPath(doc);
        if (!finalPath) {
            return res.status(404).json({ error: 'Physical file not found on disk' });
        }
        res.download(finalPath, path.basename(doc.originalName || doc.filename));
    }
    catch (error) {
        console.error('File download error:', error);
        res.status(500).json({ error: 'Failed to download document' });
    }
});
// View document inline
router.get('/view/:documentId', async (req, res) => {
    try {
        const { documentId } = req.params;
        const doc = await db.courseDocuments.findOne({ id: documentId });
        if (!doc) {
            return res.status(404).json({ error: 'Document not found' });
        }
        const finalPath = resolveDocPath(doc);
        if (!finalPath) {
            return res.status(404).json({ error: 'Physical file not found on disk' });
        }
        res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream');
        res.setHeader('Content-Disposition', 'inline');
        res.sendFile(finalPath);
    }
    catch (error) {
        console.error('File view error:', error);
        res.status(500).json({ error: 'Failed to view document' });
    }
});
// Delete document
router.delete('/:documentId', authMiddleware, async (req, res) => {
    try {
        const documentId = req.params.documentId;
        await deleteDocument(documentId);
        res.status(204).send();
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to delete document' });
    }
});
// List documents for a session — catch-all route MUST be last
router.get('/:sessionId', async (req, res) => {
    try {
        const sessionId = req.params.sessionId;
        const docs = await getSessionDocuments(sessionId);
        res.json(docs);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch documents' });
    }
});
export default router;
