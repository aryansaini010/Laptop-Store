const { MongoClient } = require('mongodb');

async function findRS() {
  const uri = 'mongodb://ajsainii0001%40gmail.com:srv03OLagqIbdYBV@ac-cecwwej-shard-00-00.ikcosam.mongodb.net:27017/laptop_store?tls=true&directConnection=true&authSource=admin';
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    const db = client.db('admin');
    const result = await db.command({ isMaster: 1 });
    console.log('Replica Set Name:', result.setName);
    await client.close();
  } catch (err) {
    console.error('Error:', err.message);
  }
}

findRS();
