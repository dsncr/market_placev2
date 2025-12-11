import { PrismaClient } from '@prisma/client';
import * as orderService from '../src/order.ts';

const prisma = new PrismaClient();

jest.mock('@prisma/client', () => {
  const mockPrisma = {
    order: {
      create: jest.fn(),
      findUnique: jest.fn(),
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

describe('Order Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createOrder', () => {
    it('должен создать заказ с автоматическим номером', async () => {
      const mockOrder = {
        id: 1,
        orderNumber: 'ORD-123456789-123',
        customerId: 1,
        totalAmount: 99990,
        status: 'Pending',
        customer: {
          id: 1,
          username: 'customer1',
          email: 'customer@example.com',
        },
      };

      (prisma.order.create as jest.Mock).mockResolvedValue(mockOrder);

      const result = await orderService.createOrder({
        customerId: 1,
        totalAmount: 99990,
      });

      expect(result).toEqual(mockOrder);
      expect(result.orderNumber).toMatch(/^ORD-\d+-/);
    });

    it('должен создать заказ с кастомным номером', async () => {
      const mockOrder = {
        id: 1,
        orderNumber: 'CUSTOM-001',
        customerId: 1,
        totalAmount: 99990,
      };

      (prisma.order.create as jest.Mock).mockResolvedValue(mockOrder);

      const result = await orderService.createOrder({
        customerId: 1,
        totalAmount: 99990,
        orderNumber: 'CUSTOM-001',
      });

      expect(result.orderNumber).toBe('CUSTOM-001');
    });

    it('должен выбросить ошибку если покупатель не найден', async () => {
      const prismaError = {
        code: 'P2003',
        message: 'Foreign key constraint failed',
      };

      (prisma.order.create as jest.Mock).mockRejectedValue(prismaError);

      await expect(
        orderService.createOrder({
          customerId: 999,
          totalAmount: 99990,
        })
      ).rejects.toThrow('Покупатель не найден.');
    });
  });

  describe('getOrderById', () => {
    it('должен вернуть заказ по ID', async () => {
      const mockOrder = {
        id: 1,
        orderNumber: 'ORD-001',
        customer: {
          id: 1,
          username: 'customer1',
        },
      };

      (prisma.order.findUnique as jest.Mock).mockResolvedValue(mockOrder);

      const result = await orderService.getOrderById(1);

      expect(result).toEqual(mockOrder);
    });
  });

  describe('updateOrderStatus', () => {
    it('должен обновить статус заказа', async () => {
      const mockOrder = {
        id: 1,
        status: 'Shipped',
        updatedAt: new Date(),
      };

      (prisma.order.update as jest.Mock).mockResolvedValue(mockOrder);

      const result = await orderService.updateOrderStatus(1, 'Shipped');

      expect(result.status).toBe('Shipped');
      expect(prisma.order.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          status: 'Shipped',
          updatedAt: expect.any(Date),
        },
      });
    });

    it('должен выбросить ошибку если заказ не найден', async () => {
      const prismaError = {
        code: 'P2025',
        message: 'Record not found',
      };

      (prisma.order.update as jest.Mock).mockRejectedValue(prismaError);

      await expect(
        orderService.updateOrderStatus(999, 'Shipped')
      ).rejects.toThrow('Заказ не найден.');
    });
  });

  describe('getAllOrders', () => {
    it('должен вернуть все заказы', async () => {
      const mockOrders = [
        { id: 1, orderNumber: 'ORD-001', totalAmount: 99990 },
        { id: 2, orderNumber: 'ORD-002', totalAmount: 49990 },
      ];

      (prisma.order.findMany as jest.Mock).mockResolvedValue(mockOrders);

      const result = await orderService.getAllOrders();

      expect(result).toEqual(mockOrders);
      expect(prisma.order.findMany).toHaveBeenCalledWith({
        orderBy: { createdAt: 'desc' },
        include: {
          customer: {
            select: {
              id: true,
              username: true,
            },
          },
        },
      });
    });
  });

  describe('getUserOrders', () => {
    it('должен вернуть заказы пользователя', async () => {
      const mockOrders = [
        { id: 1, orderNumber: 'ORD-001', customerId: 1 },
        { id: 2, orderNumber: 'ORD-002', customerId: 1 },
      ];

      (prisma.order.findMany as jest.Mock).mockResolvedValue(mockOrders);

      const result = await orderService.getUserOrders(1);

      expect(result).toEqual(mockOrders);
      expect(prisma.order.findMany).toHaveBeenCalledWith({
        where: { customerId: 1 },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('getOrdersByStatus', () => {
    it('должен вернуть заказы по статусу', async () => {
      const mockOrders = [
        { id: 1, orderNumber: 'ORD-001', status: 'Pending' },
        { id: 2, orderNumber: 'ORD-002', status: 'Pending' },
      ];

      (prisma.order.findMany as jest.Mock).mockResolvedValue(mockOrders);

      const result = await orderService.getOrdersByStatus('Pending');

      expect(result).toEqual(mockOrders);
      expect(prisma.order.findMany).toHaveBeenCalledWith({
        where: { status: 'Pending' },
        orderBy: { createdAt: 'desc' },
        include: {
          customer: {
            select: {
              id: true,
              username: true,
            },
          },
        },
      });
    });
  });
});