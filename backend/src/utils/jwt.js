import jwt from 'jsonwebtoken';

/**
 * Signs an authentication JWT for the given user payload.
 * @param {{ userId: string, email: string }} payload
 * @param {string} secret
 * @param {string} expiresIn
 * @returns {string}
 */
export const signAuthToken = (payload, secret, expiresIn) =>
  jwt.sign({ sub: payload.userId, email: payload.email }, secret, {
    expiresIn,
  });

/**
 * Verifies an authentication JWT and returns decoded claims.
 * @param {string} token
 * @param {string} secret
 * @returns {jwt.JwtPayload | string}
 */
export const verifyAuthToken = (token, secret) => jwt.verify(token, secret);
