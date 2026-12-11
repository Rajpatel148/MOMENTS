import app from "./app";
import connectToDB from "./utils/dbConnection";

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || "127.0.0.1";

const startServer = async () => {
  try {
    await connectToDB();
    console.log("✅ Database connected");

    const server = app.listen(Number(PORT), HOST, () => {
      console.log(`🚀 Server running at http://${HOST}:${PORT}`);
    });

    server.on("error", (err: unknown) => {
      console.error("❌ Server error:", err);
      process.exit(1);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
