import express from "express";
import { probeRoute } from "./routes/probe.js";

const app = express();
app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.send("Fly probe service is running");
});

app.post("/probe", probeRoute);

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Fly probe listening on ${port}`);
});
