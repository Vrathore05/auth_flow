// import the dependency
import commonConstants from '~/constants/commonConstants';
import path from "path";
import * as Jwt from "jsonwebtoken"; // Import the jsonwebtoken library using *
import { LocalStorage } from "node-localstorage";

let localStorage = new LocalStorage(path.join(process.cwd(), 'src/__test__/localStorage')),
    successResponse = JSON.parse(localStorage.getItem('responseObjects')).successResponse,
    badRequestResponse = JSON.parse(localStorage.getItem('responseObjects')).badRequestResponse,
    internalServerError = JSON.parse(localStorage.getItem('responseObjects')).internalServerError;

const container = require('~/dependency'),
    authService = container.resolve("authService"),
    authModel = container.resolve("authModel"),
    passwordHash = container.resolve("passwordHash"),
    commonHelpers = container.resolve("commonHelpers"),
    Email = container.resolve("Email"),
    JwtAuthSecurity = container.resolve("JwtAuthSecurity"),
    AzureKeyVault = container.resolve("AzureKeyVault"),
    DateTimeUtil = container.resolve("DateTimeUtil");

jest.mock('../../../../modules/v1/auth/models/AuthModel');
jest.mock('../../../../utils/passwordHash');
jest.mock('../../../../helpers/commonHelpers');
jest.mock('../../../../utils/logger');
jest.mock('../../../../libraries/Email');
jest.mock('../../../../libraries/JwtAuthSecurity');
jest.mock('../../../../libraries/AzureKeyVault');
jest.mock('../../../../utils/DateTimeUtil');
jest.mock('jsonwebtoken'); // Use the manual mock

// prepare headers
const requestHeader = {
    'device-id': 'deviceid123',
    'device-type': '1',
    'device-token': 'token123',
    'api-key': 'yO0KXuD3lfH8/fR0zyfh4R6?xg-T6F8pcU5SHBbTRdqwPWsDkBkv=4pQy91ZnCUGyK6LrrK=LFXJd!6!hR3QB!k?N',
    'access-token': '',
    'refresh-token': ''
}

describe('unit testing for authService/normalLoginService', () => {
    // prepare requestData
    const requestData = {
        'email': 'user@gmail.com',
        'user_type': commonConstants.USER_TYPE.CUSTOMER,
        'password': 'user@123'
    }

    it('handle login success response', async () => {
        // Mock the behavior of authModel.isEmailExist to return user data
        await authModel.isEmailExist.mockResolvedValue({
            id: 1,
            email: requestData.email,
            password: '$2a$10$BhWgfBz6HeVdYhrM8Q3xrqhB0fe',
            status: 1,
            is_deleted: 0
        });

        // Mock the behavior of passwordHash.compareSync to indicate a password match
        passwordHash.compareSync.mockResolvedValue(true);

        // Mock the behavior of commonHelpers.getLoginResponse 
        const loginResponse = await commonHelpers.getLoginResponse.mockResolvedValue({
            "email": "user@gmail.com",
            "token": "eyJ1c2VyX2lkIjoia2F6WWVKIiwidXNlcl90eXBlIjoyLCJkZXZpY2VfaWQiOiIxMjM0NTY3ODkqKioiLCJvcmdhbml6YXRpb25faWQiOiJtZXAyYk0iLCJpYXQiOjE3MDA2NDI3NzcsImV4cCI6MTcwODQxODc3N30",
            "profile_img_filename": "http://localhost:4200/image/default_user.png"
        });

        // prepare success response
        const successResponseObj = { ...successResponse }
        successResponseObj.response = await loginResponse();

        commonHelpers.prepareResponse.mockResolvedValue(successResponseObj);

        const result = await authService.normalLoginService(requestData, requestHeader);
        expect(result.status_code).toBe(200);
        expect(result.code).toBe(200);
        expect(result.response).toHaveProperty('token');
    });

    // when scanner login with invalid credentials
    it('handle scanner login with invalid credentials response', async () => {
        const requestData = {
            'email': 'user@gmail.com',
            'user_type': commonConstants.USER_TYPE.SCANNER,
            'password': 'user@123'
        }
        // Mock the behavior of authModel.isEmailExist to return user data
        await authModel.isEmailExist.mockResolvedValue(undefined);

        // mock the emailExistAsOrganizer function for invalid credentials
        await authModel.emailExistAsOrganizer.mockResolvedValue(undefined);

        // prepare success response
        const badRequestResponseObj = { ...badRequestResponse }
        badRequestResponseObj.code = 111;

        // mock response for invalid credentials
        commonHelpers.prepareResponse.mockResolvedValue(badRequestResponseObj);

        const result = await authService.normalLoginService(requestData, requestHeader);
        expect(result.status_code).toBe(400);
        expect(result.code).toBe(111);
    });

    it('handle invalid login credentials', async () => {
        // Mock the behavior of AuthModelObj to return user data
        await authModel.isEmailExist.mockResolvedValue(undefined);

        commonHelpers.prepareResponse.mockResolvedValue(badRequestResponse);

        const result = await authService.normalLoginService(requestData, requestHeader);
        expect(result.status_code).toBe(400);
        expect(result).toHaveProperty('code');
    });

    it('handle error received in catch block', async () => {
        // Mock the behavior of AuthModelObj to return user data
        await authModel.isEmailExist.mockRejectedValue(new Error('Internal Server Error'));

        commonHelpers.prepareResponse.mockResolvedValue(internalServerError)

        const result = await authService.normalLoginService(requestData, requestHeader);
        expect(result.status_code).toBe(500);
        expect(result).toHaveProperty('code');
        expect(result.code).toBe(500);
    });

    it('handle if helper function not return login response', async () => {
        // mock isEmailExist function to check email existance
        await authModel.isEmailExist.mockResolvedValue({
            id: 1,
            email: requestData.email,
            password: '$2a$10$BhWgfBz6HeVdYhrM8Q3xrqhB0fe',
            status: 1,
            is_deleted: 0
        });

        // Mock the behavior of passwordHash.compareSync to indicate a password match
        passwordHash.compareSync.mockResolvedValue(true);

        // Mock commonHelpers.getLoginResponse function 
        commonHelpers.getLoginResponse.mockResolvedValue(false);

        // prepare bad request response 
        const badRequestResponseObj = { ...badRequestResponse }
        badRequestResponseObj.code = 166;

        // mock prepareResponse function to get bad request response
        commonHelpers.prepareResponse.mockResolvedValue(badRequestResponseObj);

        // call actual function
        const result = await authService.normalLoginService(requestData, requestHeader);
        // verify result
        expect(result.status_code).toBe(400);
        expect(result.code).toBe(166);
    });
});


