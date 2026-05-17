/**
 * @file category.service.test.ts
 * @description Production-grade unit tests for CategoryService
 * Covers: getAll, getById, getBySlug, create, update, delete
 */

import { categoryService } from "../services/category.service";
import { prisma } from "../prisma/client";

// ── Mocks ────────────────────────────────────────────────────────────────────

jest.mock("../prisma/client", () => ({
  prisma: {
    category: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

// ── Typed helpers ─────────────────────────────────────────────────────────────

const mockFindMany = prisma.category.findMany as jest.Mock;
const mockFindUnique = prisma.category.findUnique as jest.Mock;
const mockFindFirst = prisma.category.findFirst as jest.Mock;
const mockCount = prisma.category.count as jest.Mock;
const mockCreate = prisma.category.create as jest.Mock;
const mockUpdate = prisma.category.update as jest.Mock;
const mockDelete = prisma.category.delete as jest.Mock;

// ── Fixtures ──────────────────────────────────────────────────────────────────

const baseCategory = {
  id: "cat_001",
  name: "Beverages",
  slug: "beverages",
  description: "Drinks and beverages",
  _count: { products: 5 },
};

const baseCategoryResponse = {
  id: "cat_001",
  name: "Beverages",
  slug: "beverages",
  description: "Drinks and beverages",
  productCount: 5,
};

const mockCategories = [
  { id: "cat_001", name: "Beverages", slug: "beverages", description: "Drinks", _count: { products: 5 } },
  { id: "cat_002", name: "Dairy", slug: "dairy", description: "Dairy products", _count: { products: 3 } },
  { id: "cat_003", name: "Snacks", slug: "snacks", description: null, _count: { products: 0 } },
];

// ══════════════════════════════════════════════════════════════════════════════
// GET ALL
// ══════════════════════════════════════════════════════════════════════════════

describe("CategoryService.getAll", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFindMany.mockResolvedValue(mockCategories);
    mockCount.mockResolvedValue(3);
  });

  // ── Query Structure ─────────────────────────────────────────────────────────

  describe("query structure", () => {
    it("calls findMany and count in parallel", async () => {
      await categoryService.getAll();
      expect(mockFindMany).toHaveBeenCalledTimes(1);
      expect(mockCount).toHaveBeenCalledTimes(1);
    });

    it("selects correct fields including product count", async () => {
      await categoryService.getAll();
      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            _count: { select: { products: true } },
          },
        })
      );
    });

    it("orders by name ascending", async () => {
      await categoryService.getAll();
      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { name: "asc" } })
      );
    });

    it("applies default limit of 50", async () => {
      await categoryService.getAll();
      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 50 })
      );
    });

    it("applies default offset of 0", async () => {
      await categoryService.getAll();
      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 0 })
      );
    });

    it("applies no where filter when no search provided", async () => {
      await categoryService.getAll();
      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: {} })
      );
    });
  });

  // ── Pagination ──────────────────────────────────────────────────────────────

  describe("pagination", () => {
    it("applies custom limit and offset", async () => {
      await categoryService.getAll({ limit: 10, offset: 20 });
      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 10, skip: 20 })
      );
    });

    it("caps limit at 100 to prevent abuse", async () => {
      await categoryService.getAll({ limit: 999 });
      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 100 })
      );
    });

    it("clamps negative offset to 0", async () => {
      await categoryService.getAll({ offset: -10 });
      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 0 })
      );
    });

    it("returns correct pagination metadata", async () => {
      mockCount.mockResolvedValue(30);
      const result = await categoryService.getAll({ limit: 10, offset: 0 });
      expect(result.total).toBe(30);
      expect(result.limit).toBe(10);
      expect(result.offset).toBe(0);
      expect(result.hasMore).toBe(true);
    });

    it("sets hasMore to false when on last page", async () => {
      mockCount.mockResolvedValue(10);
      const result = await categoryService.getAll({ limit: 10, offset: 0 });
      expect(result.hasMore).toBe(false);
    });

    it("sets hasMore to true when more pages exist", async () => {
      mockCount.mockResolvedValue(25);
      const result = await categoryService.getAll({ limit: 10, offset: 10 });
      expect(result.hasMore).toBe(true);
    });
  });

  // ── Search ──────────────────────────────────────────────────────────────────

  describe("search", () => {
    it("applies case-insensitive search on name and description", async () => {
      await categoryService.getAll({ search: "drink" });
      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            OR: [
              { name: { contains: "drink", mode: "insensitive" } },
              { description: { contains: "drink", mode: "insensitive" } },
            ],
          },
        })
      );
    });

    it("passes search filter to count query too", async () => {
      await categoryService.getAll({ search: "drink" });
      expect(mockCount).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            OR: [
              { name: { contains: "drink", mode: "insensitive" } },
              { description: { contains: "drink", mode: "insensitive" } },
            ],
          },
        })
      );
    });

    it("returns empty data when search matches nothing", async () => {
      mockFindMany.mockResolvedValue([]);
      mockCount.mockResolvedValue(0);
      const result = await categoryService.getAll({ search: "xyz_nonexistent" });
      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.hasMore).toBe(false);
    });
  });

  // ── Response Shape ──────────────────────────────────────────────────────────

  describe("response shape", () => {
    it("returns paginated response with data array", async () => {
      const result = await categoryService.getAll();
      expect(result).toHaveProperty("data");
      expect(result).toHaveProperty("total");
      expect(result).toHaveProperty("limit");
      expect(result).toHaveProperty("offset");
      expect(result).toHaveProperty("hasMore");
    });

    it("maps _count.products to productCount", async () => {
      const result = await categoryService.getAll();
      expect(result.data[0]).toHaveProperty("productCount", 5);
      expect(result.data[0]).not.toHaveProperty("_count");
    });

    it("returns null description correctly", async () => {
      const result = await categoryService.getAll();
      const snacks = result.data.find((c) => c.slug === "snacks");
      expect(snacks?.description).toBeNull();
    });

    it("returns empty data array when no categories exist", async () => {
      mockFindMany.mockResolvedValue([]);
      mockCount.mockResolvedValue(0);
      const result = await categoryService.getAll();
      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  // ── Database Failures ───────────────────────────────────────────────────────

  describe("database failures", () => {
    it("throws if findMany fails", async () => {
      mockFindMany.mockRejectedValue(new Error("DB connection lost"));
      await expect(categoryService.getAll()).rejects.toThrow("DB connection lost");
    });

    it("throws if count fails", async () => {
      mockCount.mockRejectedValue(new Error("Query timeout"));
      await expect(categoryService.getAll()).rejects.toThrow("Query timeout");
    });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// GET BY ID
// ══════════════════════════════════════════════════════════════════════════════

describe("CategoryService.getById", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFindUnique.mockResolvedValue(baseCategory);
  });

  // ── Input Validation ────────────────────────────────────────────────────────

  describe("input validation", () => {
    it("throws if id is empty string", async () => {
      await expect(categoryService.getById("")).rejects.toThrow(
        "Category ID is required"
      );
    });

    it("throws if category is not found", async () => {
      mockFindUnique.mockResolvedValue(null);
      await expect(categoryService.getById("nonexistent")).rejects.toThrow(
        "Category not found"
      );
    });
  });

  // ── Query Structure ─────────────────────────────────────────────────────────

  describe("query structure", () => {
    it("queries by correct id", async () => {
      await categoryService.getById("cat_001");
      expect(mockFindUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: "cat_001" } })
      );
    });

    it("selects correct fields including product count", async () => {
      await categoryService.getById("cat_001");
      expect(mockFindUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            _count: { select: { products: true } },
          },
        })
      );
    });
  });

  // ── Response Shape ──────────────────────────────────────────────────────────

  describe("response shape", () => {
    it("returns correct category fields", async () => {
      const result = await categoryService.getById("cat_001");
      expect(result).toMatchObject(baseCategoryResponse);
    });

    it("maps _count.products to productCount", async () => {
      const result = await categoryService.getById("cat_001");
      expect(result).toHaveProperty("productCount", 5);
      expect(result).not.toHaveProperty("_count");
    });
  });

  // ── Database Failures ───────────────────────────────────────────────────────

  describe("database failures", () => {
    it("throws if findUnique fails", async () => {
      mockFindUnique.mockRejectedValue(new Error("DB error"));
      await expect(categoryService.getById("cat_001")).rejects.toThrow("DB error");
    });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// GET BY SLUG
// ══════════════════════════════════════════════════════════════════════════════

describe("CategoryService.getBySlug", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFindUnique.mockResolvedValue(baseCategory);
  });

  describe("input validation", () => {
    it("throws if slug is empty string", async () => {
      await expect(categoryService.getBySlug("")).rejects.toThrow(
        "Category slug is required"
      );
    });

    it("throws if category is not found", async () => {
      mockFindUnique.mockResolvedValue(null);
      await expect(categoryService.getBySlug("nonexistent")).rejects.toThrow(
        "Category not found"
      );
    });
  });

  describe("query structure", () => {
    it("queries by correct slug", async () => {
      await categoryService.getBySlug("beverages");
      expect(mockFindUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { slug: "beverages" } })
      );
    });
  });

  describe("response shape", () => {
    it("returns correct category fields", async () => {
      const result = await categoryService.getBySlug("beverages");
      expect(result).toMatchObject(baseCategoryResponse);
    });

    it("maps _count.products to productCount", async () => {
      const result = await categoryService.getBySlug("beverages");
      expect(result).toHaveProperty("productCount", 5);
      expect(result).not.toHaveProperty("_count");
    });
  });

  describe("database failures", () => {
    it("throws if findUnique fails", async () => {
      mockFindUnique.mockRejectedValue(new Error("DB error"));
      await expect(categoryService.getBySlug("beverages")).rejects.toThrow("DB error");
    });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// CREATE
// ══════════════════════════════════════════════════════════════════════════════

describe("CategoryService.create", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFindUnique.mockResolvedValue(null); // no existing slug
    mockCreate.mockResolvedValue(baseCategory);
  });

  // ── Input Validation ────────────────────────────────────────────────────────

  describe("input validation", () => {
    it("throws if name is missing", async () => {
      await expect(
        categoryService.create({ name: "", slug: "beverages" })
      ).rejects.toThrow("Category name is required");
    });

    it("throws if slug is missing", async () => {
      await expect(
        categoryService.create({ name: "Beverages", slug: "" })
      ).rejects.toThrow("Category slug is required");
    });

    it("throws if slug has uppercase letters", async () => {
      await expect(
        categoryService.create({ name: "Beverages", slug: "Beverages" })
      ).rejects.toThrow("Slug must be lowercase alphanumeric with hyphens only");
    });

    it("throws if slug has spaces", async () => {
      await expect(
        categoryService.create({ name: "Beverages", slug: "my beverages" })
      ).rejects.toThrow("Slug must be lowercase alphanumeric with hyphens only");
    });

    it("throws if slug has special characters", async () => {
      await expect(
        categoryService.create({ name: "Beverages", slug: "bev@erages!" })
      ).rejects.toThrow("Slug must be lowercase alphanumeric with hyphens only");
    });

    it("accepts valid slug with hyphens", async () => {
      const result = await categoryService.create({
        name: "Soft Drinks",
        slug: "soft-drinks",
      });
      expect(result).toBeDefined();
    });

    it("throws if slug already exists", async () => {
      mockFindUnique.mockResolvedValue(baseCategory);
      await expect(
        categoryService.create({ name: "Beverages", slug: "beverages" })
      ).rejects.toThrow("Category with this slug already exists");
    });
  });

  // ── Data Handling ───────────────────────────────────────────────────────────

  describe("data handling", () => {
    it("trims whitespace from name", async () => {
      await categoryService.create({ name: "  Beverages  ", slug: "beverages" });
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ name: "Beverages" }),
        })
      );
    });

    it("trims whitespace from slug", async () => {
      await categoryService.create({ name: "Beverages", slug: "  beverages  " });
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ slug: "beverages" }),
        })
      );
    });

    it("stores null when description is not provided", async () => {
      await categoryService.create({ name: "Beverages", slug: "beverages" });
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ description: null }),
        })
      );
    });

    it("trims whitespace from description", async () => {
      await categoryService.create({
        name: "Beverages",
        slug: "beverages",
        description: "  Drinks  ",
      });
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ description: "Drinks" }),
        })
      );
    });
  });

  // ── Response Shape ──────────────────────────────────────────────────────────

  describe("response shape", () => {
    it("returns correct category fields", async () => {
      const result = await categoryService.create({
        name: "Beverages",
        slug: "beverages",
      });
      expect(result).toMatchObject(baseCategoryResponse);
    });

    it("maps _count.products to productCount", async () => {
      const result = await categoryService.create({
        name: "Beverages",
        slug: "beverages",
      });
      expect(result).toHaveProperty("productCount");
      expect(result).not.toHaveProperty("_count");
    });
  });

  // ── Database Failures ───────────────────────────────────────────────────────

  describe("database failures", () => {
    it("throws if prisma.create fails", async () => {
      mockCreate.mockRejectedValue(new Error("DB error"));
      await expect(
        categoryService.create({ name: "Beverages", slug: "beverages" })
      ).rejects.toThrow("DB error");
    });

    it("does not create if slug check fails", async () => {
      mockFindUnique.mockRejectedValue(new Error("DB error"));
      await categoryService
        .create({ name: "Beverages", slug: "beverages" })
        .catch(() => {});
      expect(mockCreate).not.toHaveBeenCalled();
    });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// UPDATE
// ══════════════════════════════════════════════════════════════════════════════

describe("CategoryService.update", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFindUnique.mockResolvedValue(baseCategory); // category exists
    mockFindFirst.mockResolvedValue(null);          // slug not taken
    mockUpdate.mockResolvedValue(baseCategory);
  });

  // ── Input Validation ────────────────────────────────────────────────────────

  describe("input validation", () => {
    it("throws if id is empty string", async () => {
      await expect(
        categoryService.update("", { name: "New Name" })
      ).rejects.toThrow("Category ID is required");
    });

    it("throws if category does not exist", async () => {
      mockFindUnique.mockResolvedValue(null);
      await expect(
        categoryService.update("nonexistent", { name: "New Name" })
      ).rejects.toThrow("Category not found");
    });

    it("throws if new slug has invalid format", async () => {
      await expect(
        categoryService.update("cat_001", { slug: "Invalid Slug!" })
      ).rejects.toThrow("Slug must be lowercase alphanumeric with hyphens only");
    });

    it("throws if new slug is already taken by another category", async () => {
      mockFindFirst.mockResolvedValue({ id: "cat_999", slug: "beverages" });
      await expect(
        categoryService.update("cat_001", { slug: "beverages" })
      ).rejects.toThrow("Category with this slug already exists");
    });

    it("allows updating slug to same value (no conflict)", async () => {
      mockFindFirst.mockResolvedValue(null);
      const result = await categoryService.update("cat_001", { slug: "beverages" });
      expect(result).toBeDefined();
    });
  });

  // ── Partial Updates ─────────────────────────────────────────────────────────

  describe("partial updates", () => {
    it("updates only name when only name provided", async () => {
      await categoryService.update("cat_001", { name: "New Name" });
      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ name: "New Name" }),
        })
      );
    });

    it("updates only slug when only slug provided", async () => {
      await categoryService.update("cat_001", { slug: "new-slug" });
      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ slug: "new-slug" }),
        })
      );
    });

    it("trims whitespace from updated name", async () => {
      await categoryService.update("cat_001", { name: "  New Name  " });
      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ name: "New Name" }),
        })
      );
    });
  });

  // ── Response Shape ──────────────────────────────────────────────────────────

  describe("response shape", () => {
    it("returns updated category with correct fields", async () => {
      const result = await categoryService.update("cat_001", { name: "New Name" });
      expect(result).toMatchObject(baseCategoryResponse);
    });

    it("maps _count.products to productCount", async () => {
      const result = await categoryService.update("cat_001", { name: "New Name" });
      expect(result).toHaveProperty("productCount");
      expect(result).not.toHaveProperty("_count");
    });
  });

  // ── Database Failures ───────────────────────────────────────────────────────

  describe("database failures", () => {
    it("throws if prisma.update fails", async () => {
      mockUpdate.mockRejectedValue(new Error("DB error"));
      await expect(
        categoryService.update("cat_001", { name: "New Name" })
      ).rejects.toThrow("DB error");
    });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// DELETE
// ══════════════════════════════════════════════════════════════════════════════

describe("CategoryService.delete", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFindUnique.mockResolvedValue({ ...baseCategory, _count: { products: 0 } });
    mockDelete.mockResolvedValue(baseCategory);
  });

  // ── Input Validation ────────────────────────────────────────────────────────

  describe("input validation", () => {
    it("throws if id is empty string", async () => {
      await expect(categoryService.delete("")).rejects.toThrow(
        "Category ID is required"
      );
    });

    it("throws if category does not exist", async () => {
      mockFindUnique.mockResolvedValue(null);
      await expect(categoryService.delete("nonexistent")).rejects.toThrow(
        "Category not found"
      );
    });

    it("throws if category has active products", async () => {
      mockFindUnique.mockResolvedValue({ ...baseCategory, _count: { products: 3 } });
      await expect(categoryService.delete("cat_001")).rejects.toThrow(
        "Cannot delete category with 3 active products"
      );
    });

    it("does not delete if category has products", async () => {
      mockFindUnique.mockResolvedValue({ ...baseCategory, _count: { products: 3 } });
      await categoryService.delete("cat_001").catch(() => {});
      expect(mockDelete).not.toHaveBeenCalled();
    });
  });

  // ── Successful Delete ───────────────────────────────────────────────────────

  describe("successful delete", () => {
    it("deletes category with no products successfully", async () => {
      const result = await categoryService.delete("cat_001");
      expect(mockDelete).toHaveBeenCalledWith({ where: { id: "cat_001" } });
      expect(result).toEqual({ message: "Category deleted successfully" });
    });

    it("returns success message", async () => {
      const result = await categoryService.delete("cat_001");
      expect(result.message).toBe("Category deleted successfully");
    });
  });

  // ── Database Failures ───────────────────────────────────────────────────────

  describe("database failures", () => {
    it("throws if prisma.delete fails", async () => {
      mockDelete.mockRejectedValue(new Error("DB error"));
      await expect(categoryService.delete("cat_001")).rejects.toThrow("DB error");
    });

    it("throws if findUnique fails", async () => {
      mockFindUnique.mockRejectedValue(new Error("DB timeout"));
      await expect(categoryService.delete("cat_001")).rejects.toThrow("DB timeout");
    });

    it("does not call delete if findUnique fails", async () => {
      mockFindUnique.mockRejectedValue(new Error("DB timeout"));
      await categoryService.delete("cat_001").catch(() => {});
      expect(mockDelete).not.toHaveBeenCalled();
    });
  });
});