import { PrismaClient } from '@prisma/client';
import * as productService from '../src/product.ts';

const prisma = new PrismaClient();

jest.mock('@prisma/client', () => {
  const mockPrisma = {
    product: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findMany: jest.fn(),
    },
    review: {
      findMany: jest.fn(),
    },
    $disconnect: jest.fn(),
  };
  return {
    PrismaClient: jest.fn(() => mockPrisma),
  };
});

describe('Product Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createProduct', () => {
    it('должен создать товар успешно', async () => {
      const mockProduct = {
        id: 1,
        title: 'Ноутбук',
        description: 'Мощный ноутбук',
        price: 99990,
        stock: 10,
        sellerId: 1,
        seller: {
          id: 1,
          username: 'seller1',
          email: 'seller@example.com',
        },
      };

      (prisma.product.create as jest.Mock).mockResolvedValue(mockProduct);

      const result = await productService.createProduct({
        title: 'Ноутбук',
        description: 'Мощный ноутбук',
        price: 99990,
        sellerId: 1,
      });

      expect(result).toEqual(mockProduct);
      expect(prisma.product.create).toHaveBeenCalledWith({
        data: {
          title: 'Ноутбук',
          description: 'Мощный ноутбук',
          price: 99990,
          stock: 0,
          isPublished: false,
          sellerId: 1,
        },
        include: {
          seller: {
            select: {
              id: true,
              username: true,
              email: true,
            },
          },
        },
      });
    });

    it('должен выбросить ошибку если продавец не найден', async () => {
      const prismaError = {
        code: 'P2003',
        message: 'Foreign key constraint failed',
      };

      (prisma.product.create as jest.Mock).mockRejectedValue(prismaError);

      await expect(
        productService.createProduct({
          title: 'Ноутбук',
          description: 'Мощный ноутбук',
          price: 99990,
          sellerId: 999,
        })
      ).rejects.toThrow('Продавец не найден.');
    });
  });

  describe('getProductById', () => {
    it('должен вернуть товар с отзывами и продавцом', async () => {
      const mockProduct = {
        id: 1,
        title: 'Ноутбук',
        seller: { id: 1, username: 'seller1' },
        reviews: [{ id: 1, rating: 5 }],
      };

      (prisma.product.findUnique as jest.Mock).mockResolvedValue(mockProduct);

      const result = await productService.getProductById(1);

      expect(result).toEqual(mockProduct);
      expect(prisma.product.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          seller: {
            select: {
              id: true,
              username: true,
              email: true,
            },
          },
          reviews: {
            include: {
              author: {
                select: {
                  id: true,
                  username: true,
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
        },
      });
    });
  });

  describe('updateProduct', () => {
    it('должен обновить товар', async () => {
      const mockProduct = {
        id: 1,
        title: 'Обновленный ноутбук',
        price: 89990,
      };

      (prisma.product.update as jest.Mock).mockResolvedValue(mockProduct);

      const result = await productService.updateProduct(1, {
        title: 'Обновленный ноутбук',
        price: 89990,
      });

      expect(result).toEqual(mockProduct);
    });
  });

  describe('searchProducts', () => {
    it('должен искать товары по запросу', async () => {
      const mockProducts = [
        { id: 1, title: 'Ноутбук Sigma', price: 99990 },
        { id: 2, title: 'Sigma Monitor', price: 24990 },
      ];

      (prisma.product.findMany as jest.Mock).mockResolvedValue(mockProducts);

      const result = await productService.searchProducts('Sigma');

      expect(result).toEqual(mockProducts);
      expect(prisma.product.findMany).toHaveBeenCalledWith({
        where: {
          AND: [
            {
              OR: [
                { title: { contains: 'Sigma', mode: 'insensitive' } },
                { description: { contains: 'Sigma', mode: 'insensitive' } },
              ],
            },
            { isPublished: true },
          ],
        },
        orderBy: { createdAt: 'desc' },
        include: {
          seller: {
            select: {
              username: true,
            },
          },
          reviews: {
            select: {
              rating: true,
            },
          },
        },
      });
    });

    it('должен искать товары с фильтром по цене', async () => {
      const mockProducts = [{ id: 1, title: 'Ноутбук', price: 50000 }];

      (prisma.product.findMany as jest.Mock).mockResolvedValue(mockProducts);

      const result = await productService.searchProducts('ноутбук', 40000, 60000);

      expect(prisma.product.findMany).toHaveBeenCalledWith({
        where: {
          AND: [
            {
              OR: [
                { title: { contains: 'ноутбук', mode: 'insensitive' } },
                { description: { contains: 'ноутбук', mode: 'insensitive' } },
              ],
            },
            { isPublished: true },
            { price: { gte: 40000 } },
            { price: { lte: 60000 } },
          ],
        },
        orderBy: { createdAt: 'desc' },
        include: {
          seller: {
            select: {
              username: true,
            },
          },
          reviews: {
            select: {
              rating: true,
            },
          },
        },
      });
    });
  });

  describe('updateProductRating', () => {
    it('должен обновить рейтинг товара на основе отзывов', async () => {
      const mockReviews = [
        { rating: 5 },
        { rating: 4 },
        { rating: 3 },
      ];

      (prisma.review.findMany as jest.Mock).mockResolvedValue(mockReviews);
      (prisma.product.update as jest.Mock).mockResolvedValue({
        id: 1,
        rating: 4.0,
      });

      const result = await productService.updateProductRating(1);

      expect(result.rating).toBe(4.0);
      expect(prisma.review.findMany).toHaveBeenCalledWith({
        where: { productId: 1 },
        select: { rating: true },
      });
    });

    it('должен установить рейтинг 0 если отзывов нет', async () => {
      (prisma.review.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.product.update as jest.Mock).mockResolvedValue({
        id: 1,
        rating: 0,
      });

      const result = await productService.updateProductRating(1);

      expect(result.rating).toBe(0);
    });
  });
});