import { createApp } from "./app.js";
import { DB_PATH, PORT } from "./config.js";

const { app } = createApp({ dbPath: DB_PATH });

app.listen(PORT, () => {
  console.log(
    `MedAxis Hospital API listening on http://localhost:${PORT} (SQLite: ${DB_PATH})`,
  );
});
