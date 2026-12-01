import { ZodError } from 'zod';
export function validate(schema) {
    return (req, res, next) => {
        try {
            // If schema expects a body-level object (most cases), validate req.body
            req.body = schema.parse(req.body);
            next();
        }
        catch (error) {
            if (error instanceof ZodError) {
                res.status(400).json({
                    error: 'Validation failed',
                    details: error.errors.map(e => ({
                        field: e.path.join('.'),
                        message: e.message,
                    })),
                });
                return;
            }
            next(error);
        }
    };
}
