import { type Review, Prisma, PrismaClient } from '@prisma/client';
import { updateProductRating } from './product.ts';

const prisma = new PrismaClient();

// Отправка отзыва (ваша существующая функция)
export async function submitReview(
    authorId: number, 
    productId: number, 
    content: string, 
    rating: number
): Promise<Review> {
    try {
        const review = await prisma.review.create({
            data: {
                authorId,
                productId,
                content,
                rating,
                isVerifiedPurchase: true,
            },
        });
        
        // Обновляем рейтинг товара
        await updateProductRating(productId);
        
        return review;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
            throw new Error("Неверный ID автора или товара.");
        }
        throw new Error("Не удалось отправить отзыв.");
    }
}

// Получение отзыва по ID
export async function getReviewById(id: number): Promise<Review | null> {
    try {
        const review = await prisma.review.findUnique({
            where: { id },
            include: {
                author: {
                    select: {
                        id: true,
                        username: true,
                    }
                },
                product: {
                    select: {
                        id: true,
                        title: true,
                    }
                }
            }
        });
        return review;
    } catch (error) {
        throw new Error("Не удалось получить отзыв.");
    }
}

// Обновление отзыва
export async function updateReview(
    id: number, 
    authorId: number, 
    data: Partial<{
        content: string;
        rating: number;
    }>
): Promise<Review> {
    try {
        // Проверяем, что отзыв принадлежит автору
        const existingReview = await prisma.review.findFirst({
            where: { id, authorId }
        });

        if (!existingReview) {
            throw new Error("Отзыв не найден или у вас нет прав на его редактирование.");
        }

        const review = await prisma.review.update({
            where: { id },
            data,
        });
        
        // Обновляем рейтинг товара
        await updateProductRating(existingReview.productId);
        
        return review;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
            throw new Error("Отзыв не найден.");
        }
        throw new Error("Не удалось обновить отзыв.");
    }
}

// Удаление отзыва
export async function deleteReview(id: number, authorId: number): Promise<Review> {
    try {
        // Проверяем, что отзыв принадлежит автору
        const existingReview = await prisma.review.findFirst({
            where: { id, authorId }
        });

        if (!existingReview) {
            throw new Error("Отзыв не найден или у вас нет прав на его удаление.");
        }

        const review = await prisma.review.delete({
            where: { id },
        });
        
        // Обновляем рейтинг товара
        await updateProductRating(existingReview.productId);
        
        return review;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
            throw new Error("Отзыв не найден.");
        }
        throw new Error("Не удалось удалить отзыв.");
    }
}

// Получение всех отзывов товара
export async function getProductReviews(
    productId: number, 
    onlyVerified: boolean = false
): Promise<Review[]> {
    try {
        const whereCondition: any = { productId };
        if (onlyVerified) {
            whereCondition.isVerifiedPurchase = true;
        }

        const reviews = await prisma.review.findMany({
            where: whereCondition,
            orderBy: { createdAt: 'desc' },
            include: {
                author: {
                    select: {
                        id: true,
                        username: true,
                    }
                }
            }
        });
        return reviews;
    } catch (error) {
        throw new Error("Не удалось получить отзывы товара.");
    }
}

// Получение отзывов пользователя
export async function getUserReviews(
    userId: number, 
    page: number = 1, 
    limit: number = 20
): Promise<Review[]> {
    try {
        const reviews = await prisma.review.findMany({
            where: { authorId: userId },
            skip: (page - 1) * limit,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: {
                product: {
                    select: {
                        id: true,
                        title: true,
                    }
                }
            }
        });
        return reviews;
    } catch (error) {
        throw new Error("Не удалось получить отзывы пользователя.");
    }
}

// Проверка, оставлял ли пользователь отзыв на товар
export async function hasUserReviewedProduct(
    userId: number, 
    productId: number
): Promise<boolean> {
    try {
        const review = await prisma.review.findFirst({
            where: {
                authorId: userId,
                productId: productId
            }
        });
        return !!review;
    } catch (error) {
        throw new Error("Не удалось проверить отзыв.");
    }
}