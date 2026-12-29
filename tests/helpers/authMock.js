
import { jest } from "@jest/globals";

export const mockVerifyIdToken = jest.fn();

export const setupAuthMock = () => {
  mockVerifyIdToken.mockResolvedValue({
    uid: "test-user-123",
    email: "testuser@example.com",
    name: "Test User"
  });
};

export const resetAuthMock = () => {
  mockVerifyIdToken.mockReset();
};

export const mockFirebaseAuth = {
  verifyIdToken: mockVerifyIdToken
};