describe('unit testing for authService/normalSignupService', () => {

    it('handle customer social signup success response', async () => {
        const requestData = {
            social_key: 'socialkey123',
            social_type: commonConstants.SOCIAL_TYPE.FACEBOOK,
            social_email: 'customer.social@gmail.com',
            user_type: commonConstants.USER_TYPE.CUSTOMER
        };

        // Mock authModel.isEmailExist
        await authModel.isEmailExist.mockResolvedValue(undefined)

        // Mock authModel.fetchSocialUserData to check 
        await authModel.fetchSocialUserData.mockResolvedValue(undefined);

        // Mock authModel.fetchLoginResponseDetails to get user details
        await authModel.fetchLoginResponseDetails.mockResolvedValue({
            id: 3,
            email: requestData.social_email,
            user_type: requestData.user_type
        });

        // Mock social signup success response
        const loginResponse = await commonHelpers.getLoginResponse.mockResolvedValue({
            "email": "customer.social@gmail.com",
            "token": "eyJ1c2VyX2lkIjoibmVsNWFLIiwidXNlcl90eXBlIjoxLCJkZXZpY2VfaWQiOiIxMjM0NTY3ODljdXMiLCJpYXQiOjE3MDA4MTQ4OTMsImV4cCI6MTcwODU5MDg5M30",
            "profile_img_filename": "http://localhost:4200/image/default_user.png"
        });

        const successResponseObj = { ...successResponse };
        successResponseObj.response = await loginResponse();

        commonHelpers.prepareResponse.mockResolvedValue(successResponseObj);

        const result = await authService.normalSignupService(requestData, undefined, requestHeader);
        expect(result.status_code).toBe(200);
        expect(result.code).toBe(200);
        expect(result.response).toHaveProperty('token');
    });


    it('handle organizer social login success response', async () => {
        const requestData = {
            social_key: 'socialkey123',
            social_type: commonConstants.SOCIAL_TYPE.FACEBOOK,
            social_email: 'organizer.social@gmail.com',
            user_type: commonConstants.USER_TYPE.ORGANIZER
        };

        // Mock authModel.isEmailExist
        await authModel.isEmailExist.mockResolvedValue(undefined)

        // Mock authModel.fetchSocialUserData
        await authModel.fetchSocialUserData.mockResolvedValue({
            user_id: 4,
            user_type: requestData.user_type,
            status: commonConstants.STATUS.ACTIVE,
            is_deleted: commonConstants.STATUS.NOT_DELETED,
        });

        // Mock social signup success response
        const loginResponse = await commonHelpers.getLoginResponse.mockResolvedValue({
            "email": "organizer.social@gmail.com",
            "token": "eyJ1c2VyX2lkIjoia2F6WWVKIiwidXNlcl90eXBlIjoyLCJkZXZpY2VfaWQiOiIxMjM0NTY3ODkqKioiLCJvcmdhbml6YXRpb25faWQiOiJtZXAyYk0iLCJpYXQiOjE3MDA2NDI3NzcsImV4cCI6MTcwODQxODc3N30",
            "profile_img_filename": "http://localhost:4200/image/default_user.png"
        });

        const successResponseObj = { ...successResponse };
        successResponseObj.response = await loginResponse();

        commonHelpers.prepareResponse.mockResolvedValue(successResponseObj);

        const result = await authService.normalSignupService(requestData, undefined, requestHeader);
        expect(result.status_code).toBe(200);
        expect(result.code).toBe(200);
        expect(result.response).toHaveProperty('token');
    });


    it('handle customer normal signup success response', async () => {
        // prepare requestData
        const requestData = {
            'user_type': commonConstants.USER_TYPE.CUSTOMER,
        }

        // Mock the behavior of authModel.isEmailExist to return user data
        await authModel.isEmailExist.mockResolvedValue(undefined);

        // Mock authModel.fetchLoginResponseDetails to get user details
        await authModel.fetchLoginResponseDetails.mockResolvedValue({
            id: 1,
            user_type: commonConstants.USER_TYPE.CUSTOMER
        });

        // Mock the behavior of commonHelpers.getLoginResponse 
        const loginResponse = await commonHelpers.getLoginResponse.mockResolvedValue({
            "email": "user.customer@gmail.com",
            "token": "eyJ1c2VyX2lkIjoibmVsNWFLIiwidXNlcl90eXBlIjoxLCJkZXZpY2VfaWQiOiIxMjM0NTY3ODljdXMiLCJpYXQiOjE3MDA4MTQ4OTMsImV4cCI6MTcwODU5MDg5M30",
            "profile_img_filename": "http://localhost:4200/image/default_user.png"
        });

        const successResponseObj = { ...successResponse };
        successResponseObj.response = await loginResponse();

        commonHelpers.prepareResponse.mockResolvedValue(successResponseObj);

        const result = await authService.normalSignupService(requestData, undefined, requestHeader);
        expect(result.status_code).toBe(200);
        expect(result.code).toBe(200);
        expect(result.response).toHaveProperty('token');
    });


    it('handle organizer normal signup success response', async () => {
        const requestData = {
            'user_type': commonConstants.USER_TYPE.ORGANIZER,
            'email': 'john@gmail.com',
            'password': 'Abc@123',
            'organization_name': 'example event',
        }

        // Mock the behavior of authModel.isEmailExist to return user data
        await authModel.isEmailExist.mockResolvedValue(undefined);

        // Mock the user ID returned by signupOrganizer
        await authModel.signupOrganizer.mockResolvedValue(2);

        // Mock the organization ID returned by createOrganization
        await authModel.createOrganization.mockResolvedValue(1);

        // mock setOrganizationIdInUsers function to save organization id successfully
        await authModel.setOrganizationIdInUsers.mockResolvedValue(true);

        // mock the unique number generated
        commonHelpers.generateUniqueID.mockResolvedValue('a1e550af-4dd9-490c-cfc42127caf8');

        // mock createStaffMember function ot save staff data
        await authModel.createStaffMember.mockResolvedValue(true);

        // mock organizationName.replace to replace space to underscore
        requestData.email = `example_event@example.com`;

        // mock the random password generated for default user
        await commonHelpers.getRandomPassword.mockResolvedValue('asd!#12');

        // mock encrypted passwrd
        await passwordHash.cryptPassword.mockResolvedValue('$2a$10$XDMlXfLMMPOu07hGV6IIsuJxI3wLSMzmMJojpSMc3RMqIn');

        // set default user status inactive
        await authModel.setUserStatusInactive.mockResolvedValue(true);

        // Mock the behavior of authModel.fetchLoginResponseDetails to get user details
        await authModel.fetchLoginResponseDetails.mockResolvedValue({
            id: 2,
            user_type: commonConstants.USER_TYPE.ORGANIZER,
            organization_id: 1
        });

        // Mock authModel.fetchOrganizationId to return organization id
        await authModel.fetchOrganizationId.mockResolvedValue({ organization_id: 1 })

        // Mock the behavior of commonHelpers.getLoginResponse to get login response
        const loginResponse = await commonHelpers.getLoginResponse.mockResolvedValue({
            "email": "user.organizer@gmail.com",
            "token": "eyJ1c2VyX2lkIjoia2F6WWVKIiwidXNlcl90eXBlIjoyLCJkZXZpY2VfaWQiOiIxMjM0NTY3ODkqKioiLCJvcmdhbml6YXRpb25faWQiOiJtZXAyYk0iLCJpYXQiOjE3MDA2NDI3NzcsImV4cCI6MTcwODQxODc3N30",
            "profile_img_filename": "http://localhost:4200/image/default_user.png"
        });

        const successResponseObj = { ...successResponse };
        successResponseObj.response = await loginResponse();

        commonHelpers.prepareResponse.mockResolvedValue(successResponseObj);

        const result = await authService.normalSignupService(requestData, undefined, requestHeader);
        expect(result.status_code).toBe(200);
        expect(result.code).toBe(200);
        expect(result.response).toHaveProperty('token');

    });


    it('handle alredy registered email link with social account', async () => {
        const requestData = {
            social_key: 'socialkey123',
            social_type: commonConstants.SOCIAL_TYPE.GOOGLE,
            social_email: 'customer.social@gmail.com',
            user_type: commonConstants.USER_TYPE.CUSTOMER
        };

        // Mock authModel.isEmailExist to fetch user details
        await authModel.isEmailExist.mockResolvedValue({
            status: commonConstants.STATUS.ACTIVE,
            is_deleted: commonConstants.STATUS.NOT_DELETED,
        });

        // Mock authModel.fetchSocialUserData to fetch user's social details
        await authModel.fetchSocialUserData.mockResolvedValue(undefined);

        // Mock social signup success response
        const loginResponse = await commonHelpers.getLoginResponse.mockResolvedValue({
            "email": "customer.social@gmail.com",
            "token": "eyJ1c2VyX2lkIjoibmVsNWFLIiwidXNlcl90eXBlIjoxLCJkZXZpY2VfaWQiOiIxMjM0NTY3ODljdXMiLCJpYXQiOjE3MDA4MTQ4OTMsImV4cCI6MTcwODU5MDg5M30",
            "profile_img_filename": "http://localhost:4200/image/default_user.png"
        });

        const successResponseObj = { ...successResponse };
        successResponseObj.response = await loginResponse();

        commonHelpers.prepareResponse.mockResolvedValue(successResponseObj);

        const result = await authService.normalSignupService(requestData, undefined, requestHeader);
        expect(result.status_code).toBe(200);
        expect(result.code).toBe(200);
        expect(result.response).toHaveProperty('token');
    });


    it('handle error received in catch block', async () => {
        const requestData = {};
        // Mock the behavior of AuthModelObj to return user data
        await authModel.isEmailExist.mockRejectedValue(new Error('Internal Server Error'));

        commonHelpers.prepareResponse.mockResolvedValue(internalServerError);
        const result = await authService.normalSignupService(requestData, undefined, requestHeader);
        expect(result.status_code).toBe(500);
        expect(result).toHaveProperty('code');
        expect(result.code).toBe(500);
    });


    it('handle scanner normal-signup success response', async () => {
        const requestData = {
            'password': 'user@123',
            'user_type': 3,
            'secret_code': '7ee5fc87d64631d4a94ee5f762f2710f359425ba84895a918a60b92b42749e00dd6da94345ad461671c3e9ec3c65ab1cab9a47624d80815016f7d8229ee5a9a6d300f2453d1f76a4e6f4535f4eeb868d3c6e03c6ea1bc9e3497f5e39deb8f613f6cf8e720ea48b88957b70175348d224466c68cdc0932c1e6b48831431eff37d'
        };

        // mock isEmailExist function to check email existance
        authModel.isEmailExist.mockResolvedValue(undefined);

        // mock cryptPassword funtion to get encrypt password
        passwordHash.cryptPassword.mockResolvedValue('$2a$10$XDMlXfLMMPOu07hGV6IIsuJxI3wLSMzmMJojpSMc3RMqIn')

        // mock fetchLoginResponseDetails function to get user data
        authModel.fetchLoginResponseDetails.mockResolvedValue({
            id: 5,
            user_type: commonConstants.USER_TYPE.SCANNER,
            organization_id: 1
        });

        // Mock the behavior of commonHelpers.getLoginResponse to get login response
        const loginResponse = await commonHelpers.getLoginResponse.mockResolvedValue({
            "email": "user.organizer@gmail.com",
            "token": "eyJ1c2VyX2lkIjoia2F6WWVKIiwidXNlcl90eXBlIjoyLCJkZXZpY2VfaWQiOiIxMjM0NTY3ODkqKioiLCJvcmdhbml6YXRpb25faWQiOiJtZXAyYk0iLCJpYXQiOjE3MDA2NDI3NzcsImV4cCI6MTcwODQxODc3N30",
            "profile_img_filename": "http://localhost:4200/image/default_user.png"
        });

        const successResponseObj = { ...successResponse };
        successResponseObj.response = await loginResponse();

        commonHelpers.prepareResponse.mockResolvedValue(successResponseObj);
        const result = await authService.normalSignupService(requestData, undefined, requestHeader);
        expect(result.status_code).toBe(200);
        expect(result.code).toBe(200);
        expect(result.response).toHaveProperty('token');
    });
});


