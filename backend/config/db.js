const dns = require('dns');
const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the provided URI or process.env.MONGO_URI.
 */
const connectDB = async (uri = process.env.MONGO_URI) => {
  if (!uri) {
    throw new Error('MONGO_URI is not defined in environment variables.');
  }

  try {
    const conn = await mongoose.connect(uri);
    return conn;
  } catch (error) {
    // Fallback when local DNS resolver blocks SRV queries for mongodb+srv:// URIs
    if (error.syscall === 'querySrv' && error.code === 'ECONNREFUSED') {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      const conn = await mongoose.connect(uri);
      return conn;
    }
    throw error;
  }
};

module.exports = connectDB;
