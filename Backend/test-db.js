const mongoose = require('mongoose');

async function testConnection() {
  const uri = 'mongodb://ajsainii0001%40gmail.com:srv03OLagqIbdYBV@ac-cecwwej-shard-00-00.ikcosam.mongodb.net:27017,ac-cecwwej-shard-00-01.ikcosam.mongodb.net:27017,ac-cecwwej-shard-00-02.ikcosam.mongodb.net:27017/laptop_store?tls=true&authSource=admin&retryWrites=true&w=majority';
  
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.log("CONNECTED SUCCESSFULLY!");
    process.exit(0);
  } catch (err) {
    console.error("CONNECTION ERROR:", err.message);
    process.exit(1);
  }
}

testConnection();