describe('unit testing for authService/forgotPasswordService', () => {
    const requestData = {
        email: 'user.customer@gmail.com',
        user_type: commonConstants.USER_TYPE.CUSTOMER
    }

    it('handle success response', async () => {

        // Mocking the response from authModel.isEmailExist
        authModel.isEmailExist.mockResolvedValue({
            status: commonConstants.STATUS.ACTIVE,
            is_deleted: commonConstants.STATUS.NOT_DELETED
        });

        // Mocking commonHelpers.getOtp to get verification code
        commonHelpers.getOtp.mockResolvedValue(1234);

        // Mocking Email.sendEmail to code sent successfully
        Email.sendEmail.mockResolvedValue({
            status: true
        });

        authModel.updateForgotCode.mockResolvedValue(true);

        // Mocking JwtAuthSecurity.generateJwtToken to get token
        const token = await JwtAuthSecurity.generateJwtToken.mockResolvedValue('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX3R5cGUiOjEsImVtYWlsIjoidXNlci5jdXN0b21lckBnbWFpbC5jb20iLCJpYXQiOjE3MDE4NTMxODcsImV4cCI6MTcwOTYyOTE4N30.y6gLnyfjIiLPCTlL57b6KjWRFAlMscbMOdkENWZfCHw');

        const successResponseObj = { ...successResponse };
        successResponseObj.response = { 'token': await token() };
        commonHelpers.prepareResponse.mockResolvedValue(successResponseObj);

        // Calling the actual function to be tested
        const result = await authService.forgotPasswordService(requestData, requestHeader);
        expect(result.status_code).toBe(200);
        expect(result.code).toBe(200);
        expect(result).toHaveProperty('response');
        expect(result.response).toHaveProperty('token');
    });

    it('handles cases where the email is not sent', async () => {

        // Mocking the response from authModel.isEmailExist
        await authModel.isEmailExist.mockResolvedValue({
            status: commonConstants.STATUS.ACTIVE,
            is_deleted: commonConstants.STATUS.NOT_DELETED
        });

        // Mocking commonHelpers.getOtp to return a verification code
        commonHelpers.getOtp.mockResolvedValue(1234);

        // Mocking Email.sendEmail to simulate a failed email sending
        await Email.sendEmail.mockResolvedValue({
            status: false
        });

        // Mocking commonHelpers.getResponseCode to get response code
        commonHelpers.getResponseCode.mockResolvedValue(123);

        // Calling the actual function to be tested
        const result = await authService.forgotPasswordService(requestData, requestHeader);

        //checking expected response 
        expect(result.status_code).toBe(417);
        expect(result.code).toBe(123);
    });

    it('handle error received in catch block', async () => {
        const requestData = {};
        // Mock the behavior of AuthModelObj to return user data
        await authModel.isEmailExist.mockRejectedValue(new Error('Internal Server Error'));
        commonHelpers.prepareResponse.mockResolvedValue(internalServerError);

        const result = await authService.forgotPasswordService(requestData, requestHeader);
        // verify result
        expect(result.status_code).toBe(500);
        expect(result.code).toBe(500);
    });
});


