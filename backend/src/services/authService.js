const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const properties = require("../config/properties");

const toAuthUserDto = (user) => ({
  username: user.username,
  fullName: user.fullName,
  role: user.role,
});

const findUserByUsername = (username) =>
  properties.auth.demoUsers.find(
    (item) => item.username.toLowerCase() === String(username || "").toLowerCase(),
  );

const authenticateUser = async (username, password) => {
  const user = findUserByUsername(username);

  if (!user) {
    return null;
  }

  const matches = await bcrypt.compare(String(password || ""), user.passwordHash);

  if (!matches) {
    return null;
  }

  const tokenPayload = {
    username: user.username,
    role: user.role,
    fullName: user.fullName,
  };

  const accessToken = jwt.sign(tokenPayload, properties.auth.jwtSecret, {
    expiresIn: properties.auth.tokenExpiresIn,
  });

  return {
    accessToken,
    user: toAuthUserDto(user),
  };
};

const getUserFromTokenPayload = (payload) => ({
  username: payload.username,
  fullName: payload.fullName,
  role: payload.role,
});

module.exports = {
  authenticateUser,
  getUserFromTokenPayload,
};
