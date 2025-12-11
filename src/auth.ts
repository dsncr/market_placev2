
import { type User, Prisma, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function createUser(
    email: string, 
    username: string, 
    password: string, 
    role?: string, 
    phoneNumber?: string
): Promise<User> {
    try {
        const user = await prisma.user.create({
            data: {
                email,
                username,
                password,
                role: role || "Customer",
                phoneNumber,
            },
        });
        return user;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2002') {
                throw new Error("Email или имя пользователя уже существуют.");
            }
        }
        throw new Error("Не удалось создать пользователя.");
    }
}

export async function getUserById(id: number): Promise<User | null> {
    try {
        const user = await prisma.user.findUnique({
            where: { id },
            include: {
                products: true,
                reviews: true,
                orders: true,
            },
        });
        return user;
    } catch (error) {
        throw new Error("Не удалось получить пользователя.");
    }
}

export async function getUserByEmail(email: string): Promise<User | null> {
    try {
        const user = await prisma.user.findUnique({
            where: { email },
        });
        return user;
    } catch (error) {
        throw new Error("Не удалось получить пользователя.");
    }
}
export async function updateUser(
    id: number, 
    data: Partial<{
        email: string;
        username: string;
        password: string;
        role: string;
        phoneNumber: string;
    }>
): Promise<User> {
    try {
        const user = await prisma.user.update({
            where: { id },
            data,
        });
        return user;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2002') {
                throw new Error("Email или имя пользователя уже существуют.");
            }
            if (error.code === 'P2025') {
                throw new Error("Пользователь не найден.");
            }
        }
        throw new Error("Не удалось обновить пользователя.");
    }
}

export async function updateUserAddress(
    userId: number, 
    address: Record<string, any>
): Promise<User> {
    try {
        const user = await prisma.user.update({
            where: { id: userId },
            data: {
                addressJson: JSON.stringify(address),
            },
        });
        return user;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
            throw new Error("Пользователь не найден.");
        }
        throw new Error("Не удалось обновить адрес.");
    }
}


export async function deleteUser(id: number): Promise<User> {
    try {
        const user = await prisma.user.delete({
            where: { id },
        });
        return user;
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
            throw new Error("Пользователь не найден.");
        }
        throw new Error("Не удалось удалить пользователя.");
    }
}


export async function getAllUsers(
): Promise<User[]> {
    try {
        const users = await prisma.user.findMany({
            orderBy: { registeredAt: 'desc' },
        });
        return users;
    } catch (error) {
        throw new Error("Не удалось получить пользователей.");
    }
}


export async function getUsersByRole(role: string): Promise<User[]> {
    try {
        const users = await prisma.user.findMany({
            where: { role },
            orderBy: { registeredAt: 'desc' },
        });
        return users;
    } catch (error) {
        throw new Error("Не удалось получить пользователей.");
    }
}