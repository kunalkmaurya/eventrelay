import app from "./app.js";
import dotenv from "dotenv";
dotenv.config({});

const PORT: number = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`App is running on port ${PORT}`);
});
