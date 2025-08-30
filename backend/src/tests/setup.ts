import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// MongoDB memory server instance
let mongoServer: MongoMemoryServer;

// Setup before all tests
beforeAll(async () => {
  // Create MongoDB memory server
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();

  // Connect to MongoDB memory server
  await mongoose.connect(mongoUri);
});

// Cleanup after all tests
afterAll(async () => {
  // Disconnect from MongoDB
  await mongoose.disconnect();

  // Stop MongoDB memory server
  await mongoServer.stop();
});

// Clear database between tests
afterEach(async () => {
  // Get all collections
  const collections = mongoose.connection.collections;

  // Delete all documents in all collections
  for (const key in collections) {
    const collection = collections[key];
    await collection.deleteMany({});
  }
});

