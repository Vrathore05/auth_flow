import BaseModel from '~/models/BaseModel';
import commonHelpers from '~/helpers/commonHelpers';
import tableConstants from '~/constants/tableConstants';

const baseModelObj = new BaseModel();

export class commonServices {

    /*
     * Check valid user login after jwt token validate then check user with device id.
     */
    async checkValidUserLogin(req) {
        try {
            const userId = await commonHelpers.decrypt(req.user.user_id);
            req.user.user_id = userId;
            const deviceId = req.user.device_id;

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
                return false;
            }

            const device = await baseModelObj.checkUserExistWithDevice({
                id: userId,
                device_id: deviceId
            });

            return !!device;

        } catch (error) {
            return false;
        }
    }

}
