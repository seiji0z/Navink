import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import db from "./db.js";

dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Navink backend running...");
});

// LOGIN ENDPOINT
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  const sql = `
    SELECT * FROM Staff 
    WHERE email = ? AND access_level = ?
  `;

  db.query(sql, [email, password], (err, results) => {
    if (err) {
      return res.status(500).json({ error: "Database error", details: err });
    }

    if (results.length === 0) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    return res.json({ message: "Login successful", user: results[0] });
  });
});

// START SERVER
app.listen(5000, () => {
  console.log("Server running on port 5000");
});