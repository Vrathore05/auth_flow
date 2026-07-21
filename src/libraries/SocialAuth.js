import { OAuth2Client } from 'google-auth-library';
import appleSignin from 'apple-signin-auth';
import commonConstants from '~/constants/commonConstants';

class SocialAuth {

    constructor() {
        this.googleClient = process.env.GOOGLE_CLIENT_ID
            ? new OAuth2Client(process.env.GOOGLE_CLIENT_ID)
            : null;
    }

    /**
     * Verify a social identity token and return normalized profile data.
     * @param {string} socialType - google | apple
     * @param {string} idToken
     * @returns {Promise<{status: boolean, profile?: object, error?: string}>}
     */
    async verifyIdentityToken(socialType, idToken) {
        if (!idToken || typeof idToken !== 'string') {
            return { status: false, error: 'INVALID_SOCIAL_TOKEN' };
        }

        if (socialType === commonConstants.SOCIAL_PROVIDER.GOOGLE) {
            return this.verifyGoogleToken(idToken);
        }

        if (socialType === commonConstants.SOCIAL_PROVIDER.APPLE) {
            return this.verifyAppleToken(idToken);
        }

        return { status: false, error: 'INVALID_SOCIAL_TYPE' };
    }

    async verifyGoogleToken(idToken) {
        if (!this.googleClient || !process.env.GOOGLE_CLIENT_ID) {
            return { status: false, error: 'GOOGLE_AUTH_NOT_CONFIGURED' };
        }

        try {
            const ticket = await this.googleClient.verifyIdToken({
                idToken,
                audience: process.env.GOOGLE_CLIENT_ID
            });
            const payload = ticket.getPayload();

            if (!payload?.sub) {
                return { status: false, error: 'INVALID_SOCIAL_TOKEN' };
            }

            return {
                status: true,
                profile: {
                    socialId: payload.sub,
                    email: payload.email ? payload.email.toLowerCase() : null,
                    emailVerified: payload.email_verified === true,
                    firstName: payload.given_name || null,
                    lastName: payload.family_name || null
                }
            };
        } catch (error) {
            return { status: false, error: 'INVALID_SOCIAL_TOKEN' };
        }
    }

    async verifyAppleToken(idToken) {
        if (!process.env.APPLE_CLIENT_ID) {
            return { status: false, error: 'APPLE_AUTH_NOT_CONFIGURED' };
        }

        try {
            const payload = await appleSignin.verifyIdToken(idToken, {
                audience: process.env.APPLE_CLIENT_ID,
                ignoreExpiration: false
            });

            if (!payload?.sub) {
                return { status: false, error: 'INVALID_SOCIAL_TOKEN' };
            }

            return {
                status: true,
                profile: {
                    socialId: payload.sub,
                    email: payload.email ? payload.email.toLowerCase() : null,
                    emailVerified: payload.email_verified === 'true' || payload.email_verified === true,
                    firstName: null,
                    lastName: null
                }
            };
        } catch (error) {
            return { status: false, error: 'INVALID_SOCIAL_TOKEN' };
        }
    }
}

module.exports = SocialAuth;
