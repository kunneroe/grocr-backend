import { Request, Response } from "express";
import { addressService } from "../services/address.service";
import { AddressLabel } from "../generated/prisma/client";
import { getErrorMessage } from "../utils/error";


// ✅ helper to check Prisma not found error
const isPrismaNotFound = (error: unknown): boolean => {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: string }).code === "P2025"
  );
};

export const addressController = {
  async getUserAddresses(req: Request, res: Response) {
    try {
      const userId = req.user.id;
      const addresses = await addressService.getUserAddresses(userId);
      return res.status(200).json({ addresses });
    } catch (error: unknown) {
      return res.status(500).json({ error: getErrorMessage(error) });
    }
  },

  async createAddress(req: Request, res: Response) {
    try {
      const userId = req.user.id;
      const {
        label,
        labelOther,
        recipientName,
        recipientPhone,
        line1,
        line2,
        city,
        state,
        country,
        postalCode,
        latitude,
        longitude,
        isDefault,
      } = req.body;

      if (!label || !line1 || !city || !state) {
        return res.status(400).json({ error: "Missing required fields: label, line1, city, state" });
      }

      if (!Object.values(AddressLabel).includes(label)) {
        return res.status(400).json({ error: "Invalid address label" });
      }

      const address = await addressService.createAddress(userId, {
        label,
        labelOther,
        recipientName,
        recipientPhone,
        line1,
        line2,
        city,
        state,
        country,
        postalCode,
        latitude,
        longitude,
        isDefault,
      });

      return res.status(201).json({ address });
    } catch (error: unknown) {
      return res.status(500).json({ error: getErrorMessage(error) });
    }
  },

  async updateAddress(req: Request, res: Response) {
    try {
      const userId = req.user.id;
      const addressId = req.user.addressId;

      const {
        label,
        labelOther,
        recipientName,
        recipientPhone,
        line1,
        line2,
        city,
        state,
        country,
        postalCode,
        latitude,
        longitude,
        isDefault,
      } = req.body;

      if (label && !Object.values(AddressLabel).includes(label)) {
        return res.status(400).json({ error: "Invalid address label" });
      }

      const address = await addressService.updateAddress(userId, addressId, {
        label,
        labelOther,
        recipientName,
        recipientPhone,
        line1,
        line2,
        city,
        state,
        country,
        postalCode,
        latitude,
        longitude,
        isDefault,
      });

      return res.status(200).json({ address });
    } catch (error: unknown) {
      if (isPrismaNotFound(error)) {
        return res.status(404).json({ error: "Address not found or does not belong to user" });
      }
      return res.status(500).json({ error: getErrorMessage(error) });
    }
  },

  async deleteAddress(req: Request, res: Response) {
    try {
      const userId = req.user.id;
      const addressId = req.user.addressId;
      await addressService.deleteAddress(userId, addressId);
      return res.status(200).json({ message: "Address deleted successfully" });
    } catch (error: unknown) {
      if (isPrismaNotFound(error)) {
        return res.status(404).json({ error: "Address not found" });
      }
      return res.status(500).json({ error: getErrorMessage(error) });
    }
  },

  async setDefaultAddress(req: Request, res: Response) {
    try {
      const userId = req.user.id;
      const addressId = req.user.addressId;
      const address = await addressService.setDefaultAddress(userId, addressId);
      return res.status(200).json({ address });
    } catch (error: unknown) {
      if (isPrismaNotFound(error)) {
        return res.status(404).json({ error: "Address not found or does not belong to user" });
      }
      return res.status(500).json({ error: getErrorMessage(error) });
    }
  },
};