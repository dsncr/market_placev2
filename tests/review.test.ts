import { PrismaClient } from '@prisma/client';
import * as reviewService from '../src/review.ts';
import * as productService from '../src/product.ts';

const prisma = new PrismaClient();

jest.mock('@prisma/client', () => {
  const mockPrisma = {
    review: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findMany: jest.fn(),
    },
    $disconnect: jest.fn(),
  };
  return {
    PrismaClient: jest.fn(() => mockPrisma),
  };
});

jest.mock('./product.service');

describe('Review Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('submitReview', () => {
    it('должен создать отзыв и обновить рейтинг товара', async () => {
      const mockReview = {
        id: 1,
        authorId: 1,
        productId: 1,
        content: 'Отличный товар!',
        rating: 5,
        isVerifiedPurchase: true,
      };

      (prisma.review.create as jest.Mock).mockResolvedValue(mockReview);
      (productService.updateProductRating as jest.Mock).mockResolvedValue({});

      const result = await reviewService.submitReview(1, 1, 'Отличный товар!', 5);

      expect(result).toEqual(mockReview);
      expect(prisma.review.create).toHaveBeenCalledWith({
        data: {
          authorId: 1,
          productId: 1,
          content: 'Отличный товар!',
          rating: 5,
          isVerifiedPurchase: true,
        },
      });
      expect(productService.updateProductRating).toHaveBeenCalledWith(1);
    });

    it('должен выбросить ошибку при неверных ID', async () => {
      const prismaError = {
        code: 'P2003',
        message: 'Foreign key constraint failed',
      };

      (prisma.review.create as jest.Mock).mockRejectedValue(prismaError);

      await expect(
        reviewService.submitReview(999, 999, 'Отзыв', 5)
      ).rejects.toThrow('Неверный ID автора или товара.');
    });
  });

  describe('updateReview', () => {
    it('должен обновить отзыв если он принадлежит автору', async () => {
      const existingReview = {
        id: 1,
        authorId: 1,
        productId: 2,
      };

      const mockUpdatedReview = {
        id: 1,
        content: 'Обновленный отзыв',
        rating: 4,
      };

      (prisma.review.findFirst as jest.Mock).mockResolvedValue(existingReview);
      (prisma.review.update as jest.Mock).mockResolvedValue(mockUpdatedReview);
      (productService.updateProductRating as jest.Mock).mockResolvedValue({});

      const result = await reviewService.updateReview(1, 1, {
        content: 'Обновленный отзыв',
        rating: 4,
      });

      expect(result).toEqual(mockUpdatedReview);
      expect(productService.updateProductRating).toHaveBeenCalledWith(2);
    });

    it('должен выбросить ошибку если отзыв не принадлежит автору', async () => {
      (prisma.review.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(
        reviewService.updateReview(1, 999, { content: 'Обновленный' })
      ).rejects.toThrow('Отзыв не найден или у вас нет прав на его редактирование.');
    });
  });

  describe('deleteReview', () => {
    it('должен удалить отзыв если он принадлежит автору', async () => {
      const existingReview = {
        id: 1,
        authorId: 1,
        productId: 2,
      };

      const mockDeletedReview = {
        id: 1,
        content: 'Удаленный отзыв',
      };

      (prisma.review.findFirst as jest.Mock).mockResolvedValue(existingReview);
      (prisma.review.delete as jest.Mock).mockResolvedValue(mockDeletedReview);
      (productService.updateProductRating as jest.Mock).mockResolvedValue({});

      const result = await reviewService.deleteReview(1, 1);

      expect(result).toEqual(mockDeletedReview);
      expect(productService.updateProductRating).toHaveBeenCalledWith(2);
    });
  });

  describe('getProductReviews', () => {
    it('должен вернуть отзывы товара', async () => {
      const mockReviews = [
        { id: 1, content: 'Отзыв 1', rating: 5 },
        { id: 2, content: 'Отзыв 2', rating: 4 },
      ];

      (prisma.review.findMany as jest.Mock).mockResolvedValue(mockReviews);

      const result = await reviewService.getProductReviews(1);

      expect(result).toEqual(mockReviews);
      expect(prisma.review.findMany).toHaveBeenCalledWith({
        where: { productId: 1 },
        orderBy: { createdAt: 'desc' },
        include: {
          author: {
            select: {
              id: true,
              username: true,
            },
          },
        },
      });
    });

    it('должен вернуть только проверенные отзывы', async () => {
      (prisma.review.findMany as jest.Mock).mockResolvedValue([]);

      await reviewService.getProductReviews(1, true);

      expect(prisma.review.findMany).toHaveBeenCalledWith({
        where: { productId: 1, isVerifiedPurchase: true },
        orderBy: { createdAt: 'desc' },
        include: {
          author: {
            select: {
              id: true,
              username: true,
            },
          },
        },
      });
    });
  });

  describe('hasUserReviewedProduct', () => {
    it('должен вернуть true если пользователь оставлял отзыв', async () => {
      const mockReview = { id: 1, authorId: 1, productId: 1 };
      (prisma.review.findFirst as jest.Mock).mockResolvedValue(mockReview);

      const result = await reviewService.hasUserReviewedProduct(1, 1);

      expect(result).toBe(true);
    });

    it('должен вернуть false если пользователь не оставлял отзыв', async () => {
      (prisma.review.findFirst as jest.Mock).mockResolvedValue(null);

      const result = await reviewService.hasUserReviewedProduct(1, 1);

      expect(result).toBe(false);
    });
  });
});