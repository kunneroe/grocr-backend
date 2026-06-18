import { prisma } from "../prisma/client";

export class AddressService {
  async getUserAddresses(userId: string) {
    return prisma.address.findMany({
      where: { userId },
      orderBy: [
        { isDefault: "desc" },
        { createdAt: "desc" },
      ],
    });
  }

  async createAddress(userId: string, data: any) {
    const isDefault = data.isDefault === true;

    if (isDefault) {
      return prisma.$transaction(async (tx) => {
        await tx.address.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false },
        });
        return tx.address.create({
          data: { ...data, userId, isDefault: true },
        });
      });
    }

    return prisma.address.create({
      data: { ...data, userId, isDefault: false },
    });
  }

  async updateAddress(userId: string, addressId: string, data: any) {
    const isDefault = data.isDefault === true;

    if (isDefault) {
      return prisma.$transaction(async (tx) => {
        // Verify ownership — throws P2025 if not found/not owned
        await tx.address.findFirstOrThrow({ where: { id: addressId, userId } });
        await tx.address.updateMany({
          where: { userId, isDefault: true, id: { not: addressId } },
          data: { isDefault: false },
        });
        return tx.address.update({
          where: { id: addressId },
          data,
        });
      });
    }

    // Verify ownership then update
    return prisma.$transaction(async (tx) => {
      await tx.address.findFirstOrThrow({ where: { id: addressId, userId } });
      return tx.address.update({ where: { id: addressId }, data });
    });
  }

  async deleteAddress(userId: string, addressId: string) {
    return prisma.$transaction(async (tx) => {
      await tx.address.findFirstOrThrow({ where: { id: addressId, userId } });
      return tx.address.delete({ where: { id: addressId } });
    });
  }

  async setDefaultAddress(userId: string, addressId: string) {
    return prisma.$transaction(async (tx) => {
      // Verify ownership — throws P2025 if not found/not owned
      await tx.address.findFirstOrThrow({ where: { id: addressId, userId } });
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
      return tx.address.update({
        where: { id: addressId },
        data: { isDefault: true },
      });
    });
  }
}

export const addressService = new AddressService();

