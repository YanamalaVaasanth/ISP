import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
export function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Authentication required' });
        return;
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, config.jwtSecret);
        req.teacherId = decoded.id;
        next();
    }
    catch {
        res.status(401).json({ error: 'Invalid or expired token' });
    }
}
export function generateToken(teacherId) {
    return jwt.sign({ id: teacherId }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}
