const { s3, dynamoDB } = require("../config/aws");
const { PutObjectCommand, GetObjectCommand } = require("@aws-sdk/client-s3");
const { PutCommand, QueryCommand } = require("@aws-sdk/lib-dynamodb");
const { v4: uuidv4 } = require("uuid");

// Upload
exports.uploadFile = async (req, res) => {
  try {
    const file = req.file;
    const fileId = uuidv4();

    const key = `files/${fileId}-${file.originalname}`;

    await s3.send(new PutObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
      Body: file.buffer
    }));

    await dynamoDB.send(new PutCommand({
      TableName: "Files",
      Item: {
        userId: req.user.email,
        fileName: file.originalname,
        key,
        isHidden: false,
        createdAt: new Date().toISOString()
      }
    }));

    res.json({ message: "Uploaded ✅" });

  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ error: err.message || "Upload failed" });
  }
};

// List — sirf logged in user ki files, hidden filter ke saath
exports.getFiles = async (req, res) => {
  try {
    const showHidden = req.query.showHidden;
    const data = await dynamoDB.send(new QueryCommand({
      TableName: "Files",
      KeyConditionExpression: "userId = :uid",
      ExpressionAttributeValues: { ":uid": req.user.email }
    }));
    let files;
    if (showHidden === "all") files = data.Items;
    else if (showHidden === "true") files = data.Items.filter(f => f.isHidden);
    else files = data.Items.filter(f => !f.isHidden);
    res.json(files);
  } catch (err) {
    console.error("getFiles error:", err);
    res.status(500).json({ error: err.message });
  }
};

// Toggle hidden
exports.toggleHidden = async (req, res) => {
  try {
    const { fileName, isHidden } = req.body;

    const result = await dynamoDB.send(new QueryCommand({
      TableName: "Files",
      KeyConditionExpression: "userId = :uid AND fileName = :fn",
      ExpressionAttributeValues: { ":uid": req.user.email, ":fn": fileName }
    }));

    if (!result.Items || result.Items.length === 0) {
      return res.status(404).json({ error: "File nahi mili" });
    }

    await dynamoDB.send(new PutCommand({
      TableName: "Files",
      Item: { ...result.Items[0], isHidden }
    }));

    res.json({ message: isHidden ? "File hidden ✅" : "File visible ✅" });
  } catch (err) {
    console.error("toggleHidden error:", err.message);
    res.status(500).json({ error: err.message });
  }
};

// Upload chunk
exports.uploadChunk = async (req, res) => {
  try {
    const { fileId, chunkIndex, totalChunks, fileName } = req.body;
    const file = req.file;

    const key = `chunks/${fileId}/part-${chunkIndex}`;

    await s3.send(new PutObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
      Body: file.buffer
    }));

    await dynamoDB.send(new PutCommand({
      TableName: "Chunks",
      Item: {
        fileId,
        chunkIndex: String(chunkIndex),
        s3Key: key,
        userId: req.user.email,
        totalChunks: Number(totalChunks),
        fileName
      }
    }));

    res.json({ message: "Chunk uploaded ✅" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Chunk upload failed" });
  }
};

// Finalize chunked upload — save to Files table
exports.finalizeUpload = async (req, res) => {
  try {
    const { fileId, fileName, totalChunks } = req.body;

    await dynamoDB.send(new PutCommand({
      TableName: "Files",
      Item: {
        userId: req.user.email,
        fileName,
        key: `chunks/${fileId}/part-0`,
        fileId,
        totalChunks: Number(totalChunks),
        isChunked: true,
        isHidden: false,
        createdAt: new Date().toISOString()
      }
    }));

    res.json({ message: "File finalized ✅" });

  } catch (err) {
    console.error("Finalize error:", err);
    res.status(500).json({ error: "Finalize failed" });
  }
};

// Download — ownership verify karo pehle
exports.downloadFile = async (req, res) => {
  try {
    const { key } = req.query;

    const result = await dynamoDB.send(new QueryCommand({
      TableName: "Files",
      KeyConditionExpression: "userId = :uid",
      FilterExpression: "#k = :key",
      ExpressionAttributeNames: { "#k": "key" },
      ExpressionAttributeValues: { ":uid": req.user.email, ":key": key }
    }));

    if (!result.Items || result.Items.length === 0) {
      return res.status(403).json({ error: "Access denied" });
    }

    const data = await s3.send(new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key
    }));

    data.Body.pipe(res);
  } catch (err) {
    console.error("Download error:", err);
    res.status(500).json({ error: err.message });
  }
};