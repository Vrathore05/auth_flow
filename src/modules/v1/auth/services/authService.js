import Path from "path";
import Jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";
import commonConstants from '~/constants/commonConstants';
import folderConstants from "~/constants/folderConstants";
import tableConstants from "~/constants/tableConstants";


/**
 * creating AuthModel object for access the database 
 */
class authService {

    constructor({ authModel, DateTimeUtil, passwordHash, logger, Email, JwtAuthSecurity, commonHelpers, twilioTextMessage, SocialAuth }) {
        this.authModel = authModel;
        this.DateTimeUtil = DateTimeUtil;
        this.passwordHash = passwordHash;
        this.logger = logger;
        this.Email = Email;
        this.JwtAuthSecurity = JwtAuthSecurity;
        this.commonHelpers = commonHelpers;
        this.twilioTextMessage = twilioTextMessage;
        this.SocialAuth = SocialAuth;
    }

    /**
     * Convert token expiry metadata to MySQL datetime format.
     */
    formatRefreshTokenExpiryForDb(refreshTokenExpireTime) {
        if (!refreshTokenExpireTime?.tokenExpireDateTime) {
            return null;
        }

        return this.DateTimeUtil.changeFormat(
            refreshTokenExpireTime.tokenExpireDateTime,
            'YYYY-MM-DD HH:mm:ss'
        );
    }

    /**
     * Upsert device record and persist refresh token for the session.
     */
    async upsertUserDevice(userId, requestHeader, refreshToken, refreshTokenExpireTime) {
        const currentTime = this.DateTimeUtil.getCurrentTimeObjForDB();
        const deviceId = requestHeader['device-id'];
        const existingDevice = await this.authModel.fetchObjWithSingleRecord(
            { user_id: userId, device_id: deviceId },
            ['id'],
            tableConstants.USER_DEVICES
        );

        const deviceData = {
            device_token: requestHeader['device-token'],
            device_type: requestHeader['device-type'],
            refresh_token: refreshToken,
            refresh_token_expires_at: this.formatRefreshTokenExpiryForDb(refreshTokenExpireTime),
            updated_at: currentTime
        };

        if (existingDevice) {
            await this.authModel.updateObj(deviceData, { id: existingDevice.id }, tableConstants.USER_DEVICES);
            return existingDevice.id;
        }

        const [deviceRowId] = await this.authModel.createObj({
            user_id: userId,
            device_id: deviceId,
            ...deviceData,
            created_at: currentTime
        }, tableConstants.USER_DEVICES);

        return deviceRowId;
    }

    /**
     * Build authenticated response with access + refresh tokens.
     */
    async buildAuthResponse(userDetail, requestHeader) {
        const tokenResponse = await this.commonHelpers.getAuthTokenResponse(
            userDetail.id,
            requestHeader['device-id']
        );

        if (!tokenResponse) {
            return null;
        }

        await this.upsertUserDevice(
            userDetail.id,
            requestHeader,
            tokenResponse.refresh_token,
            tokenResponse.refresh_token_expire_time
        );

        const fullname = [userDetail.first_name, userDetail.middle_name, userDetail.last_name]
            .filter(Boolean)
            .join(' ');

        return {
            fullname,
            email: userDetail.email,
            title: userDetail.title,
            signup_type: userDetail.signup_type,
            dial_code: userDetail.dial_code,
            phone_number: userDetail.phone_number,
            organization_name: userDetail.organization_name,
            self_refferal_code: userDetail.self_refferal_code,
            ...tokenResponse
        };
    }

    /**
     * Fetch active user by phone or email identifier.
     */
    async findUserByIdentifier(otpType, dialCode, phoneNumber, email) {
        const where = {
            is_deleted: commonConstants.STATUS.NOT_DELETED,
            status: commonConstants.STATUS.ACTIVE
        };

        if (otpType === commonConstants.OTP_TYPE.PHONE) {
            where.dial_code = dialCode;
            where.phone_number = String(phoneNumber);
        } else {
            where.email = email;
        }

        return this.authModel.fetchObjWithSingleRecord(
            where,
            [
                'id', 'first_name', 'middle_name', 'last_name', 'email', 'signup_type',
                'dial_code', 'phone_number', 'organization_name', 'self_refferal_code', 'title',
                'status', 'is_deleted'
            ],
            tableConstants.USERS
        );
    }

    /**
     * Check OTP resend cooldown to prevent abuse.
     */
    isOtpResendTooSoon(lastSentAt) {
        if (!lastSentAt) {
            return false;
        }

        const cooldownMs = commonConstants.OTP.RESEND_COOLDOWN_SECONDS * 1000;
        return (Date.now() - new Date(lastSentAt).getTime()) < cooldownMs;
    }

    /**
     * send otp service for login, signup and forgot password
     * @param {*} requestData
    */
    async sendOtpService(requestData) {
        try{

            let { dialCode, phoneNumber, email, verificationSteps, otpType } = requestData;
            dialCode = this.commonHelpers.normalizeDialCode(dialCode);
            let where = {
                verification_steps: verificationSteps,
            }
            
            /**
             * Check user based on signup/login
             */
            let userWhere = {};
            if(otpType === commonConstants.OTP_TYPE.PHONE){
                userWhere.dial_code = dialCode;
                userWhere.phone_number = phoneNumber;
            }else{
                userWhere.email = email;
            }

            const user = await this.authModel.fetchObjWithSingleRecord(userWhere,['id'],tableConstants.USERS);
            
            /**
             * Signup flow
             * User should NOT exist
            */

            if( verificationSteps === commonConstants.VERIFICATION_STEPS.SIGNUP ){
                if(user){
                    return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST,
                        'USER_ALREADY_EXISTS');
                }
            }

            /**
             * Login/Forgot Password flow
             * User should exist
            */

            if( verificationSteps === commonConstants.VERIFICATION_STEPS.LOGIN || verificationSteps === commonConstants.VERIFICATION_STEPS.FORGOT_PASSWORD){
                if(!user){
                    return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST,'USER_NOT_FOUND');
                }
            }

            let otpCode = await this.commonHelpers.getOtp();
            const otpExpireAt = this.DateTimeUtil.getCurrentWithAddMinutes(process.env.OTP_EXPIRE_MINUTES);
            const currentTime = this.DateTimeUtil.getCurrentTimeObjForDB();

