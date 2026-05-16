import { Request, Response } from "express";
import { paymentService } from "../services/payment.service";
import { getErrorMessage } from "../utils/error";

export const paymentController = {
  async getPayment(req: Request<{ orderId: string }>, res: Response) {
    try {
      const userId = req.user.id;
      const { orderId } = req.params;

      const payment = await paymentService.getPayment(userId, orderId);
      return res.status(200).json({ payment });
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      if (message.includes("not found")) {
        return res.status(404).json({ error: message });
      }
      return res.status(500).json({ error: message });
    }
  },

  async mockConfirmPayment(req: Request<{ orderId: string }>, res: Response) {
    try {
      const userId = req.user.id;
      const { orderId } = req.params;

      const result = await paymentService.mockConfirmPayment(userId, orderId);
      return res.status(200).json(result);
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      if (message.includes("not found")) {
        return res.status(404).json({ error: message });
      }
      if (message.includes("already successful")) {
        return res.status(400).json({ error: message });
      }
      return res.status(500).json({ error: message });
    }
  },

  async mockFailPayment(req: Request<{ orderId: string }>, res: Response) {
    try {
      const userId = req.user.id;
      const { orderId } = req.params;

      const result = await paymentService.mockFailPayment(userId, orderId);
      return res.status(200).json(result);
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      if (message.includes("not found")) {
        return res.status(404).json({ error: message });
      }
      if (message.includes("successful")) {
        return res.status(400).json({ error: message });
      }
      return res.status(500).json({ error: message });
    }
  },
};