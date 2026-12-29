
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";

let mongoServer;

// Connect to a temporary MongoDB database before tests
beforeAll(async () => {
  mongoServer = await MongoMemoryReplSet.create({
    replSet: {
      count: 1
    }
  });

  await mongoose.connect(mongoServer.getUri());

  console.log("Test MongoDB connected");
});

// Clear database collections after each test
afterEach(async () => {
  const collections = Object.values(
    mongoose.connection.collections
  );

  await Promise.all(
    collections.map((collection) => collection.deleteMany({}))
  );
});

// Disconnect and stop temporary MongoDB after all tests
afterAll(async () => {
  await mongoose.disconnect();

  if (mongoServer) {
    await mongoServer.stop();
  }

  console.log("Test MongoDB disconnected");
});
