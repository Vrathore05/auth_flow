import jwt from "jsonwebtoken";
import commonConstants from "~/constants/commonConstants";

class JwtAuthSecurity {

    /**
     * generate jwt token 
     *
     * @param {object} user  param
     * @returns {string} jwt token
     */
    async generateJwtToken(user, isRefreshToken = false) {
        try {
            const expiresIn = isRefreshToken
                ? process.env.JWT_REFRESH_TOKEN_EXPIRE_TIME
                : process.env.JWT_EXPIRE_TIME;

            const secretKey = isRefreshToken
                ? (process.env.JWT_REFRESH_SECRET_KEY || process.env.JWT_SECRET_KEY)
                : process.env.JWT_SECRET_KEY;

            if (!secretKey) {
                return {
                    status: false,
                    error: new Error('JWT secret key not set in cache')
                };
            }

            if (!expiresIn) {
                return {
                    status: false,
                    error: new Error('JWT expire time not set in environment')
                };
            }

            const userKeys = JSON.parse(JSON.stringify(user));

            const token = jwt.sign(userKeys, secretKey, {
                expiresIn,
            });

            return token;
        } catch (error) {
            console.error('Error generating JWT token:', error);
            return {
                status: false,
                error: error
            };
        }
    }

    /**
     * Verify JWT token (access or refresh).
     * @param {string} token
     * @param {boolean} isRefreshToken
     * @returns {Promise<object|false>}
     */
    async verifyJwtToken(token, isRefreshToken = false) {
        try {
            const secretKey = isRefreshToken
                ? (process.env.JWT_REFRESH_SECRET_KEY || process.env.JWT_SECRET_KEY)
                : process.env.JWT_SECRET_KEY;

            return jwt.verify(token, secretKey);
        } catch (error) {
            return false;
        }
    }
}

module.exports = JwtAuthSecurity;