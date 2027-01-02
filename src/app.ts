import express, { type Express, type Request, type Response } from "express";
import errorHanlder from "./middleware/error-hanlder.js";
import notFound from "./middleware/not-found.js";
import eventRouter from "./modules/events/events.routes.js";
const app: Express = express();

app.use(express.json({ limit: "1MB" }));

app.route("/health").get((req: Request, res: Response) => {
  res.status(200).json({
    message: "Server is up and running",
  });
});

app.use("/events", eventRouter);
app.use(notFound);
app.use(errorHanlder);

export default app;
