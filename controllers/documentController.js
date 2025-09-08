const Document = require("../models/Document");

const getAllDocuments = async (req, res) => {
  try {
    const docs = await Document.find({}, 'docId updatedAt').sort({ updatedAt: -1 });
    res.json(docs);
  } catch (err) {
    console.error("Failed to fetch documents:", err);
    res.status(500).json({ error: "Failed to fetch documents" });
  }
};

module.exports = {
  getAllDocuments,
};
