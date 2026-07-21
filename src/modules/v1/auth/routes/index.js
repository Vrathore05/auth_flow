import { Router } from "express";
import { verifyOtpValidator } from "!/auth/validators/verifyOtpValidator";
import { sendOtpValidator } from "!/auth/validators/sendOtpValidator";
import { signUpValidator } from "!/auth/validators/signUpValidator";
import { refreshTokenValidator } from "!/auth/validators/refreshTokenValidator";
import { verifySocialValidator } from "!/auth/validators/verifySocialValidator";

const auth = new Router();

const container = require('~/dependency'),
        authController = container.resolve("authController"),
        checkApiHeaders = container.resolve("checkApiHeaders");

auth.post('/sendOtp', checkApiHeaders, sendOtpValidator, (req, res, next) => { authController.sendOtp(req, res, next); });

auth.post('/verifyOtp', checkApiHeaders, verifyOtpValidator, (req, res, next) => { authController.verifyOtp(req, res, next); });

auth.post('/verifySocial', checkApiHeaders, verifySocialValidator, (req, res, next) => { authController.verifySocial(req, res, next); });

auth.post('/refreshToken', checkApiHeaders, refreshTokenValidator, (req, res, next) => { authController.refreshToken(req, res, next); });

auth.get('/getCountryList', checkApiHeaders, (req, res, next) => { authController.getCountryList(req, res, next); });

auth.get('/getStateList', checkApiHeaders, (req, res, next) => { authController.getStateList(req, res, next); });
 
auth.get('/getDistrictList', checkApiHeaders, (req, res, next) => { authController.getDistrictList(req, res, next); });
 
auth.post('/signUp', checkApiHeaders, signUpValidator, (req, res, next) => { authController.signUp(req, res, next); });

export { auth };
