import { Request, Response } from "express";
import { checkoutService } from "../services/checkout.service";
import { PaymentMethod } from "../generated/prisma/client";
import { getErrorMessage } from "../utils/error";

export const checkoutController = {
  async checkout(req: Request, res: Response) {
    try {
      const userId = req.user.id;
      const { addressId, paymentMethod, deliveryNote } = req.body;

      if (!addressId || !paymentMethod) {
        return res.status(400).json({ error: "addressId and paymentMethod are required" });
      }

      if (!Object.values(PaymentMethod).includes(paymentMethod)) {
        return res.status(400).json({ error: "Invalid payment method" });
      }

      const order = await checkoutService.processCheckout(
        userId,
        addressId,
        paymentMethod,
        deliveryNote
      );

      return res.status(201).json({ order });
    } catch (error: unknown) {
      const message = getErrorMessage(error);

      if (
        message.includes("Cart is empty") ||
        message.includes("Cart is not bound") ||
        message.includes("Invalid address")
      ) {
        return res.status(400).json({ error: message });
      }

      return res.status(500).json({ error: message });
    }
  },
};