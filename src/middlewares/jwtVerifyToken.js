import Jwt from "jsonwebtoken";
import commonHelpers from '~/helpers/commonHelpers';
import commonConstants from "~/constants/commonConstants";
import { commonServices } from "~/services/commonServices";
import BaseModel from '~/models/BaseModel';

const commonServceObj = new commonServices();
const baseModelObj = new BaseModel();

const jwtVerifyToken = async (req, res, next) => {
    const container = require('~/dependency');
       
    /*get jwt token from requet*/
    const token =
        req.body.token || req.query.token || req.headers["access-token"];

    /*set error message when token key not found*/
    if (!token) {
        const responseObj = {
            "code": commonHelpers.getResponseCode('ACCESS_TOKEN_REQUIRED'),
        };
        return res.status(403).json(responseObj);
    }

    try {
        // get jwt to secret key from azure
        const secretKey = commonConstants.JWT_SECRET_KEY;

        //verify token and add user key in response
        const decoded = Jwt.verify(token, secretKey);
        var deviceId = '';
        if (decoded.user_id) {
            // fetch device id from DB for API users.
            const userId = await commonHelpers.decrypt(decoded.user_id);
            deviceId = await baseModelObj.fetchUserDeviceId(userId);
        } else {
            // fetch device id from DB for ADMIN users.
            const userId = await commonHelpers.decrypt(decoded.admin_id);
            deviceId = await baseModelObj.fetchAdminDeviceId(userId);
        }

        // check device specific check if header device id and token device id not match then set invalid token
        if (decoded.device_id != deviceId.device_id) {
            const responseObj = {
                "code": commonHelpers.getResponseCode('INVALID_TOKEN'),
            };
            return res.status(401).json(responseObj);
        }
        // set user data in request data
        req.user = decoded;
        // check user login with current device id 
        const isValid = await commonServceObj.checkValidUserLogin(req);

        // if user not login wih current device id res response for invalid token
        if (!isValid) {

            const responseObj = {
                "code": commonHelpers.getResponseCode('INVALID_TOKEN'),
            };
            return res.status(401).json(responseObj);
        }
    } catch (err) {
        // return error message when token not valid
        const responseObj = {
            "code": commonHelpers.getResponseCode('INVALID_TOKEN'),
        };
        return res.status(401).json(responseObj);
    }

    return next();
};

module.exports = jwtVerifyToken;