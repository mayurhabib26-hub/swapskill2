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

async function clearDatabase() {
  console.log('--- Connecting to MongoDB to clear all data ---');
  await connectDB();

  const [
    usersRes,
    sessionsRes,
    transactionsRes,
    reviewsRes,
    conversationsRes,
    messagesRes,
    disputesRes,
    categoriesRes,
  ] = await Promise.all([
    UserModel.deleteMany({}),
    SessionModel.deleteMany({}),
    TransactionModel.deleteMany({}),
    ReviewModel.deleteMany({}),
    ConversationModel.deleteMany({}),
    MessageModel.deleteMany({}),
    DisputeModel.deleteMany({}),
    SkillCategoryModel.deleteMany({}),
  ]);

  console.log('Deleted documents summary:');
  console.log(`- users: ${usersRes.deletedCount}`);
  console.log(`- sessions: ${sessionsRes.deletedCount}`);
  console.log(`- transactions: ${transactionsRes.deletedCount}`);
  console.log(`- reviews: ${reviewsRes.deletedCount}`);
  console.log(`- conversations: ${conversationsRes.deletedCount}`);
  console.log(`- messages: ${messagesRes.deletedCount}`);
  console.log(`- disputes: ${disputesRes.deletedCount}`);
  console.log(`- skillcategories: ${categoriesRes.deletedCount}`);

  console.log('--- All MongoDB collections cleared successfully! ---');
  await mongoose.connection.close();
  process.exit(0);
}

clearDatabase().catch((err) => {
  console.error('Failed to clear database:', err);
  process.exit(1);
});
