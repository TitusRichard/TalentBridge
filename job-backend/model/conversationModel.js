const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
    // exactly two participants — always [recruiterId, userId]
    recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // Quick-access last message preview
    lastMessage:     { type: String, default: '' },
    lastMessageAt:   { type: Date,   default: Date.now },
    lastMessageBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // Per-side unread counters
    unreadRecruiter: { type: Number, default: 0 },
    unreadUser:      { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Ensure only one conversation per recruiter–user pair
conversationSchema.index({ recruiter: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('conversation', conversationSchema);
