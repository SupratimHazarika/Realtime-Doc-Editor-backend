const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  docId: { type: String, required: true, unique: true },
  content: String,
}, { timestamps: true });

module.exports = mongoose.model('Document', documentSchema);
