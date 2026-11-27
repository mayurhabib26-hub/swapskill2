import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { connectDB } from '../server/db';
import {
  UserModel,
  SessionModel,
  TransactionModel,
  ReviewModel,
  ConversationModel,
  MessageModel,
  DisputeModel,
  SkillCategoryModel,
} from '../server/models';
import {
  MOCK_USERS,
  INITIAL_SESSIONS,
  INITIAL_TRANSACTIONS,
  INITIAL_REVIEWS,
  INITIAL_CONVERSATIONS,
  INITIAL_MESSAGES,
  INITIAL_DISPUTES,
  SKILL_CATEGORIES,
} from '../src/data/mockData';

async function seed() {
  console.log('--- Starting MongoDB Database Clean & Seed ---');
  await connectDB();

  // 1. Delete all existing collections / demo data
  console.log('Deleting all existing demo data from collections...');
  await Promise.all([
    UserModel.deleteMany({}),
    SessionModel.deleteMany({}),
    TransactionModel.deleteMany({}),
    ReviewModel.deleteMany({}),
    ConversationModel.deleteMany({}),
    MessageModel.deleteMany({}),
    DisputeModel.deleteMany({}),
    SkillCategoryModel.deleteMany({}),
  ]);
  console.log('Old demo data deleted successfully.');

  // 2. Insert fresh mock data into MongoDB
  console.log('Pushing fresh mock data to MongoDB...');

  const insertedUsers = await UserModel.insertMany(MOCK_USERS);
  console.log(`Inserted ${insertedUsers.length} users into 'users' collection.`);

  const insertedCategories = await SkillCategoryModel.insertMany(SKILL_CATEGORIES);
  console.log(`Inserted ${insertedCategories.length} categories into 'skillcategories' collection.`);

  const insertedSessions = await SessionModel.insertMany(INITIAL_SESSIONS);
  console.log(`Inserted ${insertedSessions.length} sessions into 'sessions' collection.`);

  const insertedTransactions = await TransactionModel.insertMany(INITIAL_TRANSACTIONS);
  console.log(`Inserted ${insertedTransactions.length} transactions into 'transactions' collection.`);

  const insertedReviews = await ReviewModel.insertMany(INITIAL_REVIEWS);
  console.log(`Inserted ${insertedReviews.length} reviews into 'reviews' collection.`);

  const insertedConversations = await ConversationModel.insertMany(INITIAL_CONVERSATIONS);
  console.log(`Inserted ${insertedConversations.length} conversations into 'conversations' collection.`);

  // Flatten INITIAL_MESSAGES object: Record<string, Message[]>
  const allMessages = Object.values(INITIAL_MESSAGES).flat();
  const insertedMessages = await MessageModel.insertMany(allMessages);
  console.log(`Inserted ${insertedMessages.length} messages into 'messages' collection.`);

  const insertedDisputes = await DisputeModel.insertMany(INITIAL_DISPUTES);
  console.log(`Inserted ${insertedDisputes.length} disputes into 'disputes' collection.`);

  console.log('--- MongoDB Seeding Completed Successfully! ---');
  await mongoose.connection.close();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seeding failed with error:', err);
  process.exit(1);
});

