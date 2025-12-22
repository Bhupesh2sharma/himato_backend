import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { requireAgent } from '../middleware/roleCheck';
import {
  updateBusinessInfo,
  getItineraryById
} from '../services/itinerary.service';
import {
  shareItinerary,
  getSharedItinerariesForAgent
} from '../services/sharing.service';
import { z } from 'zod';

const router = Router();

const shareItinerarySchema = z.object({
  itinerary_id: z.string().uuid(),
  traveler_id: z.string().uuid()
});

const businessInfoSchema = z.object({
  business_name: z.string().min(1, 'Business name is required'),
  price: z.number().positive('Price must be positive'),
  business_notes: z.string().optional()
});

// Share itinerary with traveler
router.post(
  '/itineraries/:id/share',
  authenticate,
  requireAgent,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const validatedData = shareItinerarySchema.parse({
        itinerary_id: req.params.id,
        traveler_id: req.body.traveler_id
      });

      const shared = await shareItinerary(req.user!.id, validatedData);
      res.status(201).json(shared);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Validation error', details: error.errors });
        return;
      }
      res.status(500).json({ error: error.message || 'Failed to share itinerary' });
    }
  }
);

// Add/update business info for itinerary
router.put(
  '/itineraries/:id/business',
  authenticate,
  requireAgent,
  async (req: Request, res: Response): Promise<void> => {
    try {
      // Verify itinerary exists and belongs to agent
      const itinerary = await getItineraryById(req.params.id);
      if (!itinerary) {
        res.status(404).json({ error: 'Itinerary not found' });
        return;
      }

      if (itinerary.user_id !== req.user!.id) {
        res.status(403).json({ error: 'You can only update your own itineraries' });
        return;
      }

      const validatedData = businessInfoSchema.parse(req.body);
      const updated = await updateBusinessInfo(req.params.id, validatedData);
      res.json(updated);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Validation error', details: error.errors });
        return;
      }
      res.status(500).json({ error: error.message || 'Failed to update business info' });
    }
  }
);

// Get all shared itineraries for agent
router.get(
  '/shared',
  authenticate,
  requireAgent,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const shared = await getSharedItinerariesForAgent(req.user!.id);
      res.json(shared);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to get shared itineraries' });
    }
  }
);

export default router;

