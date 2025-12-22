import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { chatWithSherpa } from '../services/ai.service';
import { supabase } from '../config/database';
import { z } from 'zod';

const router = Router();

const chatSchema = z.object({
  message: z.string().min(1, 'Message is required'),
  history: z.array(z.object({
    role: z.enum(['user', 'model']),
    parts: z.string()
  })).optional()
});

// Chat with Himato chatbot
router.post(
  '/sherpa/chat',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const validatedData = chatSchema.parse(req.body);

      // Get chat response from AI
      const response = await chatWithSherpa(
        validatedData.message,
        validatedData.history || []
      );

      // Save chat history (store as a conversation pair)
      await supabase
        .from('sherpa_chat_history')
        .insert({
          user_id: req.user!.id,
          message: validatedData.message,
          response: response,
          role: 'user' // Indicates user initiated this conversation turn
        });

      res.json({
        message: validatedData.message,
        response: response
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Validation error', details: error.errors });
        return;
      }
      res.status(500).json({ error: error.message || 'Failed to get chat response' });
    }
  }
);

// Get chat history
router.get(
  '/sherpa/history',
  authenticate,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { data, error } = await supabase
        .from('sherpa_chat_history')
        .select('*')
        .eq('user_id', req.user!.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        throw new Error(`Failed to get chat history: ${error.message}`);
      }

      res.json(data || []);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to get chat history' });
    }
  }
);

export default router;