describe('unit testing for authService/resetPassword', () => {
    const requestData = {
        user_type: commonConstants.USER_TYPE.CUSTOMER,
        code: 1234,
        new_password: 'user@123',
        token: 'eyJ1c2VyX3R5cGUiOjMsImVtYWlsIjoic2Nhbm5lcjAyQG1haWxpbmF0b3IuY29tIiwiaWF0IjoxNzAwODI5OTg4LCJleHAiOjE3MDg2MDU5ODh9'
    }

    it('handel token expire response', async () => {
        // Mocking commonHelpers.verifyJwtTokenData to decode token
        await commonHelpers.verifyJwtTokenData.mockResolvedValue(undefined);

        const badRequestResponseObj = { ...badRequestResponse };
        badRequestResponseObj.code = 127;
        // Mocking commonHelpers.getResponseCode to get response code
        commonHelpers.prepareResponse.mockResolvedValue(badRequestResponseObj);

        const result = await authService.resetPassword(requestData);
        expect(result.status_code).toBe(400);
        expect(result.code).toBe(127);
    });


    it('handel user type not match response', async () => {
        // Mock verifyJwtTokenData to decode token
        await commonHelpers.verifyJwtTokenData.mockResolvedValue({
            user_type: commonConstants.USER_TYPE.ORGANIZER,
            email: 'user.customer@gmail.com'
        });

        const badRequestResponseObj = { ...badRequestResponse };
        badRequestResponseObj.code = 124;
        // Mocking commonHelpers.prepareResponse to get response code
        commonHelpers.prepareResponse.mockResolvedValue(badRequestResponseObj);


        const result = await authService.resetPassword(requestData);
        expect(result.status_code).toBe(400);
        expect(result.code).toBe(124);
    });


    it('handel verification code not match response', async () => {
        // Mock verifyJwtTokenData to decode token
        await commonHelpers.verifyJwtTokenData.mockResolvedValue({
            user_type: commonConstants.USER_TYPE.CUSTOMER,
            email: 'user.customer@gmail.com'
        });

        // Mock authModel.isEmailExist to get user details
        await authModel.isEmailExist.mockResolvedValue({
            forgot_pass_code: 1235
        })

        // Mock setNewPassword to set new password
        await authModel.setNewPassword.mockResolvedValue(true);

        // Mocking commonHelpers.getResponseCode to get response code
        const badRequestResponseObj = { ...badRequestResponse };
        badRequestResponseObj.code = 125;
        // Mocking commonHelpers.prepareResponse to get response code
        commonHelpers.prepareResponse.mockResolvedValue(badRequestResponseObj);

        const result = await authService.resetPassword(requestData);
        expect(result.status_code).toBe(400);
        expect(result.code).toBe(125);
    });


    it('handel success response', async () => {
        // Mock verifyJwtTokenData to decode token
        await commonHelpers.verifyJwtTokenData.mockResolvedValue({
            user_type: commonConstants.USER_TYPE.CUSTOMER,
            email: 'user.customer@gmail.com'
        });

        // Mock authModel.isEmailExist to get user details
        await authModel.isEmailExist.mockResolvedValue({
            forgot_pass_code: 1234
        })

        // Mock setNewPassword to set new password
        await authModel.setNewPassword.mockResolvedValue(true);


        // Mocking commonHelpers.getResponseCode to get response code
        commonHelpers.prepareResponse.mockResolvedValue(successResponse);

        const result = await authService.resetPassword(requestData);
        expect(result.status_code).toBe(200);
        expect(result.code).toBe(200);
        expect(result).toHaveProperty('response');
    });


    it('handle error received in catch block', async () => {
        // Mock the behavior of AuthModelObj to return user data
        await authModel.isEmailExist.mockRejectedValue(new Error('Internal Server Error'));
        commonHelpers.prepareResponse.mockResolvedValue(internalServerError);

        const result = await authService.resetPassword(requestData);
        expect(result.status_code).toBe(500);
        expect(result).toHaveProperty('code');
        expect(result.code).toBe(500);
    });
});


