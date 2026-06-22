import BaseModel from '~/models/BaseModel';
import commonHelpers from '~/helpers/commonHelpers';


const baseModelObj = new BaseModel();

export class commonServices {

    /*
     *check valid user login after jwt token validate then check user with device id 
     */
    async checkValidUserLogin(req) {
        try {
            let userId, deviceId, isExist;

            if (req.user.admin) {
                userId = await commonHelpers.decrypt(req.user.admin_id);
                req.user.admin_id = userId;
                deviceId = req.headers["device-id"];

            } else {
                userId = await commonHelpers.decrypt(req.user.user_id);
                req.user.user_id = userId;
                deviceId = req.user.device_id;

                if (req.user.organization_id) {
                    req.user.organization_id = await commonHelpers.decrypt(req.user.organization_id)
                }
            }

            // set condition for valid login.
            let query = {
                'id': userId,
                'device_id': deviceId
            }

            if (req.user.admin) {
                isExist = await baseModelObj.checkAdminExistWithDevice(query);
            } else {
                isExist = await baseModelObj.checkUserExistWithDevice(query);
            }

            // if user not exist return false else true
            return !isExist ? false : true;

        } catch (error) {
            return false;
        }
    }

}