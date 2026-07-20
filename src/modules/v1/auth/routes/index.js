import { Router } from "express";
import { loginValidator } from "!/auth/validators/loginValidator";
import { forgotPasswordValidator } from "!/auth/validators/forgotPasswordValidator";
import { verifyOtpValidator } from "!/auth/validators/verifyOtpValidator";
import { sendOtpValidator } from "!/auth/validators/sendOtpValidator";
import { signUpValidator } from "!/auth/validators/signUpValidator";
import commonConstants from '~/constants/commonConstants';

// create object for auth controller routes
const auth = new Router();

// Import the container
const container = require('~/dependency'),
        authController = container.resolve("authController"),
        checkApiHeaders = container.resolve("checkApiHeaders");

/*
 * create routes for send OTP method in authController
*/
auth.post('/sendOtp', checkApiHeaders, sendOtpValidator, (req, res, next) => { authController.sendOtp(req, res, next); });

/*
 * create routes for verify OTP method in authController
*/
auth.post('/verifyOtp', checkApiHeaders, verifyOtpValidator, (req, res, next) => { authController.verifyOtp(req, res, next); });

/**
 * create route for get country list
*/
auth.get('/getCountryList', checkApiHeaders, (req, res, next) => { authController.getCountryList(req, res, next); });

/**
 * create route for get state list
*/
auth.get('/getStateList', checkApiHeaders, (req, res, next) => { authController.getStateList(req, res, next); });
 
/**
 * create route for district list
*/
auth.get('/getDistrictList', checkApiHeaders, (req, res, next) => { authController.getDistrictList(req, res, next); });
 
/*
 * create route for normal signup (OTP-verified) method in authController
 */
auth.post('/signUp', checkApiHeaders, signUpValidator, (req, res, next) => { authController.signUp(req, res, next); });
/**
 * create route for forget password method in authController
 */
auth.post('/customer/forgotPassword', checkApiHeaders, (req, res, next) => {
        req.body.user_type = commonConstants.USER_TYPE.CUSTOMER;
        next();
}, forgotPasswordValidator, (req, res, next) => { authController.forgotPassword(req, res, next); });


/**
 * create route for verify forget password method in authController
 */
auth.post('/customer/resetPassword', checkApiHeaders, (req, res, next) => {
        req.body.user_type = commonConstants.USER_TYPE.CUSTOMER;
        next();
}, (req, res, next) => { authController.resetPassword(req, res, next); });

/**
 *  get customer profile image without authentication
 */
auth.get("/customer/profile/:email", checkApiHeaders, (req, res, next) => {
        req.query.user_type = commonConstants.USER_TYPE.CUSTOMER;
        next(); // Continue to the controller
}, (req, res, next) => { authController.getProfileImg(req, res, next) });


export { auth };