describe('unit testing for authService/getProfileImg', () => {
    const requestData = {
        email: 'user.customer@gmail.com',
        user_type: commonConstants.USER_TYPE.CUSTOMER
    }

    it('handles cases where get profile image successfully', async () => {
        // Mocking authModel.isEmailExist to get user data
        authModel.isEmailExist.mockResolvedValue({
            status: commonConstants.STATUS.ACTIVE,
            is_deleted: commonConstants.STATUS.NOT_DELETED
        });

        const successResponseObj = { ...successResponse };
        successResponseObj.response = { 'profile_image': 'https://passhub.net/user-images/defaltImg.png' }
        // Mocking commonHelpers.getResponseCode to get success response code
        commonHelpers.prepareResponse.mockResolvedValue(successResponseObj);

        // Calling the actual function to be tested
        const result = await authService.getProfileImg(requestData, requestHeader);

        expect(result.status_code).toBe(200);
        expect(result.code).toBe(200);
        expect(result).toHaveProperty('response');
        expect(result.response).toHaveProperty('profile_image');
    });


    it('handles cases when details not match', async () => {
        // Mocking authModel.isEmailExist to get user data
        authModel.isEmailExist.mockResolvedValue(undefined);

        const badRequestResponseObj = { ...badRequestResponse };
        badRequestResponseObj.code = 112
        // Mocking commonHelpers.getResponseCode to get success response code
        commonHelpers.prepareResponse.mockResolvedValue(badRequestResponseObj);

        // Calling the actual function to be tested
        const result = await authService.getProfileImg(requestData, requestHeader);
        expect(result.status_code).toBe(400);
        expect(result.code).toBe(112);
    });


    it('handle error received in catch block', async () => {
        const requestData = {};
        // Mock the behavior of AuthModelObj to return user data
        await authModel.isEmailExist.mockRejectedValue(new Error('Internal Server Error'));
        commonHelpers.prepareResponse.mockResolvedValue(internalServerError);

        const result = await authService.getProfileImg(requestData, requestHeader);
        expect(result.status_code).toBe(500);
        expect(result).toHaveProperty('code');
        expect(result.code).toBe(500);
    });
});


