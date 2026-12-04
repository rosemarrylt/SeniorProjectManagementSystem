
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const mongoose = require("mongoose");
const User = require("../models/User");

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const isDemoModeEnabled = () =>
  process.env.NODE_ENV !== "production" &&
  process.env.DEMO_MODE === "true";

const isTestGoogleLoginEnabled = () =>
  process.env.NODE_ENV !== "production" &&
  process.env.TEST_GOOGLE_LOGIN_ENABLED === "true";

const createToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    { userId: user._id.toString() },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
};

const formatUser = (user) => ({
  id: user._id,
  studentId: user.studentId,
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  role: user.role,
  roles:
    Array.isArray(user.roles) && user.roles.length
      ? user.roles
      : [user.role].filter(Boolean),
  department: user.department,
  year: user.year,
  academicYear: user.academicYear ?? null,
  semester: user.semester ?? null,
  accountType: user.accountType || "university",
  isDemo: Boolean(user.isDemo),
});

const googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        success: false,
        message: "ไม่พบ Google ID Token",
      });
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(500).json({
        success: false,
        message: "Google OAuth is not configured",
      });
    }

    // Verify Google ID Token
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload?.email || payload.email_verified !== true) {
      return res.status(401).json({
        success: false,
        message: "บัญชี Google ยังไม่ได้ยืนยันอีเมล",
      });
    }

    const email = payload.email.toLowerCase().trim();
    const isUniversityEmail = email.endsWith("@lamduan.mfu.ac.th");
    const testLoginEnabled = isTestGoogleLoginEnabled();

    let user = null;

    if (isUniversityEmail) {
      // University accounts
      // Test accounts with MFU emails are permitted only in development
      const allowedAccountTypes = [
        { accountType: "university" },
        { accountType: { $exists: false } },
      ];

      if (testLoginEnabled) {
        allowedAccountTypes.push({
          accountType: "test",
        });
      }

      user = await User.findOne({
        email,
        $or: allowedAccountTypes,
        isDemo: { $ne: true },
        isActive: true,
      });
    } else if (email.endsWith("@gmail.com")) {
      // Personal Gmail accounts are allowed only
      // when explicitly registered as test accounts
      if (!testLoginEnabled) {
        return res.status(403).json({
          success: false,
          message:
            "กรุณาใช้บัญชีมหาวิทยาลัย หรือบัญชี Gmail ทดสอบที่ได้รับอนุญาต",
        });
      }

      user = await User.findOne({
        email,
        accountType: "test",
        isDemo: { $ne: true },
        isActive: true,
      });
    } else {
      return res.status(403).json({
        success: false,
        message:
          "กรุณาใช้บัญชีมหาวิทยาลัย หรือบัญชี Gmail ทดสอบที่ได้รับอนุญาต",
      });
    }

    // Account not found or not authorized
    if (!user) {
      return res.status(403).json({
        success: false,
        message:
          "บัญชีนี้ยังไม่ได้รับอนุญาตให้เข้าใช้งาน กรุณาตรวจสอบบัญชีทดสอบกับ Admin",
      });
    }

    // Successful login
    return res.status(200).json({
      success: true,
      message: "Login successful",
      token: createToken(user),
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Google login error:", error);

    return res.status(401).json({
      success: false,
      message:
        "ไม่สามารถเข้าสู่ระบบด้วย Google ได้ กรุณาลองใหม่",
    });
  }
};

const getDemoAccounts = async (req, res) => {
  try {
    if (!isDemoModeEnabled()) {
      return res.status(403).json({
        success: false,
        message: "Demo mode is disabled",
      });
    }

    const users = await User.find({
      isActive: true,
      isDemo: true,
      accountType: "mock",
    })
      .select(
        "_id studentId firstName lastName role roles department year academicYear semester"
      )
      .sort({ role: 1, firstName: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      users: users.map((u) => ({
        id: u._id.toString(),
        studentId: u.studentId,
        firstName: u.firstName,
        lastName: u.lastName,
        role: u.role,
        roles:
          Array.isArray(u.roles) && u.roles.length
            ? u.roles
            : [u.role].filter(Boolean),
        department: u.department,
        year: u.year,
        academicYear: u.academicYear ?? null,
        semester: u.semester ?? null,
      })),
    });
  } catch (error) {
    console.error("Get demo accounts error:", error);

    return res.status(500).json({
      success: false,
      message: "ไม่สามารถโหลดบัญชีสำหรับ Demo ได้",
    });
  }
};

const demoLogin = async (req, res) => {
  try {
    if (!isDemoModeEnabled()) {
      return res.status(403).json({
        success: false,
        message: "Demo mode is disabled",
      });
    }

    const { userId } = req.body;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "กรุณาเลือกบัญชีทดสอบที่ถูกต้อง",
      });
    }

    const user = await User.findOne({
      _id: userId,
      isActive: true,
      isDemo: true,
      accountType: "mock",
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบบัญชีทดสอบหรือบัญชีถูกระงับ",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Demo login successful",
      token: createToken(user),
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Demo login error:", error);

    return res.status(500).json({
      success: false,
      message: "ไม่สามารถเข้าสู่ระบบ Demo ได้",
    });
  }
};

// Legacy development login is intentionally disabled
const devLogin = async (req, res) => {
  return res.status(410).json({
    success: false,
    message:
      "Development login has been retired. Use the seeded Demo accounts.",
  });
};

const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: formatUser(req.user),
    });
  } catch (error) {
    console.error("Get current user error:", error);

    return res.status(500).json({
      success: false,
      message: "ไม่สามารถดึงข้อมูลผู้ใช้ได้",
    });
  }
};

module.exports = {
  googleLogin,
  getDemoAccounts,
  demoLogin,
  devLogin,
  getMe,
};
