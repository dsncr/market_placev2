import { PrismaClient } from '@prisma/client';
import * as authService from '../src/auth.ts';

const prisma = new PrismaClient();

describe('Auth Service - Complete Test', () => {
  beforeAll(async () => {
    await prisma.user.deleteMany({});
  });

  afterAll(async () => {
    await prisma.user.deleteMany({});
    await prisma.$disconnect();
  });

  test('Test all user functions', async () => {
    const t = Date.now();
    
    const user = await authService.createUser(
      `user${t}@test.com`,
      `username${t}`,
      'password123'
    );
    expect(user.email).toBe(`user${t}@test.com`);
    expect(user.role).toBe('Customer');

    const foundUser = await authService.getUserById(user.id);
    expect(foundUser?.username).toBe(`username${t}`);
    expect(foundUser?.id).toBe(user.id);

    const byEmail = await authService.getUserByEmail(`user${t}@test.com`);
    expect(byEmail?.id).toBe(user.id);

    const updatedUser = await authService.updateUser(user.id, {
      username: `updated${t}`,
      phoneNumber: '+1234567890'
    });
    expect(updatedUser.username).toBe(`updated${t}`);
    expect(updatedUser.phoneNumber).toBe('+1234567890');

    const address = { city: 'Moscow', street: 'Lenina 1' };
    const userWithAddress = await authService.updateUserAddress(user.id, address);
    expect(userWithAddress.addressJson).toBe(JSON.stringify(address));

    const seller = await authService.createUser(
      `seller${t}@test.com`,
      `seller${t}`,
      'pass456',
      'Seller'
    );
    console.log(seller.role)

    const sellers = await authService.getUsersByRole('Seller');
    expect(sellers.length).toBe(1);
    expect(sellers[0].email).toBe(`seller${t}@test.com`);

    const allUsers = await authService.getAllUsers();
    expect(allUsers.length).toBe(2);

 
    expect(allUsers[0].registeredAt.getTime()).toBeGreaterThanOrEqual(allUsers[1].registeredAt.getTime());

    await authService.deleteUser(user.id);
    const deletedUser = await authService.getUserById(user.id);
    expect(deletedUser).toBeNull();
  });

  test('Test error handling', async () => {
    const t = Date.now();
    const user = await authService.createUser(
      `error${t}@test.com`,
      `erroruser${t}`,
      'pass'
    );
    console.log(user.id)
    
    await expect(
      authService.updateUser(99999, { username: 'test' })
    ).rejects.toThrow('Пользователь не найден.');

    await expect(
      authService.deleteUser(99999)
    ).rejects.toThrow('Пользователь не найден.');

    await expect(
      authService.updateUserAddress(99999, {})
    ).rejects.toThrow('Пользователь не найден.');

    const notFound = await authService.getUserById(99999);
    expect(notFound).toBeNull();

    const notFoundByEmail = await authService.getUserByEmail('nonexistent@test.com');
    expect(notFoundByEmail).toBeNull();

    const emptyRole = await authService.getUsersByRole('NonExistentRole');
    expect(emptyRole).toEqual([]);
  });

  test('Test duplicate handling', async () => {
    const t = Date.now();
    
    await authService.createUser(
      `dup${t}@test.com`,
      `dupuser${t}`,
      'pass'
    );

    try {
      await authService.createUser(
        `dup${t}@test.com`,  
        `dupuser${t}`,       
        'pass2'
      );
      expect(true).toBe(false); 
    } catch (error: any) {
      expect(error.message).toContain('уже существуют');
    }
  });
});