describe('unit testing for authService/refreshToken', () => {

    const tokenDecodedObj = {
        "user_id": "lejRej",
        "device_id": "12345",
        "is_refresh_token": true
    }

    it('handles success response', async () => {

        // mock varify refresh token
        Jwt.verify.mockResolvedValue(tokenDecodedObj);

        // mock user decoded id
        commonHelpers.decrypt.mockResolvedValue(1);

        // mock fetchLoginResponseDetails function to get user details
        authModel.fetchLoginResponseDetails.mockResolvedValue({
            id: 1,
            user_type: commonConstants.USER_TYPE.CUSTOMER
        });

        // mock generateJwtToken function to get JWT token
        JwtAuthSecurity.generateJwtToken.mockResolvedValue('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoibGVqUmVqIiwidXNlcl90eXBlIjoxLCJkZXZpY2VfaWQiOiIxMjM0NSIsImlhdCI6MTcxMjI0MDMwOCwiZXhwIjoxNzEyNDk5NTA4fQ.VRYDPXGR2w3Pkw5j-TZ4IFnlXkY9Rz7Y8eRPyj0kzyA');

        // mock getTokenExpireTime to get token expire date time
        commonHelpers.getTokenExpireTime.mockResolvedValue({
            tokenExpireDateTime: '2024-04-07T14:18:28.000Z',
            tokenExpireMinutes: 4320
        })

        const successResponseObj = { ...successResponse };
        successResponseObj.response = {
            'token': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoibGVqUmVqIiwidXNlcl90eXBlIjoxLCJkZXZpY2VfaWQiOiIxMjM0NSIsImlhdCI6MTcxMjI0MDMzMSwiZXhwIjoxNzEyNDk5NTMxfQ.orBBWVDR5Dj7jYo0TByB_xcCUvnEQ8muaD1XVpqcnko',
            'token_expire_time': {
                tokenExpireDateTime: '2024-04-07T14:18:51.000Z',
                tokenExpireMinutes: 4320
            }
        }

        // Mocking commonHelpers.getResponseCode to get success response code
        commonHelpers.prepareResponse.mockResolvedValue(successResponseObj);

        // Calling the actual function to be tested
        const result = await authService.refreshToken(requestHeader);

        expect(result.status_code).toBe(200);
        expect(result.code).toBe(200);
        expect(result).toHaveProperty('response');
    });


    it('handles token expire and logout response', async () => {

        // Mock verify function to throw JsonWebTokenError
        Jwt.verify.mockImplementation(() => {
            throw new Error('TokenExpiredError: invalid signature');
        });

        // mock jwt.decode function to get data from expired token
        Jwt.decode.mockResolvedValue(tokenDecodedObj);


        // mock authModel.updateHeader function to reset headers
        authModel.updateHeader.mockResolvedValue(true);

        const badRequestResponseObj = { ...badRequestResponse };
        badRequestResponseObj.code = 104;

        // getting error in catch block mock response to token creation failed
        commonHelpers.prepareResponse.mockResolvedValue(badRequestResponseObj);

        // Calling the actual function to be tested
        const result = await authService.refreshToken(requestHeader);

        // verify result
        expect(result.status_code).toBe(400);
        expect(result.code).toBe(104);

    })

    it('handles token renew failed response', async () => {

        // Mock verify function to throw JsonWebTokenError
        Jwt.verify.mockImplementation(() => {
            throw new Error('JsonWebTokenError: invalid signature');
        });

        const badRequestResponseObj = { ...badRequestResponse };
        badRequestResponseObj.code = 165;

        // getting error in catch block mock response to token creation failed
        commonHelpers.prepareResponse.mockResolvedValue(badRequestResponseObj);

        // Calling the actual function to be tested
        const result = await authService.refreshToken(requestHeader);

        // verify result
        expect(result.status_code).toBe(400);
        expect(result.code).toBe(165);
    })
})


