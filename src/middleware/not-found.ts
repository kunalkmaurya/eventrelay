import { type RequestHandler, type Request, type Response } from "express";

const notFound: RequestHandler = (_req: Request, res: Response) => {
  res.status(404).json({
    message: "Route not found",
  });
};

export default notFound;
