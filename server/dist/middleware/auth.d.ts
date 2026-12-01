import { Request, Response, NextFunction } from 'express';
export interface AuthRequest extends Request {
    teacherId?: string;
}
export declare function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): void;
export declare function generateToken(teacherId: string): string;
