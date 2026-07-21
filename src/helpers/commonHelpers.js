var crypto = require('crypto');
const CryptoJS = require('crypto-js');
const { v4: uuidv4 } = require('uuid');
const QRCode = require('qrcode');
const generator = require('generate-password');
import Hashids from "hashids";
import jwt from "jsonwebtoken";
import commonConstants from "~/constants/commonConstants";
import folderConstants from "~/constants/folderConstants";
import responseCodeConstant from "~/constants/responseCodeConstant";
import JwtAuthSecurity from "~/libraries/JwtAuthSecurity";
import DateTimeUtil from "~/utils/DateTimeUtil";

const JwtAuthSecurityObj = new JwtAuthSecurity();
const dateTimeObj = new DateTimeUtil();

// get token expire time
async function getTokenExpireTime(token) {
    if (!token || typeof token !== 'string') {
        return false;
    }

    const tokenPayload = jwt.decode(token);

    if (!tokenPayload?.exp) {
        return false;
    }

    const expirationDate = new Date(tokenPayload.exp * 1000);

    if (Number.isNaN(expirationDate.getTime())) {
        return false;
    }

    const tokenExpireDate = expirationDate.toISOString();
    const currentTimeInSeconds = Math.floor(Date.now() / 1000);
    const remainingTimeInSeconds = tokenPayload.exp - currentTimeInSeconds;
    const tokenExpireMinutes = Math.max(0, Math.round(remainingTimeInSeconds / 60));

    return {
        tokenExpireDateTime: tokenExpireDate,
        tokenExpireMinutes: tokenExpireMinutes
    };
}


// Creating hashids object with hash length of 6
const hashidObj = new Hashids("", 6),
    util = require('util'),
    verifyJwt = util.promisify(jwt.verify)

// Get a encrypted string.
const encrypt = function (text) {
    return hashidObj.encode(text);
}

// Get a decrypted string.
const decrypt = function (text) {
    const output = hashidObj.decode(text);
    return output.length === 0 ? 0 : output[0]
};

const normalizeDialCode = function (dialCode) {
    return `+${String(dialCode).replace('+', '')}`;
};

// get random number between 1000 to 9999
const getOtp = function () {

    // set minimum and maximum range
    const range = { min: 100000, max: 999999 },
        delta = range.max - range.min;

    // get random number using math function
    var randomNumber = Math.round(range.min + Math.random() * delta);

    return randomNumber;
}

/**
 * 
 * @param {*} userData 
 * @returns login response
 */
async function getLoginResponse(userData) {
    const {
        id, fullname, email, signup_type, user_image_relative_path, user_type, device_id, address, latitude, longitude, organization_id, role
    } = userData;

    // encrypt the user id
    const encryptUserId = encrypt(id)

    // prepare response
    let response = {
        'fullname': fullname,
        'email': email,
        'signup_type': signup_type,
    };

    response.profile_img_filename = user_image_relative_path === null
        ? folderConstants.DEFAULT.USERS_DEFAULT_IMAGE
        : user_image_relative_path;

    //prepare token data with common keys 
    let tokenData = {
        "user_id": encryptUserId,
        "user_type": user_type,
        "device_id": device_id
    };

    // genrate access token using jwt token liabrary
    const token = await JwtAuthSecurityObj.generateJwtToken(tokenData);
    if (token.error) {
        return false;
    }
    response.token = token;

    // getting token expire time
    const tokenExpireTime = await getTokenExpireTime(token);
    response.token_expire_time = tokenExpireTime;

    // return authentication response
    return response;
}

async function verifyJwtTokenData(tokenData) {
    try {
        return await verifyJwt(tokenData, process.env.JWT_SECRET_KEY );
    } catch (error) {
        return false;
    }
}

async function isValidJson(jsonData) {

    try {
        JSON.parse(jsonData)
        return true;
    } catch (e) {
        return false;
    }
}

// Get a encrypt string usign crypto-js.
const encryptWithCrypto = async function (text) {
    if (!commonConstants.CRYPTO_SECRET_KEY) {
        throw new Error(`Crypto secret key is not set in the cache`);
    }

    return CryptoJS.AES.encrypt(text, commonConstants.CRYPTO_SECRET_KEY).toString();
};

// Get a decrypted string usign crypto-js. 
const decryptWithCrypto = async function (encryptedText) {
    if (!commonConstants.CRYPTO_SECRET_KEY) {
        throw new Error(`Crypto secret key is not set in the cache`);
    }

    return CryptoJS.AES.decrypt(encryptedText, commonConstants.CRYPTO_SECRET_KEY).toString(CryptoJS.enc.Utf8);
};

async function getAdminLoginResponse(userData) {
    userData.id = encrypt(userData.id)

    userData.profile_img_relative_path = userData.profile_img_relative_path ? `${userData.profile_img_relative_path}` : folderConstants.DEFAULT.ADMIN_DEFAULT_IMAGE;

    // genrate access token using jwt token liabrary
    const token = await JwtAuthSecurityObj.generateJwtToken({ "admin": true, "admin_id": userData.id, "admin_type": userData.admin_type, "device_id": userData.device_id });

    if (token.error) {
        return false;
    }

    // getting token expire time
    const tokenExpireTime = await getTokenExpireTime(token);

    return {
        'full_name': userData.fullname,
        'email': userData.email,
        'profile_img_relative_path': userData.profile_img_relative_path,
        'token': token,
        'token_expire_time': tokenExpireTime
    };
}

// Helper function to generate a 32-byte key from a secret key
function generateKeyFromSecretKey(secretKey) {
    return crypto.pbkdf2Sync(secretKey, '', 100000, 32, 'sha256');
}

