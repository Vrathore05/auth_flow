import { Router } from "express";
import { loginValidator } from "!/auth/validators/loginValidator";
import { signupValidator } from "!/auth/validators/signupValidator";
import { forgotPasswordValidator } from "!/auth/validators/forgotPasswordValidator";
import { verifyOtpValidatior } from "!/auth/validators/verifyOtpValidatior";
import commonConstants from '~/constants/commonConstants';

// create object for auth controller routes
const auth = new Router();

// Import the container
const container = require('~/dependency'),
        authController = container.resolve("authController"),
        checkApiHeaders = container.resolve("checkApiHeaders");

/*
 * create routes for customer normal login method in authController
 */
auth.post('/customer/login', checkApiHeaders, (req, res, next) => {
        req.body.user_type = commonConstants.USER_TYPE.CUSTOMER
        next();
}, loginValidator, (req, res, next) => { authController.login(req, res, next); });


/*
 * create route for customer normal signup method in authController
 */
auth.post('/customer/signUp', checkApiHeaders, (req, res, next) => {
        req.body.user_type = commonConstants.USER_TYPE.CUSTOMER;
        next();
}, signupValidator, (req, res, next) => { authController.normalSignup(req, res, next); });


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
}, verifyOtpValidatior, (req, res, next) => { authController.resetPassword(req, res, next); });

/**
 *  get customer profile image without authentication
 */
auth.get("/customer/profile/:email", checkApiHeaders, (req, res, next) => {
        req.query.user_type = commonConstants.USER_TYPE.CUSTOMER;
        next(); // Continue to the controller
}, (req, res, next) => { authController.getProfileImg(req, res, next) });


export { auth };