import { Request, Response } from "express";
import { trackingService } from "../services/tracking.service";
import { getErrorMessage } from "../utils/error";

export const trackingController = {
  async getTracking(req: Request<{ orderId: string }>, res: Response) {
    try {
      const userId = req.user.id;
      const { orderId } = req.params;

      const tracking = await trackingService.getTracking(userId, orderId);
      return res.status(200).json({ tracking });
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      if (message.includes("not found")) {
        return res.status(404).json({ error: message });
      }
      return res.status(500).json({ error: message });
    }
  },

  async assignRider(req: Request<{ orderId: string }>, res: Response) {
    try {
      const userId = req.user.id;
      const { orderId } = req.params;
      const payload = req.body;

      if (!payload.fullName || !payload.phone) {
        return res.status(400).json({ error: "fullName and phone are required" });
      }

      const order = await trackingService.assignRider(userId, orderId, payload);
      return res.status(200).json({ order });
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      if (message.includes("not found")) {
        return res.status(404).json({ error: message });
      }
      return res.status(500).json({ error: message });
    }
  },

  async updateTrackingStatus(req: Request<{ orderId: string }>, res: Response) {
    try {
      const userId = req.user.id;
      const { orderId } = req.params;
      const payload = req.body;

      if (!payload.status) {
        return res.status(400).json({ error: "status is required" });
      }

      const tracking = await trackingService.updateTrackingStatus(userId, orderId, payload);
      return res.status(200).json({ tracking });
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      if (message.includes("not found")) {
        return res.status(404).json({ error: message });
      }
      if (message.includes("Invalid")) {
        return res.status(400).json({ error: message });
      }
      return res.status(500).json({ error: message });
    }
  },
};