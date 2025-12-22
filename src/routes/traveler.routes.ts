import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { requireTraveler } from '../middleware/roleCheck';
import {
  getSharedItinerariesForTraveler,
  acceptSharedItinerary,
  updateSharedItinerary
} from '../services/sharing.service';
import { z } from 'zod';

const router = Router();

const modifyItinerarySchema = z.object({
  itinerary_data: z.any()
});

// Get itineraries shared with traveler
router.get(
  '/shared',
  authenticate,
  requireTraveler,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const shared = await getSharedItinerariesForTraveler(req.user!.id);
      res.json(shared);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to get shared itineraries' });
    }
  }
);

// Accept shared itinerary
router.post(
  '/shared/:id/accept',
  authenticate,
  requireTraveler,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const shared = await acceptSharedItinerary(req.params.id, req.user!.id);
      res.json(shared);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to accept shared itinerary' });
    }
  }
);

// Modify shared itinerary
router.put(
  '/shared/:id/modify',
  authenticate,
  requireTraveler,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const validatedData = modifyItinerarySchema.parse(req.body);

      await updateSharedItinerary(
        req.params.id,
        req.user!.id,
        { itinerary_data: validatedData.itinerary_data }
      );

      res.json({ message: 'Itinerary updated successfully' });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: 'Validation error', details: error.errors });
        return;
      }
      res.status(500).json({ error: error.message || 'Failed to modify shared itinerary' });
    }
  }
);

export default router;

