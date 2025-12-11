import { type Review, Prisma, PrismaClient } from '@prisma/client';
import { updateProductRating } from './product.ts';

const prisma = new PrismaClient();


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
        
    
        await updateProductRating(productId);
        
        return review;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
            throw new Error("Неверный ID автора или товара.");
        }
        throw new Error("Не удалось отправить отзыв.");
    }
}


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


export async function updateReview(
    id: number, 
    authorId: number, 
    data: Partial<{
        content: string;
        rating: number;
    }>
): Promise<Review> {
    try {
        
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
        
   
        await updateProductRating(existingReview.productId);
        
        return review;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
            throw new Error("Отзыв не найден.");
        }
        throw new Error("Не удалось обновить отзыв.");
    }
}


export async function deleteReview(id: number, authorId: number): Promise<Review> {
    try {
      
        const existingReview = await prisma.review.findFirst({
            where: { id, authorId }
        });

        if (!existingReview) {
            throw new Error("Отзыв не найден или у вас нет прав на его удаление.");
        }

        const review = await prisma.review.delete({
            where: { id },
        });
        
      
        await updateProductRating(existingReview.productId);
        
        return review;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
            throw new Error("Отзыв не найден.");
        }
        throw new Error("Не удалось удалить отзыв.");
    }
}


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


export async function getUserReviews(
    userId: number, 
): Promise<Review[]> {
    try {
        const reviews = await prisma.review.findMany({
            where: { authorId: userId },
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