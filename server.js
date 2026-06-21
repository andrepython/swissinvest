const express = require("express");
const path = require("path");

const app = express();

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/stats", (req, res) => {
  res.json({
    visitors: Math.floor(Math.random() * 5000),
    uptime: process.uptime().toFixed(0),
    cpu: (Math.random() * 100).toFixed(1),
    memory: (Math.random() * 100).toFixed(1),
    status: "ONLINE"
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});