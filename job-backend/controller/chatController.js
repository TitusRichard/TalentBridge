const Conversation = require('../model/conversationModel');
const Message      = require('../model/messageModel');
const User         = require('../model/userModel');

// ── helper: determine whether the caller is the recruiter or user side ──
const sideOf = (conv, callerId) => {
    if (conv.recruiter._id
        ? conv.recruiter._id.toString() === callerId
        : conv.recruiter.toString() === callerId) return 'recruiter';
    return 'user';
};

// ── GET /api/chat/conversations ─────────────────────────────────────
// Returns all conversations that involve the current user (any role)
exports.getConversations = async (req, res) => {
    try {
        const me = req.user.userId;

        const conversations = await Conversation.find({
            $or: [{ recruiter: me }, { user: me }],
        })
            .populate('recruiter', 'name email profileImage role')
            .populate('user',      'name email profileImage role')
            .sort({ lastMessageAt: -1 });

        // Attach the correct unread count for the caller
        const result = conversations.map((c) => {
            const side   = sideOf(c, me);
            const other  = side === 'recruiter' ? c.user : c.recruiter;
            return {
                _id:           c._id,
                other,
                lastMessage:   c.lastMessage,
                lastMessageAt: c.lastMessageAt,
                unread:        side === 'recruiter' ? c.unreadRecruiter : c.unreadUser,
            };
        });

        res.status(200).json({ conversations: result });
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

// ── POST /api/chat/conversations ────────────────────────────────────
// Idempotent: creates a conversation if it doesn't exist yet.
// Body: { withUserId }  (the OTHER participant's mongo id)
// The caller must be a recruiter (they initiate) OR user
exports.getOrCreateConversation = async (req, res) => {
    try {
        const me      = req.user.userId;
        const meRole  = req.user.role;
        const { withUserId } = req.body;

        if (!withUserId) return res.status(400).json({ message: 'withUserId is required' });

        let recruiterID, userID;

        if (meRole === 'recruiter') {
            recruiterID = me;
            userID      = withUserId;
        } else {
            recruiterID = withUserId;
            userID      = me;
        }

        // findOneAndUpdate with upsert guarantees atomic creation
        let conv = await Conversation.findOneAndUpdate(
            { recruiter: recruiterID, user: userID },
            { $setOnInsert: { recruiter: recruiterID, user: userID } },
            { upsert: true, new: true }
        )
            .populate('recruiter', 'name email profileImage role')
            .populate('user',      'name email profileImage role');

        const side  = sideOf(conv, me);
        const other = side === 'recruiter' ? conv.user : conv.recruiter;

        res.status(200).json({
            conversation: {
                _id:           conv._id,
                other,
                lastMessage:   conv.lastMessage,
                lastMessageAt: conv.lastMessageAt,
                unread:        side === 'recruiter' ? conv.unreadRecruiter : conv.unreadUser,
            },
        });
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

// ── GET /api/chat/conversations/:id/messages ────────────────────────
exports.getMessages = async (req, res) => {
    try {
        const me    = req.user.userId;
        const { id } = req.params;
        const limit  = parseInt(req.query.limit)  || 50;
        const before = req.query.before; // ISO timestamp for pagination

        const conv = await Conversation.findById(id);
        if (!conv) return res.status(404).json({ message: 'Conversation not found' });

        // Verify caller is a participant
        if (conv.recruiter.toString() !== me && conv.user.toString() !== me) {
            return res.status(403).json({ message: 'Access denied' });
        }

        const filter = { conversation: id };
        if (before) filter.createdAt = { $lt: new Date(before) };

        const messages = await Message.find(filter)
            .sort({ createdAt: -1 })
            .limit(limit)
            .populate('sender', 'name profileImage role');

        // Return in chronological order
        res.status(200).json({ messages: messages.reverse() });
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

// ── PATCH /api/chat/conversations/:id/read ──────────────────────────
// Marks all messages in this conversation as read for the caller
exports.markRead = async (req, res) => {
    try {
        const me = req.user.userId;
        const { id } = req.params;

        const conv = await Conversation.findById(id);
        if (!conv) return res.status(404).json({ message: 'Conversation not found' });

        const side = sideOf(conv, me);
        if (side === 'neither') return res.status(403).json({ message: 'Access denied' });

        // Mark all messages NOT from me as read
        await Message.updateMany(
            { conversation: id, sender: { $ne: me }, read: false },
            { $set: { read: true } }
        );

        // Reset the caller's unread counter
        const update = side === 'recruiter' ? { unreadRecruiter: 0 } : { unreadUser: 0 };
        await Conversation.findByIdAndUpdate(id, update);

        res.status(200).json({ message: 'Marked as read' });
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

// ── GET /api/chat/users/search?q=… ─────────────────────────────────
// Recruiter side: search users/candidates to start a new chat
exports.searchUsers = async (req, res) => {
    try {
        const q = req.query.q || '';
        const me = req.user.userId;

        const regex = new RegExp(q, 'i');
        const users = await User.find({
            _id:  { $ne: me },
            role: 'jobseeker',
            $or:  [{ name: regex }, { email: regex }],
        })
            .select('name email profileImage role')
            .limit(10);

        res.status(200).json({ users });
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

// ── GET /api/chat/recruiters ────────────────────────────────────────
// User side: list all recruiters (so user can start a chat)
exports.listRecruiters = async (req, res) => {
    try {
        const recruiters = await User.find({ role: 'recruiter' })
            .select('name email profileImage role')
            .limit(20);
        res.status(200).json({ recruiters });
    } catch (err) {
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};
