import { Router, Request, Response } from 'express';
import { supabaseClient } from '../config/database';
import { authenticate } from '../middleware/auth';
import { createUserProfile, getUserProfile } from '../services/user.service';
import { z } from 'zod';

const router = Router();

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['traveler', 'travel_agent']),
  full_name: z.string().optional(),
  phone: z.string().optional(),
  business_name: z.string().optional(),
  business_description: z.string().optional()
});

// Signup
router.post('/signup', async (req: Request, res: Response): Promise<void> => {
  try {
    const validatedData = signupSchema.parse(req.body);

    // Create user in Supabase Auth
    // Note: If email confirmation is enabled, user must confirm email before login
    const { data: authData, error: authError } = await supabaseClient.auth.signUp({
      email: validatedData.email,
      password: validatedData.password,
      options: {
        emailRedirectTo: undefined // Can be set to your frontend URL for email confirmation
      }
    });

    if (authError || !authData.user) {
      res.status(400).json({ error: authError?.message || 'Failed to create user' });
      return;
    }

    // Create user profile
    await createUserProfile(authData.user.id, {
      role: validatedData.role,
      email: validatedData.email,
      full_name: validatedData.full_name,
      phone: validatedData.phone,
      business_name: validatedData.business_name,
      business_description: validatedData.business_description
    });

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: authData.user.id,
        email: authData.user.email
      }
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation error', details: error.errors });
      return;
    }
    res.status(500).json({ error: error.message || 'Failed to create user' });
  }
});

// Login
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

    if (error || !data.session) {
      // Provide helpful error message for email confirmation
      if (error?.message?.includes('Email not confirmed') || error?.message?.includes('not confirmed')) {
        res.status(401).json({ 
          error: 'Email not confirmed. Please check your email and click the confirmation link, or disable email confirmation in Supabase settings for development.' 
        });
        return;
      }
      res.status(401).json({ error: error?.message || 'Invalid credentials' });
      return;
    }

    // Get user profile
    const profile = await getUserProfile(data.user.id);

    res.json({
      message: 'Login successful',
      session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token
      },
      user: {
        id: data.user.id,
        email: data.user.email,
        role: profile?.role
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Login failed' });
  }
});

// Logout
router.post('/logout', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.substring(7);

    if (token) {
      await supabaseClient.auth.signOut();
    }

    res.json({ message: 'Logout successful' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Logout failed' });
  }
});

// Get current user profile
router.get('/me', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const profile = await getUserProfile(req.user!.id);

    if (!profile) {
      res.status(404).json({ error: 'User profile not found' });
      return;
    }

    res.json(profile);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to get user profile' });
  }
});

export default router;

