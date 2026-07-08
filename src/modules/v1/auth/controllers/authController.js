class authController {

    constructor({ authService, responseHandler }) {
        this.authService = authService;
        this.responseHandler = responseHandler
    }

    // send OTP controller
    async sendOtp(req, res, next) {
        const returnData = await this.authService.sendOtpService(req.body);
        await this.responseHandler.handleServiceResponse(req, res, returnData);
    }

    //verify otp controller
    async verifyOtp(req, res, next) {
        const returnData = await this.authService.verifyOtp(req.body);
        await this.responseHandler.handleServiceResponse(req, res, returnData);
    }

    // login controller
    async login(req, res, next) {
        const returnData = await this.authService.normalLoginService(req.body, req.headers);
        await this.responseHandler.handleServiceResponse(req, res, returnData);
    }

    // normal & social signup controller
    async normalSignup(req, res, next) {
        const returnData = await this.authService.normalSignupService(req.body, req.files, req.headers);
        await this.responseHandler.handleServiceResponse(req, res, returnData);
    }

    //Forgot password through mail
    async forgotPassword(req, res, next) {
        const returnData = await this.authService.forgotPasswordService(req.body);
        await this.responseHandler.handleServiceResponse(req, res, returnData);
    }

    // Reset password
    async resetPassword(req, res, next) {
        const returnData = await this.authService.resetPassword(req.body);
        await this.responseHandler.handleServiceResponse(req, res, returnData);
    }

    // get user profile picture without authentication
    async getProfileImg(req, res, next) {
        const returnData = await this.authService.getProfileImg(req.query, req.params);
        await this.responseHandler.handleServiceResponse(req, res, returnData);
    }
}

module.exports = authController;

