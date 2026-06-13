/**
 * @file auth.service.test.ts
 * @description Production-grade unit tests for AuthService
 * Covers: registration, login, edge cases, security, and DB failure scenarios
 */

import { authService } from "../services/auth.service";
import { prisma } from "../prisma/client";
import { hashPassword, comparePassword } from "../utils/password";
import { generateAccessToken, generateRefreshToken } from "../utils/jwt";

// ── Mocks ────────────────────────────────────────────────────────────────────

jest.mock("../prisma/client", () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
    },
  },
}));

jest.mock("../utils/password", () => ({
  hashPassword: jest.fn(),
  comparePassword: jest.fn(),
}));

jest.mock("../utils/jwt", () => ({
  generateAccessToken: jest.fn(),
  generateRefreshToken: jest.fn(),
}));

// ── Typed helpers ─────────────────────────────────────────────────────────────

const mockFindUnique = prisma.user.findUnique as jest.Mock;
const mockFindFirst = prisma.user.findFirst as jest.Mock;
const mockCreate = prisma.user.create as jest.Mock;
const mockHashPassword = hashPassword as jest.Mock;
const mockComparePassword = comparePassword as jest.Mock;
const mockGenerateAccessToken = generateAccessToken as jest.Mock;
const mockGenerateRefreshToken = generateRefreshToken as jest.Mock;

// ── Fixtures ──────────────────────────────────────────────────────────────────

const mockDate = new Date("2024-01-01T00:00:00.000Z");

const baseUser = {
  id: "cuid_user_123",
  fullName: "John Doe",
  email: "john@example.com",
  phone: "+2348012345678",
  passwordHash: "hashed_$2b$10$secure_hash",
  role: "CUSTOMER",
  isActive: true,
  createdAt: mockDate,
  updatedAt: mockDate,
};

const { passwordHash: _hash, ...userWithoutPassword } = baseUser;

const MOCK_ACCESS_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.access_token";
const MOCK_REFRESH_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.refresh_token";

// ══════════════════════════════════════════════════════════════════════════════
// REGISTER
// Note: register() only returns accessToken (no refreshToken by design)
// ══════════════════════════════════════════════════════════════════════════════

