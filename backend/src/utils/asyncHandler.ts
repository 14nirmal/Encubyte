import { NextFunction, Request, Response } from 'express';

/**
 * Wraps an async Express route handler so rejected promises are forwarded
 * to the global error-handling middleware without repetitive try/catch blocks.
 */
export function asyncHandler<TReq extends Request = Request>(
  fn: (req: TReq, res: Response, next: NextFunction) => Promise<void>,
) {
  return (req: TReq, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
