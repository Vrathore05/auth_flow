/**
 * Common Constants
 *
 * @package                
 * @subpackage             Common Constants
 * @category               Constants
 * @ShortDescription       This is responsible for common constants
 */

const commonConstants = {
    STORAGE_PATH: "./uploads/",
    DB_DATE_FORMAT: "YYYY-MM-DD HH:mm:ss", // Used in dateTime library
    EMAIL_TEMPLATE_URL: process.env.EMAIL_TEMPLATES || "./src/emails/", // Dynamic email templates path
    PASSWORD_SALT_ROUNDS: 10, // Ensure secure handling
    SIGNUP_TYPE: {
        NORMAL: 'normal',
        SOCIAL: 'social'
    },
    SOCIAL_PROVIDER: {
        GOOGLE: 'google',
        APPLE: 'apple'
    },
    TOKEN_TYPE: {
        ACCESS: 'access',
        REFRESH: 'refresh'
    },
    OTP: {
        MAX_VERIFY_ATTEMPTS: 5,
        RESEND_COOLDOWN_SECONDS: 60
    },
    STATUS: {
        INACTIVE: 0,
        ACTIVE: 1,
        DELETED: 1,
        NOT_DELETED: 0,
        YES: 1,
        NO: 0,
        STRING_TRUE: "true",
        STRING_FALSE: "false"
    },
    DEVICE_TYPE: {
        ANDROID: 'android',
        IOS: 'ios',
        WEBSITE: 'web',
    },
    IMAGE: {
        MAX_SIZE: 10485760, // 10MB
        EXTENSIONS: [".jpg", ".jpeg", ".gif", ".png", ".eps", ".raw", ".bmp", ".tiff", ".webp", ".blob"],
        COMPRESS_SIZE: 75,
        OBJECT_NAMES: ["user_image", "gallery_img", "cover_image", "profile_image"]
    },
    UPLOAD: {
        MAX_LIMIT: 5,
    },
    SOCIAL_TYPE: {
        GOOGLE: 1,
        FACEBOOK: 2,
        APPLE: 3
    },
    ENCRYPTION: {
        ALGORITHM: 'aes-256-cbc',
        SECRET_KEY: 'encryption-secret-key'
    },
    STRIPE: {
        PUBLISHABLE_KEY: process.env.STRIPE_PUBLISHABLE_KEY,
        SECRET_KEY: process.env.STRIPE_SECRET_KEY
    },
    JWT_SECRET_KEY: process.env.JWT_SECRET_KEY,
    API_KEYS: process.env.API_KEY,
    CRYPTO_SECRET_KEY: process.env.CRYPTO_SECRET_KEY,
    HEX: process.env.HEX,
    OTP_TYPE: {
        EMAIL: 'email',
        PHONE: 'phone'
    },
    STATIC_OTP_CODE: process.env.STATIC_OTP_CODE || '123456',
    VERIFICATION_STEPS: {
        SIGNUP: 'signUp',
        FORGOT_PASSWORD: 'forgotPassword',
        LOGIN: 'login'
    }
};
export default commonConstants;