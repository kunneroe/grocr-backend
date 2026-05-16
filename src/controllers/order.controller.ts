import { Request, Response } from "express";
import { orderService } from "../services/order.service";
import { OrderStatus } from "../generated/prisma/client";
import { getErrorMessage } from "../utils/error";

export const orderController = {
  async getOrders(req: Request, res: Response) {
    try {
      const userId = req.user.id;
      const status = req.query.status as OrderStatus;
      const activeOnly = req.query.activeOnly === "true";
      const pastOnly = req.query.pastOnly === "true";

      const orders = await orderService.getOrders(userId, { status, activeOnly, pastOnly });
      return res.status(200).json({ orders });
    } catch (error: unknown) {
      return res.status(500).json({ error: getErrorMessage(error) });
    }
  },

  async getOrderById(req: Request<{ id: string }>, res: Response) {
    try {
      const userId = req.user.id;
      const { id: orderId } = req.params;

      const order = await orderService.getOrderById(userId, orderId);
      return res.status(200).json({ order });
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      if (message.includes("not found")) {
        return res.status(404).json({ error: message });
      }
      return res.status(500).json({ error: message });
    }
  },

  async getStatusHistory(req: Request<{ id: string }>, res: Response) {
    try {
      const userId = req.user.id;
      const { id: orderId } = req.params;

      const history = await orderService.getStatusHistory(userId, orderId);
      return res.status(200).json({ history });
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      if (message.includes("not found")) {
        return res.status(404).json({ error: message });
      }
      return res.status(500).json({ error: message });
    }
  },

  async updateOrderStatus(req: Request<{ id: string }>, res: Response) {
    try {
      const userId = req.user.id;
      const { id: orderId } = req.params;
      const { status, note } = req.body;

      if (!status || !Object.values(OrderStatus).includes(status)) {
        return res.status(400).json({ error: "Valid status is required" });
      }

      const order = await orderService.updateOrderStatus(userId, orderId, status, note);
      return res.status(200).json({ order });
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      if (message.includes("not found")) {
        return res.status(404).json({ error: message });
      }
      return res.status(500).json({ error: message });
    }
  },
};