describe("AuthService.register", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHashPassword.mockResolvedValue("hashed_$2b$10$secure_hash");
    mockGenerateAccessToken.mockReturnValue(MOCK_ACCESS_TOKEN);
    mockFindUnique.mockResolvedValue(null);
    mockCreate.mockResolvedValue(baseUser);
  });

  // ── Input Validation ────────────────────────────────────────────────────────

  describe("input validation", () => {
    it("throws if neither email nor phone is provided", async () => {
      await expect(
        authService.register({ fullName: "John Doe", password: "P@ssw0rd!" })
      ).rejects.toThrow("Either email or phone is required");
    });

    it("throws if email is empty string and phone is undefined", async () => {
      await expect(
        authService.register({ fullName: "John Doe", email: "", password: "P@ssw0rd!" })
      ).rejects.toThrow("Either email or phone is required");
    });

    it("throws if phone is empty string and email is undefined", async () => {
      await expect(
        authService.register({ fullName: "John Doe", phone: "", password: "P@ssw0rd!" })
      ).rejects.toThrow("Either email or phone is required");
    });

    it("succeeds with email only", async () => {
      const result = await authService.register({
        fullName: "John Doe",
        email: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(result.accessToken).toBe(MOCK_ACCESS_TOKEN);
      expect(result.user.email).toBe("john@example.com");
    });

    it("succeeds with phone only", async () => {
      mockCreate.mockResolvedValue({ ...baseUser, email: null });
      const result = await authService.register({
        fullName: "John Doe",
        phone: "+2348012345678",
        password: "P@ssw0rd!",
      });
      expect(result.accessToken).toBe(MOCK_ACCESS_TOKEN);
    });

    it("succeeds with both email and phone", async () => {
      const result = await authService.register({
        fullName: "John Doe",
        email: "john@example.com",
        phone: "+2348012345678",
        password: "P@ssw0rd!",
      });
      expect(result.user).toBeDefined();
      expect(result.accessToken).toBe(MOCK_ACCESS_TOKEN);
    });

    it("passes undefined (not null) for missing email to prisma", async () => {
      await authService.register({
        fullName: "John Doe",
        phone: "+2348012345678",
        password: "P@ssw0rd!",
      });
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ email: undefined }),
        })
      );
    });

    it("passes undefined (not null) for missing phone to prisma", async () => {
      await authService.register({
        fullName: "John Doe",
        email: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ phone: undefined }),
        })
      );
    });
  });

  // ── Duplicate Detection ─────────────────────────────────────────────────────

  describe("duplicate detection", () => {
    it("throws if email is already registered", async () => {
      mockFindUnique.mockResolvedValueOnce(baseUser);
      await expect(
        authService.register({
          fullName: "John Doe",
          email: "john@example.com",
          password: "P@ssw0rd!",
        })
      ).rejects.toThrow("Email already in use");
    });

    it("throws if phone is already registered", async () => {
      mockFindUnique.mockResolvedValueOnce(null);
      mockFindUnique.mockResolvedValueOnce(baseUser);
      await expect(
        authService.register({
          fullName: "John Doe",
          email: "new@example.com",
          phone: "+2348012345678",
          password: "P@ssw0rd!",
        })
      ).rejects.toThrow("Phone already in use");
    });

    it("checks email uniqueness with correct where clause", async () => {
      await authService.register({
        fullName: "John Doe",
        email: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(mockFindUnique).toHaveBeenCalledWith({
        where: { email: "john@example.com" },
      });
    });

    it("checks phone uniqueness with correct where clause", async () => {
      await authService.register({
        fullName: "John Doe",
        phone: "+2348012345678",
        password: "P@ssw0rd!",
      });
      expect(mockFindUnique).toHaveBeenCalledWith({
        where: { phone: "+2348012345678" },
      });
    });

    it("does not check email when email is not provided", async () => {
      await authService.register({
        fullName: "John Doe",
        phone: "+2348012345678",
        password: "P@ssw0rd!",
      });
      expect(mockFindUnique).toHaveBeenCalledTimes(1);
      expect(mockFindUnique).not.toHaveBeenCalledWith({
        where: { email: expect.anything() },
      });
    });

    it("does not check phone when phone is not provided", async () => {
      await authService.register({
        fullName: "John Doe",
        email: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(mockFindUnique).toHaveBeenCalledTimes(1);
      expect(mockFindUnique).not.toHaveBeenCalledWith({
        where: { phone: expect.anything() },
      });
    });
  });

  // ── Password Security ───────────────────────────────────────────────────────

  describe("password security", () => {
    it("hashes the password before storing", async () => {
      await authService.register({
        fullName: "John Doe",
        email: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(mockHashPassword).toHaveBeenCalledWith("P@ssw0rd!");
      expect(mockHashPassword).toHaveBeenCalledTimes(1);
    });

    it("stores hashed password not plain text", async () => {
      await authService.register({
        fullName: "John Doe",
        email: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            passwordHash: "hashed_$2b$10$secure_hash",
          }),
        })
      );
    });

    it("never stores plain text password", async () => {
      await authService.register({
        fullName: "John Doe",
        email: "john@example.com",
        password: "P@ssw0rd!",
      });
      const createCall = mockCreate.mock.calls[0][0];
      expect(JSON.stringify(createCall)).not.toContain("P@ssw0rd!");
    });

    it("throws if hashing fails", async () => {
      mockHashPassword.mockRejectedValue(new Error("bcrypt failure"));
      await expect(
        authService.register({
          fullName: "John Doe",
          email: "john@example.com",
          password: "P@ssw0rd!",
        })
      ).rejects.toThrow("bcrypt failure");
    });

    it("does not create user if hashing fails", async () => {
      mockHashPassword.mockRejectedValue(new Error("bcrypt failure"));
      await authService
        .register({
          fullName: "John Doe",
          email: "john@example.com",
          password: "P@ssw0rd!",
        })
        .catch(() => {});
      expect(mockCreate).not.toHaveBeenCalled();
    });
  });

  // ── Response Shape ──────────────────────────────────────────────────────────

  describe("response shape", () => {
    it("returns an access token", async () => {
      const result = await authService.register({
        fullName: "John Doe",
        email: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(result.accessToken).toBe(MOCK_ACCESS_TOKEN);
    });

    it("NEVER returns passwordHash in the response", async () => {
      const result = await authService.register({
        fullName: "John Doe",
        email: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(result.user).not.toHaveProperty("passwordHash");
      expect(JSON.stringify(result)).not.toContain("passwordHash");
      expect(JSON.stringify(result)).not.toContain("hashed_");
    });

    it("returns correct user fields", async () => {
      const result = await authService.register({
        fullName: "John Doe",
        email: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(result.user).toMatchObject(userWithoutPassword);
    });

    it("calls generateAccessToken with correct userId", async () => {
      await authService.register({
        fullName: "John Doe",
        email: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(mockGenerateAccessToken).toHaveBeenCalledWith({ userId: "cuid_user_123" });
    });

    it("does not call generateRefreshToken on register", async () => {
      await authService.register({
        fullName: "John Doe",
        email: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(mockGenerateRefreshToken).not.toHaveBeenCalled();
    });

    it("returns user and token in response", async () => {
      const result = await authService.register({
        fullName: "John Doe",
        email: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(result).toHaveProperty("user");
      expect(result).toHaveProperty("accessToken");
      expect(result).toHaveProperty("refreshToken");
    });
  });

  // ── Database Failures ───────────────────────────────────────────────────────

  describe("database failures", () => {
    it("throws if prisma.user.create fails", async () => {
      mockCreate.mockRejectedValue(new Error("DB connection lost"));
      await expect(
        authService.register({
          fullName: "John Doe",
          email: "john@example.com",
          password: "P@ssw0rd!",
        })
      ).rejects.toThrow("DB connection lost");
    });

    it("throws if prisma.user.findUnique fails", async () => {
      mockFindUnique.mockRejectedValue(new Error("Query timeout"));
      await expect(
        authService.register({
          fullName: "John Doe",
          email: "john@example.com",
          password: "P@ssw0rd!",
        })
      ).rejects.toThrow("Query timeout");
    });

    it("does not create user if duplicate check fails", async () => {
      mockFindUnique.mockRejectedValue(new Error("DB error"));
      await authService
        .register({
          fullName: "John Doe",
          email: "john@example.com",
          password: "P@ssw0rd!",
        })
        .catch(() => {});
      expect(mockCreate).not.toHaveBeenCalled();
    });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// LOGIN
// Note: login() returns both accessToken and refreshToken
// ══════════════════════════════════════════════════════════════════════════════

describe("AuthService.login", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGenerateAccessToken.mockReturnValue(MOCK_ACCESS_TOKEN);
    mockGenerateRefreshToken.mockReturnValue(MOCK_REFRESH_TOKEN);
    mockComparePassword.mockResolvedValue(true);
    mockFindFirst.mockResolvedValue(baseUser);
  });

  // ── User Lookup ─────────────────────────────────────────────────────────────

  describe("user lookup", () => {
    it("finds user by email", async () => {
      await authService.login({ identifier: "john@example.com", password: "P@ssw0rd!" });
      expect(mockFindFirst).toHaveBeenCalledWith({
        where: {
          OR: [{ email: "john@example.com" }, { phone: "john@example.com" }],
        },
      });
    });

    it("finds user by phone number", async () => {
      await authService.login({ identifier: "+2348012345678", password: "P@ssw0rd!" });
      expect(mockFindFirst).toHaveBeenCalledWith({
        where: {
          OR: [{ email: "+2348012345678" }, { phone: "+2348012345678" }],
        },
      });
    });

    it("throws 'Invalid credentials' if user is not found", async () => {
      mockFindFirst.mockResolvedValue(null);
      await expect(
        authService.login({ identifier: "ghost@example.com", password: "P@ssw0rd!" })
      ).rejects.toThrow("Invalid credentials");
    });
  });

  // ── Password Validation ─────────────────────────────────────────────────────

  describe("password validation", () => {
    it("calls comparePassword with plain password and stored hash", async () => {
      await authService.login({ identifier: "john@example.com", password: "P@ssw0rd!" });
      expect(mockComparePassword).toHaveBeenCalledWith(
        "P@ssw0rd!",
        "hashed_$2b$10$secure_hash"
      );
    });

    it("throws 'Invalid credentials' if password is wrong", async () => {
      mockComparePassword.mockResolvedValue(false);
      await expect(
        authService.login({ identifier: "john@example.com", password: "wrong_password" })
      ).rejects.toThrow("Invalid credentials");
    });

    it("throws if comparePassword itself throws", async () => {
      mockComparePassword.mockRejectedValue(new Error("bcrypt error"));
      await expect(
        authService.login({ identifier: "john@example.com", password: "P@ssw0rd!" })
      ).rejects.toThrow("bcrypt error");
    });

    it("does not call comparePassword if user is not found", async () => {
      mockFindFirst.mockResolvedValue(null);
      await authService
        .login({ identifier: "ghost@example.com", password: "P@ssw0rd!" })
        .catch(() => {});
      expect(mockComparePassword).not.toHaveBeenCalled();
    });
  });

  // ── Security: User Enumeration Prevention ───────────────────────────────────

  describe("security — user enumeration prevention", () => {
    it("returns same error for unknown user and wrong password", async () => {
      mockFindFirst.mockResolvedValue(null);
      const unknownUserError = await authService
        .login({ identifier: "ghost@example.com", password: "P@ssw0rd!" })
        .catch((e: Error) => e.message);

      mockFindFirst.mockResolvedValue(baseUser);
      mockComparePassword.mockResolvedValue(false);
      const wrongPasswordError = await authService
        .login({ identifier: "john@example.com", password: "wrong" })
        .catch((e: Error) => e.message);

      expect(unknownUserError).toBe(wrongPasswordError);
      expect(unknownUserError).toBe("Invalid credentials");
    });

    it("error message does not reveal whether user exists", async () => {
      mockFindFirst.mockResolvedValue(null);
      const error = await authService
        .login({ identifier: "john@example.com", password: "P@ssw0rd!" })
        .catch((e: Error) => e.message);

      expect(error).not.toContain("User not found");
      expect(error).not.toContain("does not exist");
      expect(error).toBe("Invalid credentials");
    });
  });

  // ── Response Shape ──────────────────────────────────────────────────────────

  describe("response shape", () => {
    it("returns an access token on successful login", async () => {
      const result = await authService.login({
        identifier: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(result.accessToken).toBe(MOCK_ACCESS_TOKEN);
    });

    it("returns a refresh token on successful login", async () => {
      const result = await authService.login({
        identifier: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(result.refreshToken).toBe(MOCK_REFRESH_TOKEN);
    });

    it("access token and refresh token are different", async () => {
      const result = await authService.login({
        identifier: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(result.accessToken).not.toBe(result.refreshToken);
    });

    it("NEVER returns passwordHash in the response", async () => {
      const result = await authService.login({
        identifier: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(result.user).not.toHaveProperty("passwordHash");
      expect(JSON.stringify(result)).not.toContain("passwordHash");
      expect(JSON.stringify(result)).not.toContain("hashed_");
    });

    it("returns correct user fields", async () => {
      const result = await authService.login({
        identifier: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(result.user).toMatchObject(userWithoutPassword);
    });

    it("calls generateAccessToken with correct userId", async () => {
      await authService.login({
        identifier: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(mockGenerateAccessToken).toHaveBeenCalledWith({ userId: "cuid_user_123" });
    });

    it("calls generateRefreshToken with correct userId", async () => {
      await authService.login({
        identifier: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(mockGenerateRefreshToken).toHaveBeenCalledWith({ userId: "cuid_user_123" });
    });

    it("returns user, accessToken and refreshToken in response", async () => {
      const result = await authService.login({
        identifier: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(result).toHaveProperty("user");
      expect(result.accessToken).toBe("fake-access-token");
      expect(result.refreshToken).toBe("fake-refresh-token");
      expect(result).toHaveProperty("refreshToken");
    });

    it("does not return old single token field", async () => {
      const result = await authService.login({
        identifier: "john@example.com",
        password: "P@ssw0rd!",
      });
      expect(result).not.toHaveProperty("token");
    });
  });

  // ── Database Failures ───────────────────────────────────────────────────────

  describe("database failures", () => {
    it("throws if prisma.user.findFirst fails", async () => {
      mockFindFirst.mockRejectedValue(new Error("DB connection lost"));
      await expect(
        authService.login({ identifier: "john@example.com", password: "P@ssw0rd!" })
      ).rejects.toThrow("DB connection lost");
    });

    it("throws if access token generation fails", async () => {
      mockGenerateAccessToken.mockImplementation(() => {
        throw new Error("JWT signing failed");
      });
      await expect(
        authService.login({ identifier: "john@example.com", password: "P@ssw0rd!" })
      ).rejects.toThrow("JWT signing failed");
    });

    it("throws if refresh token generation fails", async () => {
      mockGenerateAccessToken.mockReturnValue(MOCK_ACCESS_TOKEN);
      mockGenerateRefreshToken.mockImplementation(() => {
        throw new Error("Refresh token signing failed");
      });
      await expect(
        authService.login({ identifier: "john@example.com", password: "P@ssw0rd!" })
      ).rejects.toThrow("Refresh token signing failed");
    });
  });
});