describe('unit testing for authService/checkStaffEncryptedDetails', () => {
    const encryptedKey = '7ee5fc87d64631d4a94ee5f762f2710f359425ba84895a918a60b92b42749e00dd6da94345ad461671c3e9ec3c65ab1cab9a47624d80815016f7d8229ee5a9a6d300f2453d1f76a4e6f4535f4eeb868d3c6e03c6ea1bc9e3497f5e39deb8f613f6cf8e720ea48b88957b70175348d224466c68cdc0932c1e6b48831431eff37d'
    const decryptedData = { unique_record_id: 'ad315d3e-a9cc-414c-b606-67fe5137b9b9' };

    it('encrypted details verify successfully', async () => {
        // mock customDecrypt function to varify secrate code
        commonHelpers.customDecrypt.mockResolvedValue({
            'status': true,
            'decrypted': JSON.stringify(decryptedData)
        });

        // mock checkIsUniqueRecordIdUsed to check existance of unique recored
        authModel.checkIsUniqueRecordIdUsed.mockResolvedValue({ organization_id: 1 });

        // Calling the actual function to be tested
        const result = await authService.checkStaffEncryptedDetails(encryptedKey);

        // verify result
        expect(result).toEqual({ 'decrypt_data': decryptedData, 'organization_id': 1 });
    });

    it('if link alredy used', async () => {
        // mock customDecrypt function to varify secrate code
        commonHelpers.customDecrypt.mockResolvedValue({
            'status': true,
            'decrypted': JSON.stringify(decryptedData)
        });

        // mock checkIsUniqueRecordIdUsed to check existance of unique recored
        authModel.checkIsUniqueRecordIdUsed.mockResolvedValue(undefined);


        const badRequestResponseObj = { ...badRequestResponse };
        badRequestResponseObj.code = 156

        // mock bad request response
        commonHelpers.prepareResponse.mockResolvedValue(badRequestResponseObj);

        // Calling the actual function to be tested
        const result = await authService.checkStaffEncryptedDetails(encryptedKey);

        // verify result
        expect(result.status_code).toBe(400);
        expect(result.code).toBe(156);

    });

    it('if provide invalid secret code', async () => {
        // mock customDecrypt function to varify secrate code
        commonHelpers.customDecrypt.mockResolvedValue({
            'status': false,
            'message': 'invalid encrypted data'
        });

        const badRequestResponseObj = { ...badRequestResponse };
        badRequestResponseObj.code = 155

        // mock bad request response
        commonHelpers.prepareResponse.mockResolvedValue(badRequestResponseObj);

        // Calling the actual function to be tested
        const result = await authService.checkStaffEncryptedDetails(encryptedKey);

        // verify result
        expect(result.status_code).toBe(400);
        expect(result.code).toBe(155);
    });

    it('if function throw internal server error', async () => {
        // mock customDecrypt function to varify secrate code
        commonHelpers.customDecrypt.mockRejectedValue({
            'status': false,
            'message': 'invalid encrypted data'
        });

        // mock checkIsUniqueRecordIdUsed to check existance of unique recored
        authModel.checkIsUniqueRecordIdUsed.mockResolvedValue(new Error('Internal Server Error'));

        // mock bad request response
        commonHelpers.prepareResponse.mockResolvedValue(internalServerError);


        // Calling the actual function to be tested
        const result = await authService.checkStaffEncryptedDetails(encryptedKey);

        // verify result
        expect(result.status_code).toBe(500);
        expect(result.code).toBe(500);
    });

})


