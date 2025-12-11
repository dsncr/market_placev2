// src/product.service.ts

import { type Product, Prisma, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Создание товара
export async function createProduct(data: {
    title: string;
    description: string;
    price: number;
    stock?: number;
    isPublished?: boolean;
    sellerId: number;
}): Promise<Product> {
    try {
        const product = await prisma.product.create({
            data: {
                title: data.title,
                description: data.description,
                price: data.price,
                stock: data.stock || 0,
                isPublished: data.isPublished || false,
                sellerId: data.sellerId,
            },
            include: {
                seller: {
                    select: {
                        id: true,
                        username: true,
                        email: true,
                    }
                }
            }
        });
        return product;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
            throw new Error("Продавец не найден.");
        }
        throw new Error("Не удалось создать товар.");
    }
}

// Получение товара по ID
export async function getProductById(id: number): Promise<Product | null> {
    try {
        const product = await prisma.product.findUnique({
            where: { id },
            include: {
                seller: {
                    select: {
                        id: true,
                        username: true,
                        email: true,
                    }
                },
                reviews: {
                    include: {
                        author: {
                            select: {
                                id: true,
                                username: true,
                            }
                        }
                    },
                    orderBy: { createdAt: 'desc' }
                }
            }
        });
        return product;
    } catch (error) {
        throw new Error("Не удалось получить товар.");
    }
}

// Обновление товара
export async function updateProduct(
    id: number, 
    data: Partial<{
        title: string;
        description: string;
        price: number;
        stock: number;
        isPublished: boolean;
    }>
): Promise<Product> {
    try {
        const product = await prisma.product.update({
            where: { id },
            data: {
                ...data,
                updatedAt: new Date(),
            },
        });
        return product;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
            throw new Error("Товар не найден.");
        }
        throw new Error("Не удалось обновить товар.");
    }
}

// Удаление товара
export async function deleteProduct(id: number): Promise<Product> {
    try {
        const product = await prisma.product.delete({
            where: { id },
        });
        return product;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
            throw new Error("Товар не найден.");
        }
        throw new Error("Не удалось удалить товар.");
    }
}

// Поиск товаров
export async function searchProducts(
    query: string, 
    minPrice?: number, 
    maxPrice?: number
): Promise<Product[]> {
    try {
        const whereCondition: any = {
            AND: [
                {
                    OR: [
                        { title: { contains: query, mode: 'insensitive' } },
                        { description: { contains: query, mode: 'insensitive' } },
                    ]
                },
                { isPublished: true }
            ]
        };

        if (minPrice !== undefined) {
            whereCondition.AND.push({ price: { gte: minPrice } });
        }
        if (maxPrice !== undefined) {
            whereCondition.AND.push({ price: { lte: maxPrice } });
        }

        const products = await prisma.product.findMany({
            where: whereCondition,
            orderBy: { createdAt: 'desc' },
            include: {
                seller: {
                    select: {
                        username: true,
                    }
                },
                reviews: {
                    select: {
                        rating: true,
                    }
                }
            }
        });
        return products;
    } catch (error) {
        throw new Error("Не удалось выполнить поиск товаров.");
    }
}

// Получение товаров продавца
export async function getProductsBySeller(
    sellerId: number, 
    onlyPublished: boolean = false
): Promise<Product[]> {
    try {
        const whereCondition: any = { sellerId };
        if (onlyPublished) {
            whereCondition.isPublished = true;
        }

        const products = await prisma.product.findMany({
            where: whereCondition,
            orderBy: { createdAt: 'desc' },
        });
        return products;
    } catch (error) {
        throw new Error("Не удалось получить товары продавца.");
    }
}

// Обновление рейтинга товара (вызывается после добавления отзыва)
export async function updateProductRating(productId: number): Promise<Product> {
    try {
        const reviews = await prisma.review.findMany({
            where: { productId },
            select: { rating: true }
        });

        if (reviews.length === 0) {
            return await prisma.product.update({
                where: { id: productId },
                data: { rating: 0 }
            });
        }

        const averageRating = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;

        const product = await prisma.product.update({
            where: { id: productId },
            data: { rating: parseFloat(averageRating.toFixed(1)) }
        });
        return product;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
            throw new Error("Товар не найден.");
        }
        throw new Error("Не удалось обновить рейтинг товара.");
    }
}