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
            /* Get JWT expiration time from the environment variable */
            const expiresIn = isRefreshToken
                ? process.env.JWT_REFRESH_TOKEN_EXPIRE_TIME
                : process.env.JWT_EXPIRE_TIME;
                
           /* Get JWT secret key from the environment variable */
            const secretKey = process.env.JWT_SECRET_KEY;

            if (!secretKey) {
                return {
                    status: false,
                    error: new Error('JWT secret key not set in cache')
                };
            }

            /* Clone user data */
            const userKeys = JSON.parse(JSON.stringify(user));

            /* Generate JWT token */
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
}

module.exports = JwtAuthSecurity;