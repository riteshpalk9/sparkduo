import { ZodError } from 'zod';

/**
 * Standardized Request Validation Middleware using Zod.
 * Validates request body, query params, and route params.
 * 
 * Returns HTTP 400 with a backward-compatible top-level `error` string
 * and modern RFC-style structured `details` array containing field-level issues.
 * 
 * @param {import('zod').ZodSchema | { body?: import('zod').ZodSchema, query?: import('zod').ZodSchema, params?: import('zod').ZodSchema }} schema
 */
export function validateRequest(schema) {
  return async (req, res, next) => {
    try {
      if (schema && typeof schema.safeParse === 'function') {
        // Direct schema provided (usually expects { body, query, params } or body)
        const parsed = await schema.parseAsync({
          body: req.body,
          query: req.query,
          params: req.params
        });
        if (parsed.body !== undefined) req.body = parsed.body;
        if (parsed.query !== undefined) req.query = parsed.query;
        if (parsed.params !== undefined) req.params = parsed.params;
        return next();
      }

      // Object with individual sub-schemas { body, query, params }
      if (schema?.params) {
        req.params = await schema.params.parseAsync(req.params);
      }
      if (schema?.query) {
        req.query = await schema.query.parseAsync(req.query);
      }
      if (schema?.body) {
        req.body = await schema.body.parseAsync(req.body);
      }

      next();
    } catch (err) {
      if (err instanceof ZodError || err.name === 'ZodError') {
        const issues = err.issues || err.errors || [];
        const firstMessage = issues[0]?.message || 'Validation failed';
        
        return res.status(400).json({
          error: firstMessage,
          code: 'VALIDATION_ERROR',
          details: issues.map(issue => ({
            field: issue.path.filter(p => p !== 'body' && p !== 'query' && p !== 'params').join('.') || issue.path.join('.'),
            message: issue.message,
            rule: issue.code
          }))
        });
      }
      next(err);
    }
  };
}

export default validateRequest;
