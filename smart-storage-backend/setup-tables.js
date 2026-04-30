require("dotenv").config();
const { DynamoDBClient, CreateTableCommand } = require("@aws-sdk/client-dynamodb");

const client = new DynamoDBClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY,
    secretAccessKey: process.env.AWS_SECRET_KEY
  }
});

const tables = [
  {
    TableName: "Users",
    KeySchema: [{ AttributeName: "email", KeyType: "HASH" }],
    AttributeDefinitions: [{ AttributeName: "email", AttributeType: "S" }],
    BillingMode: "PAY_PER_REQUEST"
  },
  {
    TableName: "Files",
    KeySchema: [
      { AttributeName: "userId", KeyType: "HASH" },
      { AttributeName: "fileName", KeyType: "RANGE" }
    ],
    AttributeDefinitions: [
      { AttributeName: "userId", AttributeType: "S" },
      { AttributeName: "fileName", AttributeType: "S" }
    ],
    BillingMode: "PAY_PER_REQUEST"
  },
  {
    TableName: "Chunks",
    KeySchema: [
      { AttributeName: "fileId", KeyType: "HASH" },
      { AttributeName: "chunkIndex", KeyType: "RANGE" }
    ],
    AttributeDefinitions: [
      { AttributeName: "fileId", AttributeType: "S" },
      { AttributeName: "chunkIndex", AttributeType: "N" }
    ],
    BillingMode: "PAY_PER_REQUEST"
  }
];

(async () => {
  for (const table of tables) {
    try {
      await client.send(new CreateTableCommand(table));
      console.log(`✅ Table created: ${table.TableName}`);
    } catch (e) {
      if (e.name === "ResourceInUseException") {
        console.log(`⚠️  Table already exists: ${table.TableName}`);
      } else {
        console.error(`❌ Error creating ${table.TableName}:`, e.message);
      }
    }
  }
})();
