class authController {

    constructor({ authService, locationService, responseHandler }) {
        this.authService = authService;
        this.locationService = locationService;
        this.responseHandler = responseHandler
    }

    async handleRequest(req, res, serviceCall) {
        try {
            const returnData = await serviceCall();
            await this.responseHandler.handleServiceResponse(req, res, returnData);
        } catch (error) {
            await this.responseHandler.handleServiceResponse(req, res, {
                status_code: 500,
                code: 500,
                response: {}
            });
        }
    }

    async sendOtp(req, res) {
        await this.handleRequest(req, res, () => this.authService.sendOtpService(req.body));
    }

    async verifyOtp(req, res) {
        await this.handleRequest(req, res, () => this.authService.verifyOtp(req.body, req.headers));
    }

    async refreshToken(req, res) {
        await this.handleRequest(req, res, () => this.authService.refreshTokenService(req.body, req.headers));
    }

    async verifySocial(req, res) {
        await this.handleRequest(req, res, () => this.authService.verifySocialService(req.body, req.headers));
    }

    async getCountryList(req, res) {
        await this.handleRequest(req, res, () => this.locationService.getCountryList(req.query));
    }

    async getStateList(req, res) {
        await this.handleRequest(req, res, () => this.locationService.getStateList(req.query));
    }

    async getDistrictList(req, res) {
        await this.handleRequest(req, res, () => this.locationService.getDistrictList(req.query));
    }

    async signUp(req, res) {
        await this.handleRequest(req, res, () => this.authService.signUpService(req.body, req.headers));
    }
}

module.exports = authController;
