const express = require("express");
const { listUsers, createUser, updateUser, USER_ROLES } = require("../services/authService");
const {
  requireAuth,
  canSeeAdminSection,
  canManageUsers,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth);

// Admin and programme operator can see the list. Viewer cannot.
router.get("/", canSeeAdminSection, async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      message: "Users fetched successfully",
      data: { users: await listUsers(), roles: USER_ROLES },
    });
  } catch (error) {
    return next(error);
  }
});

// Only admin can create users and assign roles.
router.post("/", canManageUsers, async (req, res, next) => {
  try {
    const user = await createUser(req.body || {}, req.user.username);
    return res.status(201).json({ success: true, message: "User created successfully", data: user });
  } catch (error) {
    return next(error);
  }
});

router.patch("/:userId", canManageUsers, async (req, res, next) => {
  try {
    const user = await updateUser(req.params.userId, req.body || {}, req.user.username);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found", errors: [] });
    }
    return res.status(200).json({ success: true, message: "User updated successfully", data: user });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
