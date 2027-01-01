import app from "./app.js";
import dotenv from "dotenv";
import { env } from "./config/env.js";
dotenv.config({});

const PORT: number = env.PORT;

app.listen(PORT, () => {
  console.log(`App is running on port ${PORT}`);
});