// Helper function to encrypt a message using a secret key
async function customEncrypt(value) {
    try {
        if (!process.env.ENCRYPTION_SECRET_KEY) {
            throw new Error(`Encryption secret key is not set in the cache`);
        }

        const iv = crypto.randomBytes(16); // Initialization Vector
        const key = generateKeyFromSecretKey(process.env.ENCRYPTION_SECRET_KEY);

        const cipher = crypto.createCipheriv(process.env.ENCRYPTION_ALGORITHM, key, iv);
        let encrypted = cipher.update(value, 'utf-8', commonConstants.HEX);
        encrypted += cipher.final(commonConstants.HEX);
        return iv.toString(commonConstants.HEX) + encrypted;
    } catch (error) {
        throw new Error('Encryption failed: ' + error.message);
    }
}

// Helper function to decrypt an encrypted message using a secret key
async function customDecrypt(encryptedValue) {
    try {
        if (!process.env.ENCRYPTION_SECRET_KEY) {
            throw new Error(`Encryption secret key is not set in the cache`);
        }

        const iv = Buffer.from(encryptedValue.slice(0, 32), commonConstants.HEX); // Get IV from the first 32 characters
        const encryptedText = encryptedValue.slice(32);
        const key = generateKeyFromSecretKey(process.env.ENCRYPTION_SECRET_KEY);

        const decipher = crypto.createDecipheriv(process.env.ENCRYPTION_ALGORITHM, key, iv);
        let decrypted = decipher.update(encryptedText, commonConstants.HEX, 'utf-8');
        decrypted += decipher.final('utf-8');
        return { status: true, decrypted };
    } catch (error) {
        return { status: false, message: error.message };
    }
}

// Generate a unique ID
function generateUniqueID() {
    const randomUUID = uuidv4();
    return randomUUID;
}

// get response code
function getResponseCode(key) {
    return responseCodeConstant[key];
}

const generateQR = async function (QRDetails) {
    // Converting the data into buffer
    return await new Promise((resolve, reject) => {
        const opts = {
            type: 'image/png',
            errorCorrectionLevel: 'H',
            width: 150,
            quality: 1,
            margin: 5
        }
        QRCode.toBuffer(QRDetails, opts, async function (err, buffer) {
            if (err) {
                reject(false);
            } else {
                resolve(buffer);
            }
        })
    })

}


async function encryptObjectKey(objects, key) {
    objects.forEach((value) => {
        value[key] = encrypt(value[key]);
    });
}


async function prepareResponse(statusCode, messageCode, response) {

    const responseObj = !response ? {} : response

    return {
        'status_code': statusCode,
        'code': getResponseCode(messageCode),
        'response': responseObj
    }
}


function generateReferralCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let part1 = '';
    let part2 = '';

    for (let i = 0; i < 2; i++) {
        part1 += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    for (let i = 0; i < 4; i++) {
        part2 += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return `${part1}-${part2}`;
}

async function getAuthTokenResponse(userId, deviceId) {
    const encryptUserId = encrypt(userId);

    const accessTokenData = {
        user_id: encryptUserId,
        device_id: deviceId,
        token_type: commonConstants.TOKEN_TYPE.ACCESS
    };

    const refreshTokenData = {
        user_id: encryptUserId,
        device_id: deviceId,
        token_type: commonConstants.TOKEN_TYPE.REFRESH
    };

    const token = await JwtAuthSecurityObj.generateJwtToken(accessTokenData, false);
    const refreshToken = await JwtAuthSecurityObj.generateJwtToken(refreshTokenData, true);

    if (typeof token !== 'string' || typeof refreshToken !== 'string') {
        return false;
    }

    const tokenExpireTime = await getTokenExpireTime(token);
    const refreshTokenExpireTime = await getTokenExpireTime(refreshToken);

    if (!tokenExpireTime || !refreshTokenExpireTime) {
        return false;
    }

    return {
        token,
        token_expire_time: tokenExpireTime,
        refresh_token: refreshToken,
        refresh_token_expire_time: refreshTokenExpireTime
    };
}

async function getSignupResponse(userData, deviceId) {
    const {
        id, first_name, middle_name, last_name, email, signup_type,
        dial_code, phone_number, organization_name, self_refferal_code, title
    } = userData;

    const fullname = [first_name, middle_name, last_name].filter(Boolean).join(' ');

    const response = {
        fullname,
        email,
        title,
        signup_type,
        dial_code,
        phone_number,
        organization_name,
        self_refferal_code
    };

    const tokenResponse = await getAuthTokenResponse(id, deviceId);
    if (!tokenResponse) {
        return false;
    }

    return {
        ...response,
        ...tokenResponse
    };
}

// Generate random password.
function getRandomPassword() {
    return generator.generate({
        length: 8,
        numbers: true,
        uppercase: true,
        lowercase: true,
        symbols: "#$%^&*@!",
        strict: true,
    });
}


const commonHelpers = {
    getOtp,
    normalizeDialCode,
    generateReferralCode,
    getSignupResponse,
    getAuthTokenResponse,
    encrypt,
    decrypt,
    getLoginResponse,
    verifyJwtTokenData,
    isValidJson,
    encryptWithCrypto,
    decryptWithCrypto,
    getAdminLoginResponse,
    customEncrypt,
    customDecrypt,
    generateUniqueID,
    getResponseCode,
    getTokenExpireTime,
    generateQR,
    encryptObjectKey,
    prepareResponse,
    getRandomPassword
}

export default commonHelpers