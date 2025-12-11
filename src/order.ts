// src/order.service.ts

import { type Order, Prisma, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient()

// Создание заказа
export async function createOrder(data: {
    customerId: number;
    totalAmount: number;
    status?: string;
    orderNumber?: string;
}): Promise<Order> {
    try {
        const orderNumber = data.orderNumber || `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        
        const order = await prisma.order.create({
            data: {
                orderNumber,
                customerId: data.customerId,
                totalAmount: data.totalAmount,
                status: data.status || "Pending",
            },
            include: {
                customer: {
                    select: {
                        id: true,
                        username: true,
                        email: true,
                    }
                }
            }
        });
        return order;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
            throw new Error("Покупатель не найден.");
        }
        throw new Error("Не удалось создать заказ.");
    }
}

// Получение заказа по ID
export async function getOrderById(id: number): Promise<Order | null> {
    try {
        const order = await prisma.order.findUnique({
            where: { id },
            include: {
                customer: {
                    select: {
                        id: true,
                        username: true,
                        email: true,
                    }
                }
            }
        });
        return order;
    } catch (error) {
        throw new Error("Не удалось получить заказ.");
    }
}

// Обновление статуса заказа
export async function updateOrderStatus(
    id: number, 
    status: string
): Promise<Order> {
    try {
        const order = await prisma.order.update({
            where: { id },
            data: {
                status,
                updatedAt: new Date(),
            },
        });
        return order;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
            throw new Error("Заказ не найден.");
        }
        throw new Error("Не удалось обновить статус заказа.");
    }
}

// Удаление заказа
export async function deleteOrder(id: number): Promise<Order> {
    try {
        const order = await prisma.order.delete({
            where: { id },
        });
        return order;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
            throw new Error("Заказ не найден.");
        }
        throw new Error("Не удалось удалить заказ.");
    }
}

// Получение всех заказов
export async function getAllOrders(
): Promise<Order[]> {
    try {
        const orders = await prisma.order.findMany({
            orderBy: { createdAt: 'desc' },
            include: {
                customer: {
                    select: {
                        id: true,
                        username: true,
                    }
                }
            }
        });
        return orders;
    } catch (error) {
        throw new Error("Не удалось получить заказы.");
    }
}

// Получение заказов пользователя
export async function getUserOrders(
    customerId: number, 
): Promise<Order[]> {
    try {
        const orders = await prisma.order.findMany({
            where: { customerId },
            orderBy: { createdAt: 'desc' },
        });
        return orders;
    } catch (error) {
        throw new Error("Не удалось получить заказы пользователя.");
    }
}

// Получение заказов по статусу
export async function getOrdersByStatus(
    status: string, 
): Promise<Order[]> {
    try {
        const orders = await prisma.order.findMany({
            where: { status },
            orderBy: { createdAt: 'desc' },
            include: {
                customer: {
                    select: {
                        id: true,
                        username: true,
                    }
                }
            }
        });
        return orders;
    } catch (error) {
        throw new Error("Не удалось получить заказы.");
    }
}

