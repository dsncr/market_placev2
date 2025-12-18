import { PrismaClient } from '@prisma/client';
import * as orderService from '../src/order.ts';
import * as authService from '../src/auth.ts';

const prisma = new PrismaClient();

describe('Order Service - Complete Test', () => {
  beforeAll(async () => {
    await prisma.order.deleteMany({});
    await prisma.user.deleteMany({});
  });

  afterAll(async () => {
    await prisma.order.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.$disconnect();
  });

  test('Test all order functions', async () => {
    const t = Date.now();
    
    const customer = await authService.createUser(
      `customer${t}@test.com`,
      `customer${t}`,
      'password'
    );
    
    const customer2 = await authService.createUser(
      `customer2${t}@test.com`,
      `customer2${t}`,
      'password'
    );

    const order1 = await orderService.createOrder({
      customerId: customer.id,
      totalAmount: 150.75,
      status: 'Processing'
    });
    expect(order1.totalAmount).toBe(150.75);
    expect(order1.status).toBe('Processing');
    expect(order1.customerId).toBe(customer.id);
    expect(order1.orderNumber).toContain('ORD-');

    await orderService.createOrder({
      customerId: customer.id,
      totalAmount: 99.99,
      orderNumber: `CUSTOM-${t}`
    });

    const foundOrder = await orderService.getOrderById(order1.id);
    expect(foundOrder?.id).toBe(order1.id);
    expect(foundOrder?.customerId).toBe(customer.id);

    const updatedOrder = await orderService.updateOrderStatus(order1.id, 'Shipped');
    expect(updatedOrder.status).toBe('Shipped');
    expect(updatedOrder.updatedAt.getTime()).toBeGreaterThan(order1.updatedAt.getTime());

    const userOrders = await orderService.getUserOrders(customer.id);
    expect(userOrders.length).toBe(2);
    expect(userOrders.every(o => o.customerId === customer.id)).toBe(true);

    const shippedOrders = await orderService.getOrdersByStatus('Shipped');
    expect(shippedOrders.length).toBe(1);

    await orderService.createOrder({
      customerId: customer2.id,
      totalAmount: 200.50,
      status: 'Pending'
    });

    const allOrders = await orderService.getAllOrders();
    expect(allOrders.length).toBe(3);

    const pendingOrders = await orderService.getOrdersByStatus('Pending');
    expect(pendingOrders.length).toBe(2);

    await orderService.deleteOrder(order1.id);
    const deletedOrder = await orderService.getOrderById(order1.id);
    expect(deletedOrder).toBeNull();

    const remainingOrders = await orderService.getAllOrders();
    expect(remainingOrders.length).toBe(2);
  });

  test('Test error handling', async () => {
    const t = Date.now();

    await expect(
      orderService.createOrder({
        customerId: 99999,
        totalAmount: 100
      })
    ).rejects.toThrow('Покупатель не найден.');

    await expect(
      orderService.updateOrderStatus(99999, 'Shipped')
    ).rejects.toThrow('Заказ не найден.');

    await expect(
      orderService.deleteOrder(99999)
    ).rejects.toThrow('Заказ не найден.');

    const newUser = await authService.createUser(
      `new${t}@test.com`,
      `new${t}`,
      'password'
    );
    const emptyOrders = await orderService.getUserOrders(newUser.id);
    expect(emptyOrders).toEqual([]);

    const nonExistentStatus = await orderService.getOrdersByStatus('NonExistent');
    expect(nonExistentStatus).toEqual([]);
  });
});