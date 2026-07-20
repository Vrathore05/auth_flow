class authController {

    constructor({ authService, locationService, responseHandler }) {
        this.authService = authService;
        this.locationService = locationService;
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

    //get country list controller
    async getCountryList(req, res, next) {
        const returnData = await this.locationService.getCountryList(req.query);
        await this.responseHandler.handleServiceResponse(req, res, returnData);
    }

    //get state list controller
    async getStateList(req, res, next) {
        const returnData = await this.locationService.getStateList(req.query);
        await this.responseHandler.handleServiceResponse(req, res, returnData);
    }

    //get district list controller
    async getDistrictList(req, res, next) {
        const returnData = await this.locationService.getDistrictList(req.query);
        await this.responseHandler.handleServiceResponse(req, res, returnData);
    }

    // normal signup controller (OTP-verified)
    async signUp(req, res, next) {
        const returnData = await this.authService.signUpService(req.body, req.headers);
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

