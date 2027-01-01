import express, { type Express, type Request, type Response } from "express";

const app: Express = express();

app.route("/health").get((req: Request, res: Response) => {
  res.status(200).json({
    message: "Server is up and running",
  });
});

app.listen(3000, () => {
  console.log(`App is running on port 3000`);
});
