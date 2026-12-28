// Nile E-Commerce Platform - Authentication Integration Tests
// Tests the complete authentication workflow

describe('Nile Auth Integration', () => {
  let apiBase = 'http://localhost:5000';

  beforeAll(() => {
    // Setup - connect to test database, etc.
  });

  describe('Complete Signup Flow', () => {
    it('should complete signup with valid data and redirect to login', async () => {
      const res = await fetch(`${apiBase}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fName: 'Test',
          lName: 'User',
          email: 'test@example.com',
          password: 'password123'
        })
      });
      const data = await res.json();
      assert.ok(data.success, 'Signup should succeed');
      assert.ok(data.message.includes('created'), 'Should show success message');
    });

    it('should fail with existing email', async () => {
      const res = await fetch(`${apiBase}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fName: 'Test',
          lName: 'User',
          email: 'test@example.com',
          password: 'password123'
        })
      });
      const data = await res.json();
      assert.ok(!data.success, 'Signup should fail with existing email');
      assert.ok(data.message.includes('already'), 'Should show duplicate email message');
    });
  });

  describe('Complete Login Flow', () => {
    it('should login with correct credentials', async () => {
      // First, create a user
      await fetch(`${apiBase}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fName: 'Test',
          lName: 'User',
          email: 'test2@example.com',
          password: 'password123'
        })
      });

      // Then login
      const res = await fetch(`${apiBase}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test2@example.com',
          password: 'password123'
        })
      });
      const data = await res.json();
      assert.ok(data.success, 'Login should succeed');
      assert.ok(data.jwtToken, 'Should return JWT token');
      assert.ok(data.user, 'Should return user data');
      assert.strictEqual(data.user.email, 'test2@example.com', 'Should return correct user');
    });

    it('should fail with incorrect password', async () => {
      const res = await fetch(`${apiBase}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test2@example.com',
          password: 'wrongpassword'
        })
      });
      const data = await res.json();
      assert.ok(!data.success, 'Login should fail with wrong password');
      assert.ok(data.message.includes('invalid'), 'Should show invalid credentials message');
    });
  });

  describe('Password Recovery Flow', () => {
    it('should initiate password reset', async () => {
      const res = await fetch(`${apiBase}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'test2@example.com' })
      });
      const data = await res.json();
      assert.ok(data.success, 'Forgot password should succeed');
      assert.ok(data.message.includes('sent'), 'Should show code sent message');
    });

    it('should not reveal nonexistent email', async () => {
      const res = await fetch(`${apiBase}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'nonexistent@example.com' })
      });
      const data = await res.json();
      assert.ok(data.success, 'Should still show success to prevent enumeration');
      assert.ok(!data.message.includes('not found'), 'Should not reveal if email exists');
    });
  });
});