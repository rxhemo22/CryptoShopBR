// Runs before every test file, before any app code reads the environment.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-long-enough-1234567890";
process.env.MONGODB_URI = "mongodb://127.0.0.1:1/never-used";
process.env.FRONTEND_URL = "http://localhost:5173";
process.env.LOG_LEVEL = "error";
