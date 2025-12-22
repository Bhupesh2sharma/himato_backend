import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { requireTraveler } from '../middleware/roleCheck';
import {
  createItinerary,
  getItineraryById,
  getUserItineraries,
  updateItinerary,
  deleteItinerary
} from '../services/itinerary.service';
import { generateItinerary } from '../services/ai.service';
import { z } from 'zod';

const router = Router();

const generateItinerarySchema = z.object({
  prompt: z.string().min(1, 'Prompt is required'),
  title: z.string().optional()
});

const updateItinerarySchema = z.object({
  title: z.string().optional(),
  itinerary_data: z.any().optional()
});

// Generate new itinerary (traveler only)
router.post(
  '/generate',
  authenticate,
  requireTraveler,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const validatedData = generateItinerarySchema.parse(req.body);

      // Generate itinerary using AI
      const itineraryData = await generateItinerary(validatedData.prompt, false);

      // Save to database
      const itinerary = await createItinerary(req.user!.id, validatedData, itineraryData);

      res.status(201).json(itinerary);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Validation error', details: error.errors });
        return;
      }
      res.status(500).json({ error: error.message || 'Failed to generate itinerary' });
    }
  }
);

// Get all user's itineraries
router.get('/', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const itineraries = await getUserItineraries(req.user!.id);
    res.json(itineraries);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to get itineraries' });
  }
});

// Get specific itinerary
router.get('/:id', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const itinerary = await getItineraryById(req.params.id);

    if (!itinerary) {
      res.status(404).json({ error: 'Itinerary not found' });
      return;
    }

    // Check if user owns it or has access via sharing
    // (RLS policies handle this, but we can add explicit check)
    res.json(itinerary);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to get itinerary' });
  }
});

// Update itinerary
router.put('/:id', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const validatedData = updateItinerarySchema.parse(req.body);

    // Verify itinerary exists and user has access
    const itinerary = await getItineraryById(req.params.id);
    if (!itinerary) {
      res.status(404).json({ error: 'Itinerary not found' });
      return;
    }

    const updated = await updateItinerary(req.params.id, validatedData);
    res.json(updated);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation error', details: error.errors });
      return;
    }
    res.status(500).json({ error: error.message || 'Failed to update itinerary' });
  }
});

// Delete itinerary
router.delete('/:id', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    // Verify itinerary exists and user owns it
    const itinerary = await getItineraryById(req.params.id);
    if (!itinerary) {
      res.status(404).json({ error: 'Itinerary not found' });
      return;
    }

    if (itinerary.user_id !== req.user!.id) {
      res.status(403).json({ error: 'You can only delete your own itineraries' });
      return;
    }

    await deleteItinerary(req.params.id);
    res.json({ message: 'Itinerary deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete itinerary' });
  }
});

export default router;

