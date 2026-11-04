/**
 * Wraps an async route handler and forwards rejected promises to next(err).
 * Usage: router.get('/', asyncWrapper(async (req, res) => { ... }));
 */
export default fn => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

