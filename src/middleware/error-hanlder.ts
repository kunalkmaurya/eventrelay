import {
  type ErrorRequestHandler,
  type NextFunction,
  type Request,
  type Response,
} from "express";

const errorHanlder: ErrorRequestHandler = (
  err,
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (res.headersSent) {
    return next(err);
  }
  res.status(500).json({
    message: "Internal Server Error",
  });
};

export default errorHanlder;
