const {
  authenticateUser,
  getUserFromTokenPayload,
} = require("../services/authService");

const loginHandler = async (req, res, next) => {
  try {
    const { username, password } = req.body || {};

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "username and password are required",
        errors: [],
      });
    }

    const auth = await authenticateUser(username, password);

    if (!auth) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: auth,
    });
  } catch (error) {
    return next(error);
  }
};

const meHandler = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      message: "Authenticated user fetched successfully",
      data: getUserFromTokenPayload(req.user),
    });
  } catch (error) {
    return next(error);
  }
};

const logoutHandler = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      message: "Logout successful",
      data: {},
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  loginHandler,
  meHandler,
  logoutHandler,
};
