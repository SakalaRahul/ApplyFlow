import dns from 'node:dns';
import mongoose from 'mongoose';

const connectDB = async () => {
  const { MONGODB_URI } = process.env;

  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is required.');
  }

  const dnsServers = process.env.DNS_SERVERS;
  if (dnsServers) {
    dns.setServers(dnsServers.split(',').map((server) => server.trim()));
  }

  await mongoose.connect(MONGODB_URI);
  console.log('MongoDB connected successfully.');
};

export default connectDB;
