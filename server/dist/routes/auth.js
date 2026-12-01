import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database.js';
import { authMiddleware, generateToken } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
const router = Router();
const registerSchema = z.object({
    name: z.string().min(2).max(100),
    email: z.string().email(),
    password: z.string().min(6).max(100),
    department: z.string().min(1).max(100),
    subjects: z.array(z.string()).min(1),
});
const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
});
const updateProfileSchema = z.object({
    name: z.string().min(2).max(100).optional(),
    department: z.string().min(1).max(100).optional(),
    subjects: z.array(z.string()).optional(),
    profilePicture: z.string().optional(),
});
router.post('/register', validate(registerSchema), async (req, res) => {
    try {
        const { name, email, password, department, subjects } = req.body;
        const existing = await db.teachers.findOne({ email });
        if (existing) {
            res.status(409).json({ error: 'Email already registered' });
            return;
        }
        const hashedPassword = await bcrypt.hash(password, 12);
        const teacher = {
            id: uuidv4(),
            name,
            email,
            password: hashedPassword,
            department,
            subjects,
            profilePicture: '',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        await db.teachers.insert(teacher);
        const token = generateToken(teacher.id);
        const { password: _, ...teacherData } = teacher;
        res.status(201).json({ token, teacher: teacherData });
    }
    catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});
router.post('/login', validate(loginSchema), async (req, res) => {
    try {
        const { email, password } = req.body;
        const teacher = await db.teachers.findOne({ email });
        if (!teacher) {
            res.status(401).json({ error: 'Invalid email or password' });
            return;
        }
        const isValid = await bcrypt.compare(password, teacher.password);
        if (!isValid) {
            res.status(401).json({ error: 'Invalid email or password' });
            return;
        }
        const token = generateToken(teacher.id);
        const { password: _, ...teacherData } = teacher;
        res.json({ token, teacher: teacherData });
    }
    catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});
router.get('/profile', authMiddleware, async (req, res) => {
    try {
        const teacher = await db.teachers.findOne({ id: req.teacherId });
        if (!teacher) {
            res.status(404).json({ error: 'Teacher not found' });
            return;
        }
        const { password: _, ...teacherData } = teacher;
        res.json(teacherData);
    }
    catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({ error: 'Failed to fetch profile' });
    }
});
router.put('/profile', authMiddleware, validate(updateProfileSchema), async (req, res) => {
    try {
        const updates = { ...req.body, updatedAt: new Date().toISOString() };
        await db.teachers.update({ id: req.teacherId }, { $set: updates });
        const teacher = await db.teachers.findOne({ id: req.teacherId });
        if (!teacher) {
            res.status(404).json({ error: 'Teacher not found' });
            return;
        }
        const { password: _, ...teacherData } = teacher;
        res.json(teacherData);
    }
    catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Failed to update profile' });
    }
});
export default router;