            if( otpType === commonConstants.OTP_TYPE.EMAIL ) {
                where.email = email;
            } else if( otpType === commonConstants.OTP_TYPE.PHONE ) {  
                where.dial_code = dialCode;
                where.phone_number = phoneNumber;
            } else {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_OTP_TYPE');
            }

            //get data from otp table
            let otpData = await this.authModel.fetchObjWithSingleRecord(where, ['id'],tableConstants.OTPS);

            const otpObj= {
                otp_code: otpCode,
                verification_steps: verificationSteps,
                otp_expire_at: otpExpireAt,
                created_at: currentTime
            }

            if( otpType === commonConstants.OTP_TYPE.PHONE) {
                if( process.env.SEND_TWILIO_MSG_LIVE == commonConstants.STATUS.STRING_TRUE ) {
                    const sendCodeObj = {
                        dial_code: dialCode,
                        phone_number: phoneNumber,
                        body : `Your ${process.env.APP_NAME} verification code is ${otpCode}`
                    }
                  
                    const response =  await this.twilioTextMessage.sendTextMessage(sendCodeObj);
                    if( !response.status ) {
                        return await this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'UNABLE_TO_SEND_OTP_PLEASE_TRY_AGAIN_LATER');
                    }
                }else{
                    otpCode = commonConstants.STATIC_OTP_CODE;
                    otpObj.otp_code = otpCode;
                }
                otpObj.dial_code = dialCode;  
                otpObj.phone_number = phoneNumber;
            
            }else if( otpType === commonConstants.OTP_TYPE.EMAIL ) {   
                const emailData = {
                    to: email,
                    subject: `${process.env.APP_NAME} - OTP Verification`,
                    template: 'otpVerification',
                    context: {
                        otp_code: otpCode,
                        app_name: process.env.APP_NAME,
                        email: email,
                        css_file_path: 'public/css/',
                        email_logo: `${process.env.ASSETS_URL_BASE}/image/logo.png`,
                        otp_expire_minutes: `${process.env.OTP_EXPIRE_MINUTES} minutes`
                    }
                }
                const emailResponse = await this.Email.sendEmail(emailData);
               
                if( !emailResponse.status ) {
                    return await this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'UNABLE_TO_SEND_OTP_PLEASE_TRY_AGAIN_LATER');
                }
                otpObj.email = email;
            }

            if( otpData ) {
                otpObj.verify_status = commonConstants.STATUS.NO;
                await this.authModel.updateObj(otpObj, {"id": otpData.id}, tableConstants.OTPS);
            }else{
                await this.authModel.createObj(otpObj, tableConstants.OTPS);
            }
            return await this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS');

        }catch (error) {
            this.logger.error('Error in sendOtpService:', error);
            return this.commonHelpers.prepareResponse(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR');
        }
    }

   /**
    * Verify otp service
    * @param {*} requestData
    * @param {*} requestHeader
    * @returns
    */
    async verifyOtp(requestData, requestHeader = {}) {
        try {
            let { dialCode, phoneNumber, email, otpCode, verificationSteps, otpType } = requestData;

            if (otpType === commonConstants.OTP_TYPE.PHONE) {
                dialCode = this.commonHelpers.normalizeDialCode(dialCode);
            } else {
                email = email.trim().toLowerCase();
            }

            otpCode = String(otpCode).trim();

            let where = {
                verify_status: commonConstants.STATUS.NO,
                verification_steps: verificationSteps
            };

            if (otpType === commonConstants.OTP_TYPE.PHONE) {
                where.dial_code = dialCode;
                where.phone_number = String(phoneNumber);
            } else {
                where.email = email;
            }

            const otpData = await this.authModel.fetchObjWithSingleRecord(
                where,
                ['id', 'otp_code', 'otp_expire_at'],
                tableConstants.OTPS
            );

            if (!otpData) {
                return await this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'MOBILE_NUMBER_OR_SOME_INFO_IS_INCORRECT');
            }

            if (otpData.otp_expire_at && new Date(otpData.otp_expire_at) < new Date()) {
                await this.authModel.deleteObj({ id: otpData.id }, tableConstants.OTPS);
                return await this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'OTP_EXPIRED');
            }

            if (String(otpData.otp_code) !== otpCode) {
                return await this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INCORRECT_OTP');
            }

            await this.authModel.updateObj({ verify_status: commonConstants.STATUS.YES }, { id: otpData.id }, tableConstants.OTPS);

            if (verificationSteps === commonConstants.VERIFICATION_STEPS.LOGIN) {
                return await this.completeOtpLogin(otpType, dialCode, phoneNumber, email, otpData.id, requestHeader);
            }

            return await this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS');

        } catch (error) {
            this.logger.error(error);
            return await this.commonHelpers.prepareResponse(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR');
        }
    }

    /**
     * Complete OTP login and return access + refresh tokens.
     */
    async completeOtpLogin(otpType, dialCode, phoneNumber, email, otpId, requestHeader) {
        const userDetail = await this.findUserByIdentifier(otpType, dialCode, phoneNumber, email);

        if (!userDetail) {
            return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'USER_NOT_FOUND');
        }

        if (userDetail.status !== commonConstants.STATUS.ACTIVE) {
            return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INACTIVE_USER');
        }

        if (userDetail.is_deleted === commonConstants.STATUS.DELETED) {
            return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'USER_ACCOUNT_DELETED');
        }

        const responseData = await this.buildAuthResponse(userDetail, requestHeader);

        if (!responseData) {
            return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'LOGIN_RESPONSE_NOT_GET');
        }

        await this.authModel.deleteObj({ id: otpId }, tableConstants.OTPS);

        return this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS', responseData);
    }

    /**
     * Refresh access token using a valid refresh token.
     */
    async refreshTokenService(requestData, requestHeader) {
        try {
            const refreshToken = requestData.refreshToken || requestHeader['refresh-token'];

            if (!refreshToken) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'REFRESH_TOKEN_REQUIRED');
            }

            const decoded = await this.JwtAuthSecurity.verifyJwtToken(refreshToken, true);

            if (!decoded || decoded.token_type !== commonConstants.TOKEN_TYPE.REFRESH) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_REFRESH_TOKEN');
            }

            const userId = this.commonHelpers.decrypt(decoded.user_id);
            const deviceId = decoded.device_id;

            if (!userId || !deviceId) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_REFRESH_TOKEN');
            }

            const userDetail = await this.authModel.fetchObjWithSingleRecord(
                {
                    id: userId,
                    is_deleted: commonConstants.STATUS.NOT_DELETED,
                    status: commonConstants.STATUS.ACTIVE
                },
                [
                    'id', 'first_name', 'middle_name', 'last_name', 'email', 'signup_type',
                    'dial_code', 'phone_number', 'organization_name', 'self_refferal_code', 'title'
                ],
                tableConstants.USERS
            );

            if (!userDetail) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_REFRESH_TOKEN');
            }

            const deviceRecord = await this.authModel.fetchObjWithSingleRecord(
                { user_id: userId, device_id: deviceId },
                ['id', 'refresh_token', 'refresh_token_expires_at'],
                tableConstants.USER_DEVICES
            );

            if (!deviceRecord || deviceRecord.refresh_token !== refreshToken) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_REFRESH_TOKEN');
            }

            if (deviceRecord.refresh_token_expires_at && new Date(deviceRecord.refresh_token_expires_at) < new Date()) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_REFRESH_TOKEN');
            }

            const headerDeviceId = requestHeader['device-id'];
            if (headerDeviceId && headerDeviceId !== deviceId) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_REFRESH_TOKEN');
            }

            const responseData = await this.buildAuthResponse(userDetail, {
                ...requestHeader,
                'device-id': deviceId
            });

            if (!responseData) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'LOGIN_RESPONSE_NOT_GET');
            }

            return this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS', responseData);

        } catch (error) {
            this.logger.error('Error in refreshTokenService:', error);
            return this.commonHelpers.prepareResponse(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR');
        }
    }

    /**
     * Verify Google/Apple identity token for signup or login.
     */
    async verifySocialService(requestData, requestHeader) {
        try {
            const { socialType, idToken, verificationSteps } = requestData;
            const verification = await this.SocialAuth.verifyIdentityToken(socialType, idToken);

            if (!verification.status) {
                return this.commonHelpers.prepareResponse(
                    StatusCodes.BAD_REQUEST,
                    verification.error || 'INVALID_SOCIAL_TOKEN'
                );
            }

            const { socialId, email } = verification.profile;

            const existingSocialUser = await this.authModel.fetchObjWithSingleRecord(
                {
                    social_id: socialId,
                    social_type: socialType,
                    is_deleted: commonConstants.STATUS.NOT_DELETED
                },
                [
                    'id', 'first_name', 'middle_name', 'last_name', 'email', 'signup_type',
                    'dial_code', 'phone_number', 'organization_name', 'self_refferal_code', 'title',
                    'status', 'is_deleted', 'social_id'
                ],
                tableConstants.USERS
            );

            if (verificationSteps === commonConstants.VERIFICATION_STEPS.SIGNUP) {
                if (existingSocialUser) {
                    return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'USER_ALREADY_EXISTS');
                }

                if (email) {
                    const existingEmailUser = await this.authModel.fetchObjWithSingleRecord(
                        { email, is_deleted: commonConstants.STATUS.NOT_DELETED },
                        ['id'],
                        tableConstants.USERS
                    );

                    if (existingEmailUser) {
                        return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'USER_ALREADY_EXISTS');
                    }
                }

                return this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS', {
                    socialId,
                    socialType,
                    email: email || null,
                    profileComplete: false
                });
            }

            if (verificationSteps === commonConstants.VERIFICATION_STEPS.LOGIN) {
                let userDetail = existingSocialUser;

                if (!userDetail && email) {
                    userDetail = await this.authModel.fetchObjWithSingleRecord(
                        {
                            email,
                            is_deleted: commonConstants.STATUS.NOT_DELETED,
                            status: commonConstants.STATUS.ACTIVE
                        },
                        [
                            'id', 'first_name', 'middle_name', 'last_name', 'email', 'signup_type',
                            'dial_code', 'phone_number', 'organization_name', 'self_refferal_code', 'title',
                            'status', 'is_deleted', 'social_id'
                        ],
                        tableConstants.USERS
                    );

                    if (userDetail && !userDetail.social_id) {
                        await this.authModel.updateObj(
                            {
                                social_id: socialId,
                                social_type: socialType,
                                signup_type: commonConstants.SIGNUP_TYPE.SOCIAL,
                                updated_at: this.DateTimeUtil.getCurrentTimeObjForDB()
                            },
                            { id: userDetail.id },
                            tableConstants.USERS
                        );
                    }
                }

                if (!userDetail) {
                    return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'SOCIAL_ACCOUNT_NOT_FOUND');
                }

                if (userDetail.status !== commonConstants.STATUS.ACTIVE) {
                    return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INACTIVE_USER');
                }

                if (userDetail.is_deleted === commonConstants.STATUS.DELETED) {
                    return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'USER_ACCOUNT_DELETED');
                }

                const responseData = await this.buildAuthResponse(userDetail, requestHeader);

                if (!responseData) {
                    return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'LOGIN_RESPONSE_NOT_GET');
                }

                return this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS', responseData);
            }

            return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_OTP_TYPE');

        } catch (error) {
            this.logger.error('Error in verifySocialService:', error);
            return this.commonHelpers.prepareResponse(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR');
        }
    }

    /**
     * Generate a unique self referral code for the new user.
     * @returns {Promise<string>}
     */
    async generateUniqueReferralCode() {
        let referralCode = this.commonHelpers.generateReferralCode();
        let isUnique = false;

        while (!isUnique) {
            const existingUser = await this.authModel.fetchObjWithSingleRecord(
                { self_refferal_code: referralCode },
                ['id'],
                tableConstants.USERS
            );

            if (!existingUser) {
                isUnique = true;
            } else {
                referralCode = this.commonHelpers.generateReferralCode();
            }
        }

        return referralCode;
    }

    /**
     * Validate country, state, and district hierarchy.
     * @param {number} countryId
     * @param {number} stateId
     * @param {number} districtId
     * @returns {Promise<object|null>}
     */
    async validateLocationHierarchy(countryId, stateId, districtId) {
        const country = await this.authModel.fetchObjWithSingleRecord(
            { id: countryId },
            ['id', 'countries_iso'],
            tableConstants.COUNTRIES
        );

        if (!country) {
            return null;
        }

        const state = await this.authModel.fetchObjWithSingleRecord(
            { id: stateId, country_id: countryId },
            ['id'],
            tableConstants.STATES
        );

        if (!state) {
            return null;
        }

        const district = await this.authModel.fetchObjWithSingleRecord(
            { id: districtId, state_id: stateId },
            ['id'],
            tableConstants.DISTRICTS
        );

        if (!district) {
            return null;
        }

        return country;
    }

    /**
     * Normal signup service using verified OTP (phone or email).
     * @param {*} requestData
     * @param {*} requestHeader
     */
    async signUpService(requestData, requestHeader) {
        try {
            let {
                title, firstName, middleName, lastName, dialCode, phoneNumber, email,
                organizationName, countryId, stateId, districtId, joinWithRefferalCode,
                otpType
            } = requestData;

            dialCode = this.commonHelpers.normalizeDialCode(dialCode);
            countryId = this.commonHelpers.decrypt(countryId);
            stateId = this.commonHelpers.decrypt(stateId);
            districtId = this.commonHelpers.decrypt(districtId);
            joinWithRefferalCode = joinWithRefferalCode?.trim().toUpperCase();
            email = email.trim().toLowerCase();
            firstName = firstName.trim();
            lastName = lastName?.trim();
            organizationName = organizationName?.trim();
            const phoneNumberStr = String(phoneNumber);
            const currentTime = this.DateTimeUtil.getCurrentTimeObjForDB();

            const otpWhere = {
                verify_status: commonConstants.STATUS.YES,
                verification_steps: commonConstants.VERIFICATION_STEPS.SIGNUP
            };

            if (otpType === commonConstants.OTP_TYPE.PHONE) {
                otpWhere.dial_code = dialCode;
                otpWhere.phone_number = phoneNumber;
            } else if (otpType === commonConstants.OTP_TYPE.EMAIL) {
                otpWhere.email = email;
            } else {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_OTP_TYPE');
            }

            const verifiedOtp = await this.authModel.fetchObjWithSingleRecord(
                otpWhere,
                ['id', 'otp_expire_at'],
                tableConstants.OTPS
            );

            if (!verifiedOtp) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'OTP_NOT_VERIFIED');
            }

            //check if user already exists with email or phone number
            const [existingEmailUser, existingPhoneUser, country] = await Promise.all([
                this.authModel.fetchObjWithSingleRecord(
                    { email, is_deleted: commonConstants.STATUS.NOT_DELETED },
                    ['id'],
                    tableConstants.USERS
                ),
                this.authModel.fetchObjWithSingleRecord(
                    { dial_code: dialCode, phone_number: phoneNumberStr, is_deleted: commonConstants.STATUS.NOT_DELETED },
                    ['id'],
                    tableConstants.USERS
                ),
                this.validateLocationHierarchy(countryId, stateId, districtId)
            ]);
            

            if (existingEmailUser || existingPhoneUser) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'USER_ALREADY_EXISTS');
            }

            if (!country) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_LOCATION');
            }

            if (joinWithRefferalCode) {
                const referrer = await this.authModel.fetchObjWithSingleRecord(
                    {
                        self_refferal_code: joinWithRefferalCode,
                        is_deleted: commonConstants.STATUS.NOT_DELETED,
                        status: commonConstants.STATUS.ACTIVE
                    },
                    ['id'],
                    tableConstants.USERS
                );

                if (!referrer) {
                    return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_REFERRAL_CODE');
                }
            }

            const selfReferralCode = await this.generateUniqueReferralCode();

            const userObj = {
                title,
                first_name: firstName,
                middle_name: middleName || null,
                last_name: lastName || null,
                email,
                dial_code: dialCode,
                phone_number: phoneNumberStr,
                phone_country_code: country.countries_iso,
                country_id: countryId,
                state_id: stateId,
                district_id: districtId,
                organization_name: organizationName,
                status: commonConstants.STATUS.ACTIVE,
                self_refferal_code: selfReferralCode,
                join_with_refferal_code: joinWithRefferalCode || null,
                signup_type: commonConstants.SIGNUP_TYPE.NORMAL,
                created_at: currentTime
            };

            const [userId] = await this.authModel.createObj(userObj, tableConstants.USERS);

            await this.authModel.deleteObj(
                { id: verifiedOtp.id },
                tableConstants.OTPS
            );

            const userDetail = await this.authModel.fetchObjWithSingleRecord(
                { id: userId },
                [
                    'id', 'first_name', 'middle_name', 'last_name', 'email', 'signup_type',
                    'dial_code', 'phone_number', 'organization_name', 'self_refferal_code', 'title'
                ],
                tableConstants.USERS
            );

            const responseData = await this.buildAuthResponse(userDetail, requestHeader);

            if (!responseData) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'LOGIN_RESPONSE_NOT_GET');
            }

            return this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS', responseData);

        } catch (error) {
            this.logger.error('Error in signUpService:', error);
            return this.commonHelpers.prepareResponse(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR');
        }
    }

    /*
    User Normal login 
    @requestData request body data
    @requestHeader request header data
    */
    async normalLoginService(requestData, requestHeader) {
        try {
            // set where condition for check exist a  
            const where = {
                'email': requestData.email,
                'user_type': requestData.user_type
            };

            // fetch the combination of email and user type
            let userData = await this.authModel.isEmailExist(where);
            let organizerData;

            if (!userData) {

                if (requestData.user_type === commonConstants.USER_TYPE.SCANNER) {
                    // Allow organizer to login in the scanner app
                    organizerData = await this.authModel.emailExistAsOrganizer(requestData.email);

                    if (!organizerData) {
                        // user not found response
                        return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_LOGIN_CREDENTIALS');
                    }
                } else {
                    // user not found response
                    return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_LOGIN_CREDENTIALS');
                }
                userData = organizerData;
            }

            // if social user try login with normal login flow
            userData.password = userData.password === null ? '' : userData.password;

            // match hash password and request body password
            const isMatch = this.passwordHash.compareSync(requestData.password, userData.password);
            if (!isMatch) {
                // return response is password not match
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_LOGIN_CREDENTIALS');
            }

            //return response if user account incavtive 
            if (userData.status !== commonConstants.STATUS.ACTIVE) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INACTIVE_USER');
            }

            //return response if user account deleted 
            if (userData.is_deleted === commonConstants.STATUS.DELETED) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'USER_ACCOUNT_DELETED');
            }

            let userQuery = {
                'id': userData.id
            };

            // update device id and device token
            await this.updateHeaderInfo(requestHeader, userQuery);

            // fetch user details for user login response
            let userDetail = await this.authModel.fetchLoginResponseDetails(userQuery);
            //call helper function to get prepare login response
            const responseData = await this.commonHelpers.getLoginResponse(userDetail);
            if (!responseData) {
                // not getting login response due to an unexpected error
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'LOGIN_RESPONSE_NOT_GET');
            }
            // return login success response
            return this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS', responseData);

        } catch (error) {
            this.logger.error('Error in normalLoginService:', error);
            return this.commonHelpers.prepareResponse(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR');
        }
    }

    /**
     * register customer user
     * @param {*} requestHeader 
     * @param {*} requestData 
     * @param {*} signupType 
     * @param {*} cryptPassword 
     * @param {*} profileImgName 
     * @returns 
     */
    async createCustomerUser(requestHeader, requestData, signupType, cryptPassword = null, profileImgName = null, organizationId = null) {
        try {
            const currentTime = this.DateTimeUtil.getCurrentTimeObjForDB();

            // set default user status
            const defaultUserStatus = organizationId !== null ? 1 : 0;

            // reset device info for default user
            const deviceId = !defaultUserStatus ? requestHeader["device-id"] : null,
                deviceToken = !defaultUserStatus ? requestHeader["device-token"] : null;


            // prepare customer object
            const customerDataObj = {
                'created_at': currentTime,
                'device_id': deviceId,
                'device_token': deviceToken,
                'device_type': requestHeader["device-type"],
                'email': requestData.email,
                'first_name': requestData.first_name,
                'last_name': requestData.last_name,
                'password': cryptPassword,
                'signup_type': signupType,
                'user_image_relative_path': profileImgName,
                'user_type': commonConstants.USER_TYPE.CUSTOMER,
                'organization_id': organizationId,
                'is_default_user': defaultUserStatus
            };

            let returnUserId = await this.authModel.signupCustomer(customerDataObj);
            return returnUserId;

        } catch (error) {
            this.logger.error('Error in createCustomerUser:', error);
            return this.commonHelpers.prepareResponse(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR');
        }
    }




    /*
    User Normal signup 
    @requestData request body data
    @requestFiles request files data
    @requestHeader request header data
    */
    async normalSignupService(requestData, requestFiles, requestHeader) {
        try {
            const currentTime = this.DateTimeUtil.getCurrentTimeObjForDB();

            // social signup-login functionality
            if (requestData.social_key && requestData.social_type) {

                if (requestData.social_email) {

                    let where = { 'email': requestData.social_email, 'user_type': requestData.user_type };

                    // fetch the combination of email and user type
                    let getUserData = await this.authModel.isEmailExist(where);

                    // if not undefined then user account linked as social and loggedin in
                    if (getUserData !== undefined) {
                        // user account inactive response
                        if (getUserData.status !== commonConstants.STATUS.ACTIVE) {
                            return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INACTIVE_USER');
                        }

                        //return response if user account deleted 
                        if (getUserData.is_deleted === commonConstants.STATUS.DELETED) {
                            return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'USER_ACCOUNT_DELETED');
                        }

                        let userQuery = {
                            'id': getUserData.id
                        };

                        // update device id and device token
                        await this.updateHeaderInfo(requestHeader, userQuery)

                        //if social key and social type exist then update else create
                        let query = {
                            'social_key': requestData.social_key,
                            'social_type': requestData.social_type,
                            'user_type': requestData.user_type
                        }

                        const socialUserExist = await this.authModel.fetchSocialUserData(query);

                        if (socialUserExist === undefined) {
                            const userDetailsToInsert = {
                                'social_email': requestData.social_email,
                                'social_key': requestData.social_key,
                                'social_type': requestData.social_type,
                                'user_id': getUserData.id
                            }
                            await this.authModel.createSocialUser(userDetailsToInsert);
                        } else {
                            // Prepare details for updating user social account
                            const userDetailsToUpdate = {
                                'social_key': requestData.social_key,
                                'social_email': requestData.social_email,
                                'social_type': requestData.social_type,
                                'where_user_id': socialUserExist.user_id,
                                'where_social_key': requestData.social_key,
                                'where_social_type': requestData.social_type
                            }
                            await this.authModel.updateUserSocialAccount(userDetailsToUpdate);
                        }

                        const where = { 'id': getUserData.id };
                        // fetch user details for user login response
                        let userDetail = await this.authModel.fetchLoginResponseDetails(where);

                        // call helper function for get loginResponse
                        const responseData = await this.commonHelpers.getLoginResponse(userDetail);
                        if (!responseData) {
                            // not getting login response due to an unexpected error
                            return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'LOGIN_RESPONSE_NOT_GET');
                        }

                        // set login success response
                        return this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS', responseData);
                    }
                }

                // check social key exist
                let query = {
                    'social_key': requestData.social_key,
                    'social_type': requestData.social_type,
                    'user_type': requestData.user_type
                }
                const socialUserExist = await this.authModel.fetchSocialUserData(query);

                // if condition true then run social login functionality
                if (socialUserExist && socialUserExist.user_type == requestData.user_type) {
                    //return response if user account inactive 
                    if (socialUserExist.status !== commonConstants.STATUS.ACTIVE) {
                        return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INACTIVE_USER');
                    }

                    //return response if user account deleted 
                    if (socialUserExist.is_deleted === commonConstants.STATUS.DELETED) {
                        return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'USER_ACCOUNT_DELETED');
                    }

                    let userQuery = {
                        'id': socialUserExist.user_id
                    };
                    // update device id and device token
                    await this.updateHeaderInfo(requestHeader, userQuery);

                    requestData.social_email = requestData.social_email === undefined ? '' : requestData.social_email

                    const updateSocialEmail = {
                        'social_email': requestData.social_email,
                        'where_social_key': requestData.social_key,
                        'where_social_type': requestData.social_type,
                        'where_user_id': socialUserExist.user_id
                    }
                    await this.authModel.updateUserSocialEmail(updateSocialEmail);

                    // fetch user details for user login response
                    let userDetail = await this.authModel.fetchLoginResponseDetails(userQuery);
                    // prepare login response
                    const responseData = await this.commonHelpers.getLoginResponse(userDetail);
                    if (!responseData) {
                        // not getting login response due to an unexpected error
                        return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'LOGIN_RESPONSE_NOT_GET');
                    }

                    // set login success response
                    return this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS', responseData);

                } else { // social signup functionality

                    // reset headers info
                    await this.updateHeaderInfo(requestHeader);

                    // check staff encrypted details
                    if (requestData.secret_code) {
                        const result = await this.checkStaffEncryptedDetails(requestData.secret_code);

                        if (result.status_code === StatusCodes.BAD_REQUEST) {
                            return result;
                        }

                        const userType = Number(result.decrypt_data.role) === commonConstants.STAFF_ROLE.SCANNER
                            ? commonConstants.USER_TYPE.SCANNER
                            : commonConstants.USER_TYPE.ORGANIZER;

                        if (requestData.user_type !== userType) {
                            return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_USER_TYPE');
                        }

                        requestData.decrypt_secret_code = result.decrypt_data;
                        requestData.organizationId = result.organization_id;
                    }

                    const profileImgName = null; // We do not currently have a parameter for user profile images in the social signup.
                    requestData.last_name = requestData.last_name === undefined ? null : requestData.last_name;
                    requestData.email = requestData.social_email === undefined ? '' : requestData.social_email;

                    var userId = "";
                    // save organizer address breakdown 
                    if (requestData.user_type === commonConstants.USER_TYPE.ORGANIZER) {

                        const organizerDataObj = {
                            'address': requestData.address,
                            'city': requestData.city,
                            'country': requestData.country,
                            'device_id': requestHeader["device-id"],
                            'device_token': requestHeader["device-token"],
                            'device_type': requestHeader["device-type"],
                            'email': requestData.email,
                            'first_name': requestData.first_name,
                            'last_name': requestData.last_name,
                            'latitude': requestData.latitude,
                            'longitude': requestData.longitude,
                            'postal_code': requestData.postal_code,
                            'signup_type': commonConstants.SIGNUP_TYPE.SOCIAL,
                            'state': requestData.state,
                            'state_code': requestData.state_code,
                            'user_type': requestData.user_type,
                            'created_at': currentTime,
                            'bio': null,
                            'password': null,
                            'phone_dial_code': null,
                            'phone_number': null,
                            'user_image_relative_path': profileImgName
                        }
                        userId = await this.authModel.signupOrganizer(organizerDataObj);

                    } else if (requestData.user_type === commonConstants.USER_TYPE.CUSTOMER) {

                        // create customer
                        let userPassword = null;
                        const returnUserId = await this.createCustomerUser(
                            requestHeader,
                            requestData,
                            commonConstants.SIGNUP_TYPE.SOCIAL,
                            userPassword,
                            profileImgName
                        );
                        userId = returnUserId

                    } else if (requestData.user_type === commonConstants.USER_TYPE.SCANNER) {

                        requestData.signup_type = commonConstants.SIGNUP_TYPE.SOCIAL
                        // calling createScanner to create scanner
                        const returnResponse = await this.createScanner(requestData, requestHeader, profileImgName);
                        userId = returnResponse.userId;
                    } else {
                        // invalid user type
                        return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_USER_TYPE');
                    }

                    // save user's social details
                    const userDetailsToInsert = {
                        'social_email': requestData.email,
                        'social_key': requestData.social_key,
                        'social_type': requestData.social_type,
                        'user_id': userId
                    }
                    await this.authModel.createSocialUser(userDetailsToInsert);

                    // save organizer details in staff if user does not staff member
                    if (requestData.user_type === commonConstants.USER_TYPE.ORGANIZER) {

                        requestData.last_name = requestData.last_name === null ? '' : requestData.last_name;

                        let organizationId = 0;

                        if (!requestData.secret_code) {
                            // save organization data in organization tbl
                            const organizationObj = {
                                'organization_name': `${requestData.first_name} ${requestData.last_name}`,
                                'organizer_id': userId
                            }
                            organizationId = await this.authModel.createOrganization(organizationObj)


                            // get unique record id
                            const generateUniqueNumber = await this.commonHelpers.generateUniqueID();

                            let staffRole = '';
                            // Determine the staff role based on the user type
                            if (requestData.user_type === commonConstants.USER_TYPE.SCANNER) {
                                staffRole = commonConstants.STAFF_ROLE.SCANNER;
                            } else if (requestData.user_type === commonConstants.USER_TYPE.ORGANIZER) {
                                staffRole = commonConstants.STAFF_ROLE.ORGANIZER;
                            }

                            // Create staff member object in the staff table
                            const staffMemberObj = {
                                'created_at': currentTime,
                                'created_by': userId,
                                'email': requestData.email,
                                'image_relative_path': profileImgName,
                                'member_user_id': userId,
                                'name': `${requestData.first_name} ${requestData.last_name}`,
                                'organization_id': organizationId,
                                'role': staffRole,
                                'unique_record_id': generateUniqueNumber
                            }
                            await this.authModel.createStaffMember(staffMemberObj);


                            /* create a default customer user for organizer */
                            // set email for default user
                            requestData.email = `${requestData.first_name}_${requestData.last_name}_default${commonConstants.DEFAULT_USER_EMAIL_POSTFIX}`;

                            // generate random password
                            let randomPassword = await this.commonHelpers.getRandomPassword();
                            let cryptPassword = await this.passwordHash.cryptPassword(randomPassword);

                            const returnUserId = await this.createCustomerUser(
                                requestHeader,
                                requestData,
                                commonConstants.SIGNUP_TYPE.NORMAL, //set normal type normal for the default user 
                                cryptPassword,
                                profileImgName,
                                organizationId
                            );

                            // set default user account inactive
                            await this.authModel.setUserStatusInactive({ 'user_id': returnUserId });

                        } else {

                            // update user id as a staff member id in staff table
                            const memberUserObj = {
                                'uniqueRecordId': requestData.decrypt_secret_code.unique_record_id,
                                'memberUserId': userId
                            }

                            await this.authModel.addMemberUserId(memberUserObj);
                        }
                    }

                    const userQuery = { 'id': userId };
                    // fetch user details for user login response
                    let userDetail = await this.authModel.fetchLoginResponseDetails(userQuery);

                    // prepare login response
                    const responseData = await this.commonHelpers.getLoginResponse(userDetail);
                    if (!responseData) {
                        // not getting login response due to an unexpected error
                        return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'LOGIN_RESPONSE_NOT_GET');
                    }

                    // return social signup success response
                    return this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS', responseData);
                }

            } else {
                // normal signup functionality
                let wherQuery = { 'email': requestData.email, 'user_type': requestData.user_type };
                // fetch the combination of email and user type
                let getUserData = await this.authModel.isEmailExist(wherQuery);

                // if email exist
                if (getUserData !== undefined) {
                    return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'EMAIL_EXIST');
                }

                // reset headers info
                await this.updateHeaderInfo(requestHeader);

                // check staff encrypted details
                if (requestData.secret_code) {
                    const result = await this.checkStaffEncryptedDetails(requestData.secret_code);
                    if (result.status_code === StatusCodes.BAD_REQUEST) {
                        return result;
                    }

                    const userType = Number(result.decrypt_data.role) === commonConstants.STAFF_ROLE.SCANNER
                        ? commonConstants.USER_TYPE.SCANNER
                        : commonConstants.USER_TYPE.ORGANIZER;

                    if (requestData.user_type !== userType) {
                        return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_USER_TYPE');
                    }

                    requestData.decrypt_secret_code = result.decrypt_data;
                    requestData.organizationId = result.organization_id;
                }

                let cryptPassword = await this.passwordHash.cryptPassword(requestData.password)

                // upload profile picture
                let folder, profileImgName = null;

                if (requestFiles) {

                    const profileImage = requestFiles.user_image;
                    if (profileImage) {

                        //Checking size of image
                        if (Math.round(profileImage.size) >= commonConstants.IMAGE.MAX_SIZE) {
                            // set response
                            return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'PICTURE_SIZE_LIMIT');
                        }

                        //Checking extention of profile image
                        const extensionName = Path.extname(profileImage.name).toLowerCase(),
                            allowedExtention = commonConstants.IMAGE.EXTENSIONS;

                        if (!allowedExtention.includes(extensionName)) {
                            return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'EXTENTION_FILE');
                        }

                        folder = requestData.user_type === commonConstants.USER_TYPE.CUSTOMER
                            ? folderConstants.CUSTOMER.PROFILE
                            : folderConstants.ORGANIZER.PROFILE;
                    }

                    if (requestFiles.gallery_img != undefined) {

                        const galleryImages = Array.isArray(requestFiles.gallery_img) ? requestFiles.gallery_img : [requestFiles.gallery_img];

                        // check max upload limit
                        if (galleryImages.length > commonConstants.UPLOAD.MAX_LIMIT) {
                            return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'MAX_UPLOAD_LIMIT');
                        }

                        for (const imageFile of galleryImages) {


                            if (Math.round(imageFile.size) >= commonConstants.IMAGE.MAX_SIZE) {
                                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'PICTURE_SIZE_LIMIT');
                            }

                            const extensionName = Path.extname(imageFile.name).toLowerCase(),
                                allowedExtention = commonConstants.IMAGE.EXTENSIONS;

                            if (!allowedExtention.includes(extensionName)) {
                                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'EXTENTION_FILE');
                            }
                        }
                    }
                }
                var userId;
                if (requestData.user_type === commonConstants.USER_TYPE.CUSTOMER) {
                    // user signup as a customer
                    const returnUserId = await this.createCustomerUser(
                        requestHeader,
                        requestData,
                        commonConstants.SIGNUP_TYPE.NORMAL,
                        cryptPassword,
                        profileImgName
                    );
                    userId = returnUserId;

                } else if (requestData.user_type === commonConstants.USER_TYPE.ORGANIZER) {
                    // user signup as a organizer
                    const organizerDataObj = {
                        'address': requestData.address,
                        'city': requestData.city,
                        'country': requestData.country,
                        'device_id': requestHeader["device-id"],
                        'device_token': requestHeader["device-token"],
                        'device_type': requestHeader["device-type"],
                        'email': requestData.email,
                        'first_name': requestData.first_name,
                        'last_name': requestData.last_name,
                        'latitude': requestData.latitude,
                        'longitude': requestData.longitude,
                        'postal_code': requestData.postal_code,
                        'signup_type': commonConstants.SIGNUP_TYPE.NORMAL,
                        'state': requestData.state,
                        'state_code': requestData.state_code,
                        'user_type': commonConstants.USER_TYPE.ORGANIZER,
                        'created_at': currentTime,
                        'bio': requestData.bio,
                        'password': cryptPassword,
                        'phone_dial_code': requestData.phone_dial_code,
                        'phone_number': requestData.phone_number,
                        'user_image_relative_path': profileImgName
                    }

                    let returnUserId = await this.authModel.signupOrganizer(organizerDataObj);
                    userId = returnUserId;

                    if (!requestData.secret_code) {
                        const organizationName = requestData.organization_name;
                        // save organization data
                        const organizationObj = {
                            'organization_name': organizationName,
                            'organizer_id': userId
                        }
                        const organizationId = await this.authModel.createOrganization(organizationObj);

                        //  update organization id in users table for newly register organizer
                        await this.authModel.setOrganizationIdInUsers(userId, organizationId)

                        // generate unique record id
                        const generateUniqueNumber = await this.commonHelpers.generateUniqueID();

                        // save main organizer details in staff table
                        const staffMemberObj = {
                            'created_at': currentTime,
                            'created_by': userId,
                            'email': requestData.email,
                            'image_relative_path': profileImgName,
                            'member_user_id': userId,
                            'name': `${requestData.first_name} ${requestData.last_name}`,
                            'organization_id': organizationId,
                            'role': commonConstants.STAFF_ROLE.ORGANIZER,
                            'unique_record_id': generateUniqueNumber
                        }
                        await this.authModel.createStaffMember(staffMemberObj);


                        /* create a default customer user for organizer */

                        // create email from organization name for default user, replace space to underscore
                        let prepareEmail = organizationName.replace(/\s+/g, '_');
                        requestData.email = `${prepareEmail}${commonConstants.DEFAULT_USER_EMAIL_POSTFIX}`;

                        // generate random password
                        let randomPassword = await this.commonHelpers.getRandomPassword();
                        let cryptPassword = await this.passwordHash.cryptPassword(randomPassword);

                        const returnUserId = await this.createCustomerUser(
                            requestHeader,
                            requestData,
                            commonConstants.SIGNUP_TYPE.NORMAL,
                            cryptPassword,
                            profileImgName,
                            organizationId
                        );

                        // set user account inactive
                        this.authModel.setUserStatusInactive({ 'user_id': returnUserId });

                    } else {
                        // update user id as a staff member id in staff table
                        const memberUserObj = {
                            'uniqueRecordId': requestData.decrypt_secret_code.unique_record_id,
                            'memberUserId': userId
                        }

                        await this.authModel.addMemberUserId(memberUserObj);
                    }

                } else if (requestData.user_type === commonConstants.USER_TYPE.SCANNER) {

                    requestData.signup_type = commonConstants.SIGNUP_TYPE.NORMAL
                    // calling create scanner to create scanner
                    const returnResponse = await this.createScanner(requestData, requestHeader, profileImgName, cryptPassword);
                    userId = returnResponse.userId;

                } else {
                    return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_USER_TYPE');
                }

                const userQuery = { 'id': userId };
                const userDetail = await this.authModel.fetchLoginResponseDetails(userQuery);

                // call helper function for get loginResponse
                const responseData = await this.commonHelpers.getLoginResponse(userDetail);
                if (!responseData) {
                    // not getting login response due to an unexpected error
                    return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'LOGIN_RESPONSE_NOT_GET');
                }

                // return signup success response
                return this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS', responseData);
            }

        } catch (error) {
            this.logger.error('Error in normalSignupService:', error);
            return this.commonHelpers.prepareResponse(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR');
        }
    }

    /*
    forgot password 
    @requestData request body data
    @requestHeader request header data
    */
    async forgotPasswordService(requestData) {
        try {
            const query = {
                'user_type': requestData.user_type,
                'email': requestData.email
            };

            // fetch the combination of email and user type
            let checkEmail = await this.authModel.isEmailExist(query);

            // return response if email not exist
            if (!checkEmail) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'ACCONUT_NOT_FOUND');
            }

            //return response if user account incavtive 
            if (checkEmail.status !== commonConstants.STATUS.ACTIVE) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INACTIVE_USER');
            }

            //return response if user account deleted 
            if (checkEmail.is_deleted === commonConstants.STATUS.DELETED) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'USER_ACCOUNT_DELETED');
            }

            const otp = await this.commonHelpers.getOtp();
            let emailReturn = requestData.skip_email_send ? { 'status': true } : { 'status': false };

            if (!process.env.APP_NAME) {
                throw new Error('APP_NAME is not defined in the env file');
            }
            if (!process.env.SENDING_EMAIL_LOGO_PATH) {
                throw new Error('SENDING_EMAIL_LOGO_PATH is not defined in the env file');
            }

            if (!emailReturn.status) {
                const mailOptions = {
                    subject: 'Reset Password - ' + process.env.APP_NAME,
                    to: [{ address: requestData.email }],
                    template: 'forgotpassword',
                    context: {
                        code: otp,
                        email: requestData.email,
                        admin_base_url: process.env.SENDING_EMAIL_LOGO_PATH,
                        app_name: process.env.APP_NAME,
                        css_file_path: folderConstants.CSS_FILE_PATH
                    }
                };

                emailReturn = await this.Email.sendEmail(mailOptions)
            }

            if (!emailReturn.status) {
                // set failed response 
                return {
                    status_code: StatusCodes.EXPECTATION_FAILED,
                    code: await this.commonHelpers.getResponseCode('EMAIL_SEND_FAIL')
                };
            }

            const updateCode = {
                'otp': otp,
                'where_email': requestData.email,
                'where_user_type': requestData.user_type
            }
            await this.authModel.updateForgotCode(updateCode);

            let tokenData = {
                'user_type': requestData.user_type,
                'email': requestData.email
            };
            // generate token by email and user type and send in response
            let token = await this.JwtAuthSecurity.generateJwtToken(tokenData);
            if (token.status === false) {
                // Failed to generate JWT token
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'CREATE_JWT_TOKEN_FAILED');
            }

            // set success response 
            let responseData = { token };
            return this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS', responseData);

        } catch (error) {
            this.logger.error('Error in forgotPasswordService:', error);
            return this.commonHelpers.prepareResponse(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR');
        }
    }

    /*
    Function to verify otp of forgot password email
    @requestData request body data
    @requestHeader request header data
    */
    async resetPassword(requestData) {
        try {
            const decodedData = await this.commonHelpers.verifyJwtTokenData(requestData.token);

            if (!decodedData) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'TOKEN_EXPIRE');
            }

            // check user type
            if (decodedData.user_type != requestData.user_type) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_USER_TYPE');
            }

            const email = decodedData.email,
                user_type = decodedData.user_type,
                password = requestData.new_password,
                code = requestData.code,
                currentTime = this.DateTimeUtil.getCurrentTimeObjForDB();

            // fetch the combination of email and user type
            const userData = await this.authModel.isEmailExist({ "email": email, "user_type": user_type });

            // Check if the provided verification code for password reset matches the stored code
            if (!userData || userData.forgot_pass_code != code) {
                return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'OTP_NOT_MATCH');
            }

            // encrypt password
            const hashPassword = await this.passwordHash.cryptPassword(password);

            // update new password
            const updateData = {
                'password': hashPassword,
                'updated_at': currentTime,
                'forgot_pass_code': null,
                'where_email': email,
                'where_user_type': user_type
            }
            let updateResult = await this.authModel.setNewPassword(updateData);

            if (updateResult) {
                // set success response
                return this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS');
            }

        } catch (error) {
            this.logger.error('Error in resetPassword:', error);
            return this.commonHelpers.prepareResponse(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR');
        }
    }


    /**
     * get profile picture without authentication
     * @param {*} queryData 
     * @param {*} paramsData 
     * @returns 
     */
    async getProfileImg(queryData, paramsData) {
        try {
            let where = {
                'email': paramsData.email,
                'user_type': queryData.user_type
            };

            let userData = await this.authModel.isEmailExist(where);

            if (!userData) {
                if (queryData.user_type === commonConstants.USER_TYPE.SCANNER) {
                    where.user_type = commonConstants.USER_TYPE.ORGANIZER
                }

                // allow organizer to fetch image from scanner app
                const isOrganizer = await this.authModel.isEmailExist(where);
                
                if (!isOrganizer) {
                    // set response if email & user type not exist
                    return this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'ACCONUT_NOT_FOUND');
                }

                userData = isOrganizer;
            }

            // set profile image path
            var profileUrl = !userData.user_image_relative_path ||
                userData.is_deleted === commonConstants.STATUS.DELETED ||
                userData.status === commonConstants.STATUS.INACTIVE
                ? folderConstants.DEFAULT.USERS_DEFAULT_IMAGE
                : userData.user_image_relative_path;

            let responseData = {
                profile_image: profileUrl
            }

            // set success response
            return this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS', responseData);

        } catch (error) {
            this.logger.error('Error in getProfileImg:', error);
            return this.commonHelpers.prepareResponse(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR');
        }
    }

}

module.exports = authService;