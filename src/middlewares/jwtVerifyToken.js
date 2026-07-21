import Jwt from "jsonwebtoken";
import commonHelpers from '~/helpers/commonHelpers';
import commonConstants from "~/constants/commonConstants";
import { commonServices } from "~/services/commonServices";
import BaseModel from '~/models/BaseModel';
import tableConstants from '~/constants/tableConstants';

const commonServceObj = new commonServices();
const baseModelObj = new BaseModel();

const jwtVerifyToken = async (req, res, next) => {
    const token =
        req.body.token || req.query.token || req.headers["access-token"];

    if (!token) {
        const responseObj = {
            "code": commonHelpers.getResponseCode('ACCESS_TOKEN_REQUIRED'),
        };
        return res.status(403).json(responseObj);
    }

    try {
        const secretKey = commonConstants.JWT_SECRET_KEY;
        const decoded = Jwt.verify(token, secretKey);

        if (decoded.token_type && decoded.token_type !== commonConstants.TOKEN_TYPE.ACCESS) {
            const responseObj = {
                "code": commonHelpers.getResponseCode('INVALID_TOKEN'),
            };
            return res.status(401).json(responseObj);
        }

        if (!decoded.user_id || !decoded.device_id) {
            const responseObj = {
                "code": commonHelpers.getResponseCode('INVALID_TOKEN'),
            };
            return res.status(401).json(responseObj);
        }

        const userId = await commonHelpers.decrypt(decoded.user_id);

        const user = await baseModelObj.fetchObjWithSingleRecord(
            {
                id: userId,
                is_deleted: 0,
                status: 1
            },
            ['id'],
            tableConstants.USERS
        );

        if (!user) {
            const responseObj = {
                "code": commonHelpers.getResponseCode('INVALID_TOKEN'),
            };
            return res.status(401).json(responseObj);
        }

        const device = await baseModelObj.fetchUserDevice(userId, decoded.device_id);

        if (!device) {
            const responseObj = {
                "code": commonHelpers.getResponseCode('INVALID_TOKEN'),
            };
            return res.status(401).json(responseObj);
        }

        req.user = decoded;

        const isValid = await commonServceObj.checkValidUserLogin(req);

        if (!isValid) {
            const responseObj = {
                "code": commonHelpers.getResponseCode('INVALID_TOKEN'),
            };
            return res.status(401).json(responseObj);
        }
    } catch (err) {
        const responseObj = {
            "code": commonHelpers.getResponseCode('INVALID_TOKEN'),
        };
        return res.status(401).json(responseObj);
    }

    return next();
};

module.exports = jwtVerifyToken;
