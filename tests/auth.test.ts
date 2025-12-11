import { PrismaClient } from '@prisma/client';
import * as authService from '../src/auth.ts';

const prisma = new PrismaClient();

describe('Auth Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createUser', () => {
    it('должен создать пользователя успешно', async () => {
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        username: 'testuser',
        password: 'password123',
        role: 'Customer',
        phoneNumber: null,
        addressJson: null,
        registeredAt: new Date(),
        lastLoginAt: null,
      };

      (prisma.user.create as jest.Mock).mockResolvedValue(mockUser);

      const result = await authService.createUser(
        'test@example.com',
        'testuser',
        'password123'
      );

      expect(result).toEqual(mockUser);
      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          email: 'test@example.com',
          username: 'testuser',
          password: 'password123',
          role: 'Customer',
          phoneNumber: undefined,
        },
      });
    });

    it('должен выбросить ошибку при дублировании email', async () => {
      const prismaError = {
        code: 'P2002',
        message: 'Unique constraint failed',
      };

      (prisma.user.create as jest.Mock).mockRejectedValue(prismaError);

      await expect(
        authService.createUser('test@example.com', 'testuser', 'password123')
      ).rejects.toThrow('Email или имя пользователя уже существуют.');
    });
  });

  describe('getUserById', () => {
    it('должен вернуть пользователя по ID', async () => {
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        username: 'testuser',
        products: [],
        reviews: [],
        orders: [],
      };

      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

      const result = await authService.getUserById(1);

      expect(result).toEqual(mockUser);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          products: true,
          reviews: true,
          orders: true,
        },
      });
    });

    it('должен вернуть null если пользователь не найден', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await authService.getUserById(999);

      expect(result).toBeNull();
    });
  });

  describe('getUserByEmail', () => {
    it('должен вернуть пользователя по email', async () => {
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        username: 'testuser',
      };

      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

      const result = await authService.getUserByEmail('test@example.com');

      expect(result).toEqual(mockUser);
    });
  });

  describe('updateUser', () => {
    it('должен обновить пользователя', async () => {
      const mockUpdatedUser = {
        id: 1,
        email: 'updated@example.com',
        username: 'updateduser',
      };

      (prisma.user.update as jest.Mock).mockResolvedValue(mockUpdatedUser);

      const result = await authService.updateUser(1, {
        email: 'updated@example.com',
        username: 'updateduser',
      });

      expect(result).toEqual(mockUpdatedUser);
    });

    it('должен выбросить ошибку если пользователь не найден', async () => {
      const prismaError = {
        code: 'P2025',
        message: 'Record not found',
      };

      (prisma.user.update as jest.Mock).mockRejectedValue(prismaError);

      await expect(
        authService.updateUser(999, { email: 'test@example.com' })
      ).rejects.toThrow('Пользователь не найден.');
    });
  });

  describe('updateUserAddress', () => {
    it('должен обновить адрес пользователя', async () => {
      const address = {
        street: 'ул. Пушкина',
        city: 'Москва',
        zipCode: '123456',
      };

      const mockUser = {
        id: 1,
        addressJson: JSON.stringify(address),
      };

      (prisma.user.update as jest.Mock).mockResolvedValue(mockUser);

      const result = await authService.updateUserAddress(1, address);

      expect(result.addressJson).toBe(JSON.stringify(address));
    });
  });

  describe('deleteUser', () => {
    it('должен удалить пользователя', async () => {
      const mockUser = { id: 1, username: 'testuser' };
      (prisma.user.delete as jest.Mock).mockResolvedValue(mockUser);

      const result = await authService.deleteUser(1);

      expect(result).toEqual(mockUser);
    });
  });

  describe('getAllUsers', () => {
    it('должен вернуть всех пользователей с пагинацией', async () => {
      const mockUsers = [
        { id: 1, username: 'user1' },
        { id: 2, username: 'user2' },
      ];

      (prisma.user.findMany as jest.Mock).mockResolvedValue(mockUsers);

      const result = await authService.getAllUsers(1, 10);

      expect(result).toEqual(mockUsers);
      expect(prisma.user.findMany).toHaveBeenCalledWith({
        skip: 0,
        take: 10,
        orderBy: { registeredAt: 'desc' },
      });
    });
  });

  describe('getUsersByRole', () => {
    it('должен вернуть пользователей по роли', async () => {
      const mockUsers = [
        { id: 1, username: 'seller1', role: 'Seller' },
        { id: 2, username: 'seller2', role: 'Seller' },
      ];

      (prisma.user.findMany as jest.Mock).mockResolvedValue(mockUsers);

      const result = await authService.getUsersByRole('Seller');

      expect(result).toEqual(mockUsers);
      expect(prisma.user.findMany).toHaveBeenCalledWith({
        where: { role: 'Seller' },
        orderBy: { registeredAt: 'desc' },
      });
    });
  });
});