describe('unit testing for authService/createScanner', () => {
    const requestData = {
        organizationId: 'org123',
        email: 'test@example.com',
        first_name: 'John',
        last_name: 'Doe',
        signup_type: 'email',
        decrypt_secret_code: {
            unique_record_id: ''
        }
    };
    const requestHeader = {
        'device-id': 'device123',
        'device-token': 'token123',
        'device-type': 'mobile',
    };
    const returnUserId = 3,
        profileImgName = null,
        cryptPassword = null;

    it('Create a scanner and return the user ID', async () => {
        // mock date time function
        DateTimeUtil.getCurrentTimeObjForDB.mockResolvedValue("2024-04-09 05:46:21");

        // mock authModel.signupScanner function and return id
        authModel.signupScanner.mockResolvedValue(returnUserId);

        // mock authModel.addMemberUserId function to update member id
        const addMemberUserIdMock = authModel.addMemberUserId.mockResolvedValue(true);


        // call the actual functoin 
        const result = await authService.createScanner(requestData, requestHeader, profileImgName, cryptPassword);

        // verify result
        expect(addMemberUserIdMock).toHaveBeenCalledWith({
            uniqueRecordId: requestData.decrypt_secret_code.unique_record_id,
            memberUserId: returnUserId,
        });
        expect(result).toEqual({ userId: returnUserId });
    });

    it('handle internal server error response', async () => {
        // mock authModel.signupScanner function to get server error
        authModel.signupScanner.mockRejectedValue(new Error('Internal Server Error'));

        // call the actual functoin 
        const result = await authService.createScanner(requestData, requestHeader, profileImgName, cryptPassword);

        // verify result
        expect(result.status_code).toBe(500);
        expect(result.code).toBe(500);
    });
})


describe('unit testing for auth/createCustomerUser', () => {
    const requestData = {
        'email': 'robin@gmail.com',
        'first_name': 'robin',
        'last_name': '',
    }, 
    signupType = 2;

    it('handle internal server error', async () => {
        // mock date time function
        DateTimeUtil.getCurrentTimeObjForDB.mockResolvedValue('2024-04-09 05:46:21');

        // mock signupCustomer function to get internal server error
        authModel.signupCustomer.mockRejectedValue(new Error('Internal server error'));

        // call the actual functoin 
        const result = await authService.createCustomerUser(requestHeader, requestData, signupType,);
        // verify result
        expect(result.status_code).toBe(500);
        expect(result.code).toBe(500);
    });
})