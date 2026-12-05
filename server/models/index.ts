import mongoose, { Schema } from 'mongoose';

// ── User Schema ──
const SkillOfferingSchema = new Schema({
  id: { type: String, required: true },
  skillName: { type: String, required: true },
  category: { type: String, required: true },
  proficiency: { type: String, required: true },
  description: { type: String, default: '' },
  sessionCount: { type: Number, default: 0 },
}, { _id: false });

const SkillDemandSchema = new Schema({
  id: { type: String, required: true },
  skillName: { type: String, required: true },
  category: { type: String, required: true },
  targetLevel: { type: String, default: '' },
  goalDescription: { type: String, default: '' },
}, { _id: false });

const AvailabilitySlotSchema = new Schema({
  day: { type: String, required: true },
  timeSlots: [{ type: String }],
  mode: { type: String, default: 'Both' },
}, { _id: false });

const PortfolioLinkSchema = new Schema({
  title: { type: String, required: true },
  url: { type: String, required: true },
}, { _id: false });

const UserSchema = new Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, default: '', select: false },
  avatar: { type: String, default: '' },
  role: { type: String, enum: ['student', 'admin'], default: 'student' },
  university: { type: String, default: '' },
  major: { type: String, default: '' },
  year: { type: String, default: '' },
  bio: { type: String, default: '' },
  rating: { type: Number, default: 5.0 },
  reviewCount: { type: Number, default: 0 },
  creditsAvailable: { type: Number, default: 2 },
  creditsHeld: { type: Number, default: 0 },
  skillsTeaching: [SkillOfferingSchema],
  skillsLearning: [SkillDemandSchema],
  languages: [{ type: String }],
  availability: [AvailabilitySlotSchema],
  portfolioLinks: [PortfolioLinkSchema],
  joinedDate: { type: String, default: () => new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) },
  verifiedStudent: { type: Boolean, default: true },
}, { timestamps: true });

// ── Session Schema ──
const SessionSchema = new Schema({
  id: { type: String, required: true, unique: true },
  hostedSeriesId: String,
  teachingSkillId: String,
  hostedSlotId: String,
  slotReserved: Boolean,
  title: String,
  description: String,
  topics: { type: [String], default: undefined },
  skillLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'] },
  teacherId: { type: String, required: true },
  teacherName: { type: String, required: true },
  teacherAvatar: { type: String, default: '' },
  learnerId: { type: String, default: '' },
  learnerName: { type: String, default: 'Open for Students' },
  learnerAvatar: { type: String, default: '' },
  skillName: { type: String, required: true },
  skillCategory: { type: String, required: true },
  scheduledDate: { type: String, required: true },
  scheduledTime: { type: String, required: true },
  startsAt: String,
  durationMinutes: { type: Number, default: 30 },
  meetingMode: { type: String, enum: ['Online', 'On-Campus', 'Both'], default: 'Online' },
  meetingLocationOrLink: { type: String, default: '' },
  status: {
    type: String,
    enum: ['open', 'requested', 'accepted', 'completed', 'awaiting_confirmation', 'settled', 'declined', 'cancelled'],
    default: 'requested'
  },
  creditCost: { type: Number, default: 2 },
  creditHeld: { type: Boolean, default: false },
  teacherConfirmed: { type: Boolean, default: false },
  learnerConfirmed: { type: Boolean, default: false },
  noShowReported: { type: Boolean, default: false },
  createdAt: { type: String, default: () => new Date().toISOString() },
  notes: { type: String, default: '' },
  learningGoal: { type: String, default: '' },
}, { timestamps: true });

// ── Credit Transaction Schema ──
SessionSchema.index({ learnerId: 1 });
SessionSchema.index({ teacherId: 1 });

const TransactionSchema = new Schema({
  id: { type: String, required: true, unique: true },
  userId: { type: String, index: true },
  date: { type: String, required: true },
  type: { type: String, enum: ['starter', 'held', 'released', 'refunded', 'earned'], required: true },
  sessionId: { type: String },
  sessionTitle: { type: String },
  amount: { type: Number, required: true },
  status: { type: String, enum: ['completed', 'pending', 'escrow'], default: 'completed' },
  description: { type: String, required: true },
}, { timestamps: true });

TransactionSchema.index({ sessionId: 1 });

// ── Review Schema ──
const ReviewSchema = new Schema({
  id: { type: String, required: true, unique: true },
  sessionId: { type: String, required: true },
  authorId: { type: String, required: true },
  authorName: { type: String, required: true },
  authorAvatar: { type: String, default: '' },
  recipientId: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
  date: { type: String, default: () => new Date().toISOString().split('T')[0] },
  skillName: { type: String, required: true },
}, { timestamps: true });

// ── Conversation Schema ──
const ConversationSchema = new Schema({
  id: { type: String, required: true, unique: true },
  memberIds: { type: [String], default: undefined },
  participantId: { type: String, required: true },
  participantName: { type: String, required: true },
  participantAvatar: { type: String, default: '' },
  participantMajor: { type: String, default: '' },
  participantSkill: { type: String, default: '' },
  lastMessage: { type: String, default: '' },
  lastMessageTimestamp: { type: String, default: () => new Date().toISOString() },
  unreadCount: { type: Number, default: 0 },
}, { timestamps: true });

// ── Message Schema ──
const MessageSchema = new Schema({
  id: { type: String, required: true, unique: true },
  conversationId: { type: String, required: true },
  senderId: { type: String, required: true },
  receiverId: { type: String, required: true },
  text: { type: String, required: true },
  timestamp: { type: String, default: () => new Date().toISOString() },
  read: { type: Boolean, default: false },
}, { timestamps: true });

MessageSchema.index({ senderId: 1, receiverId: 1, createdAt: 1 });
MessageSchema.index({ receiverId: 1, createdAt: 1 });

// ── Dispute Report Schema ──
const DisputeSchema = new Schema({
  id: { type: String, required: true, unique: true },
  reporterId: { type: String, required: true },
  reporterName: { type: String, required: true },
  reportedUserId: { type: String, required: true },
  reportedUserName: { type: String, required: true },
  sessionId: { type: String },
  sessionTitle: { type: String },
  reason: { type: String, required: true },
  details: { type: String, required: true },
  status: { type: String, enum: ['open', 'investigating', 'resolved', 'dismissed'], default: 'open' },
  date: { type: String, default: () => new Date().toISOString().split('T')[0] },
}, { timestamps: true });

// ── Skill Category Schema ──
const SkillCategorySchema = new Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  icon: { type: String, required: true },
  description: { type: String, required: true },
  count: { type: Number, default: 0 },
  color: { type: String, default: '#063F83' },
}, { timestamps: true });

export const UserModel = mongoose.model('User', UserSchema);
export const SessionModel = mongoose.model('Session', SessionSchema);
export const TransactionModel = mongoose.model('Transaction', TransactionSchema);
export const ReviewModel = mongoose.model('Review', ReviewSchema);
export const ConversationModel = mongoose.model('Conversation', ConversationSchema);
export const MessageModel = mongoose.model('Message', MessageSchema);
export const DisputeModel = mongoose.model('Dispute', DisputeSchema);
export const SkillCategoryModel = mongoose.model('SkillCategory', SkillCategorySchema);

