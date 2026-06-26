import { Request, Response, NextFunction } from 'express';

export interface CustomError extends Error {
  status?: number;
}

export const errorHandler = (
  err: CustomError,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';

  console.error(`[Error Handler] [${req.method} ${req.url}]`, err);

  res.status(status).json({
    success: false,
    error: {
      status,
      message,
    },
  });
};
