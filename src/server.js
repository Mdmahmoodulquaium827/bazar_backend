
import config from "./config/env.js";

import connectDB from "./config/db.js";
import app from "./app.js";

// Get port from environment variables
const PORT = config.PORT;

// Connect to MongoDB and start server
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Start Express server
    app.listen(PORT, () => {
      console.log(`BAZAR Backend running on port ${PORT}`);
    });

  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

// Start the application
startServer();
