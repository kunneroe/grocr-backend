import { prisma } from "../prisma/client";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface CategoryFilters {
  search?: string;
  limit?: number;
  offset?: number;
}

export interface CategoryResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  productCount?: number;
}

export interface PaginatedCategories {
  data: CategoryResponse[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

// ══════════════════════════════════════════════════════════════════════════════
// CATEGORY SERVICE
// ══════════════════════════════════════════════════════════════════════════════

export class CategoryService {

  // ── Get All (with optional search and pagination) ──────────────────────────

  async getAll(filters: CategoryFilters = {}): Promise<PaginatedCategories> {
    const {
      search,
      limit = 50,
      offset = 0,
    } = filters;

    // ✅ cap limit to prevent abuse
    const safeLimit = Math.min(limit, 100);
    const safeOffset = Math.max(offset, 0);

    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { description: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {};

    const [categories, total] = await Promise.all([
      prisma.category.findMany({
        where,
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          _count: {
            select: { products: true },
          },
        },
        orderBy: { name: "asc" },
        take: safeLimit,
        skip: safeOffset,
      }),
      prisma.category.count({ where }),
    ]);

    return {
      data: categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        productCount: cat._count.products,
      })),
      total,
      limit: safeLimit,
      offset: safeOffset,
      hasMore: safeOffset + safeLimit < total,
    };
  }

  // ── Get By ID ──────────────────────────────────────────────────────────────

  async getById(id: string): Promise<CategoryResponse> {
    if (!id) throw new Error("Category ID is required");

    const category = await prisma.category.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        _count: {
          select: { products: true },
        },
      },
    });

    if (!category) throw new Error("Category not found");

    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      productCount: category._count.products,
    };
  }

  // ── Get By Slug ────────────────────────────────────────────────────────────

  async getBySlug(slug: string): Promise<CategoryResponse> {
    if (!slug) throw new Error("Category slug is required");

    const category = await prisma.category.findUnique({
      where: { slug },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        _count: {
          select: { products: true },
        },
      },
    });

    if (!category) throw new Error("Category not found");

    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      productCount: category._count.products,
    };
  }

  // ── Create ─────────────────────────────────────────────────────────────────

  async create(data: {
    name: string;
    slug: string;
    description?: string;
  }): Promise<CategoryResponse> {
    if (!data.name) throw new Error("Category name is required");
    if (!data.slug) throw new Error("Category slug is required");

    // ✅ trim first, then validate
    const trimmedName = data.name.trim();
    const trimmedSlug = data.slug.trim();
    const trimmedDescription = data.description?.trim() || null;

    const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
    if (!slugRegex.test(trimmedSlug)) {
      throw new Error("Slug must be lowercase alphanumeric with hyphens only");
    }

    // ✅ check for duplicates
    const existing = await prisma.category.findUnique({
      where: { slug: trimmedSlug },
    });
    if (existing) throw new Error("Category with this slug already exists");

    const category = await prisma.category.create({
      data: {
        name: trimmedName,
        slug: trimmedSlug,
        description: trimmedDescription,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        _count: {
          select: { products: true },
        },
      },
    });

    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      productCount: category._count.products,
    };
  }

  // ── Update ─────────────────────────────────────────────────────────────────

  async update(
    id: string,
    data: {
      name?: string;
      slug?: string;
      description?: string;
    }
  ): Promise<CategoryResponse> {
    if (!id) throw new Error("Category ID is required");

    // ✅ check category exists
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) throw new Error("Category not found");

    // ✅ validate new slug if provided
    if (data.slug) {
      const trimmedSlug = data.slug.trim(); // ✅ trim first
      const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
      if (!slugRegex.test(trimmedSlug)) {
        throw new Error("Slug must be lowercase alphanumeric with hyphens only");
      }

      const slugTaken = await prisma.category.findFirst({
        where: { slug: data.slug, NOT: { id } },
      });
      if (slugTaken) throw new Error("Category with this slug already exists");
    }

    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name.trim() }),
        ...(data.slug && { slug: data.slug.trim() }),
        ...(data.description !== undefined && {
          description: data.description?.trim() || null,
        }),
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        _count: {
          select: { products: true },
        },
      },
    });

    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      productCount: category._count.products,
    };
  }

  // ── Delete ─────────────────────────────────────────────────────────────────

  async delete(id: string): Promise<{ message: string }> {
    if (!id) throw new Error("Category ID is required");

    const category = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });

    if (!category) throw new Error("Category not found");

    // ✅ prevent deleting category with active products
    if (category._count.products > 0) {
      throw new Error(
        `Cannot delete category with ${category._count.products} active products. Reassign products first.`
      );
    }

    await prisma.category.delete({ where: { id } });

    return { message: "Category deleted successfully" };
  }
}

export const categoryService = new CategoryService();