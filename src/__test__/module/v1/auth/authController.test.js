import path from "path";
import { LocalStorage } from "node-localstorage";
var localStorage = new LocalStorage(path.join(process.cwd(), 'src/__test__/localStorage')),
    successResponse = JSON.parse(localStorage.getItem('responseObjects')).successResponse,
    badRequestResponse = JSON.parse(localStorage.getItem('responseObjects')).badRequestResponse,
    internalServerError = JSON.parse(localStorage.getItem('responseObjects')).internalServerError;

// import the dependency
const container = require('~/dependency'),
    authController = container.resolve("authController"),
    authService = container.resolve("authService"),
    responseHandler = container.resolve("responseHandler");

// Import and mock dependencies
jest.mock('../../../../modules/v1/auth/services/authService');
jest.mock('../../../../middlewares/responseHandler');

// Common test data
const req = { body: {}, headers: {} };
const res = {};

describe('unit testing for authController/login', () => {

    it('handle a successful login response', async () => {
        // Mock the authService's normalLoginService
        await authService.normalLoginService.mockResolvedValue(successResponse);
        await authController.login(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, successResponse);
    });

    it('handle bad request response', async () => {
        // Mock the authService's normalLoginService
        await authService.normalLoginService.mockResolvedValue(badRequestResponse);
        await authController.login(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, badRequestResponse);
    });

    it('should handle internal server error', async () => {
        await authService.normalLoginService.mockResolvedValue(internalServerError);
        await authController.login(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, internalServerError);
    });
});


describe('unit testing for authController/normalSignup', () => {

    it('handle a successful signup response', async () => {
        // Mock the authService.normalSignupService
        await authService.normalSignupService.mockResolvedValue(successResponse);
        await authController.normalSignup(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, successResponse);
    });

    it('handle bad request response', async () => {
        // Mock the authService.normalSignupService
        await authService.normalSignupService.mockResolvedValue(badRequestResponse);
        await authController.normalSignup(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, badRequestResponse);
    });

    it('should handle internal server error', async () => {
        await authService.normalSignupService.mockResolvedValue(internalServerError);
        await authController.normalSignup(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, internalServerError);
    });
});


describe('unit testing for authController/forgotPassword', () => {

    it('handle success response', async () => {
        // Mock forgotPasswordService to return success response
        await authService.forgotPasswordService.mockResolvedValue(successResponse);
        await authController.forgotPassword(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, successResponse);
    });

    it('handle expectation failed response', async () => {
        // Mock forgotPasswordService 
        await authService.forgotPasswordService.mockResolvedValue(badRequestResponse);
        await authController.forgotPassword(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, badRequestResponse);

    });

    it('handle bad request response', async () => {
        // Mock forgotPasswordService to return bad request response
        await authService.forgotPasswordService.mockResolvedValue(badRequestResponse);
        await authController.forgotPassword(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, badRequestResponse);
    });

    it('should handle internal server error', async () => {
        // Mock forgotPasswordService to return internal server error
        await authService.forgotPasswordService.mockResolvedValue(internalServerError);
        await authController.forgotPassword(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, internalServerError);
    });
});


describe('unit testing for authController/resetPassword', () => {

    it('handle success response', async () => {
        // Mock resetPassword to return success response
        await authService.resetPassword.mockResolvedValue(successResponse);
        await authController.resetPassword(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, successResponse);
    });

    it('handle bad request response', async () => {
        // Mock resetPassword to return bad request response
        await authService.resetPassword.mockResolvedValue(badRequestResponse);
        await authController.resetPassword(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, badRequestResponse);
    });

    it('should handle internal server error', async () => {
        // Mock resetPassword to return internal server error
        await authService.resetPassword.mockResolvedValue(internalServerError);
        await authController.resetPassword(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, internalServerError);
    });

});


describe('unit testing for authController/getProfileImg', () => {

    it('handle success response', async () => {
        // Mocking authService.getProfileImg to get success response
        await authService.getProfileImg.mockResolvedValue(successResponse);

        // Calling the actual function to be tested
        await authController.getProfileImg(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, successResponse);
    });

    it('handle bad request response', async () => {
        // Mock resetPassword to return bad request response
        await authService.getProfileImg.mockResolvedValue(badRequestResponse);

        // Calling the actual function to be tested
        await authController.getProfileImg(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, badRequestResponse);
    });

    it('should handle internal server error', async () => {
        // Mock getProfileImg to return internal server error
        await authService.getProfileImg.mockResolvedValue(internalServerError);

        // Calling the actual function to be tested
        await authController.getProfileImg(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, internalServerError);
    });

});


describe('unit testing for authController/refreshToken', () => {

    it('handle success response', async () => {
        // Mocking authService.refreshToken to get success response
        await authService.refreshToken.mockResolvedValue(successResponse);

        // Calling the actual function to be tested
        await authController.refreshToken(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, successResponse);
    });

    it('handle bad request response', async () => {
        // Mock resetPassword to return bad request response
        await authService.refreshToken.mockResolvedValue(badRequestResponse);

        // Calling the actual function to be tested
        await authController.refreshToken(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, badRequestResponse);
    });

    it('should handle internal server error', async () => {
        // Mock refreshToken to return internal server error
        await authService.refreshToken.mockResolvedValue(internalServerError);

        // Calling the actual function to be tested
        await authController.refreshToken(req, res);
        expect(responseHandler.handleServiceResponse).toHaveBeenCalledWith(req, res, internalServerError);
    });

});