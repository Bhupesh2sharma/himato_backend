import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

if (!apiKey) {
  throw new Error('Missing Google Generative AI API key. Please check your .env file.');
}

export const genAI = new GoogleGenerativeAI(apiKey);
// Match frontend model name - update if model not available
export const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });

