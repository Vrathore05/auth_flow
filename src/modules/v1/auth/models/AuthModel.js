import BaseModel from '~/models/BaseModel';

class AuthModel extends BaseModel {

    constructor({ db, logger}) {
        super();
        this.db = db;
        this.logger = logger;
    }

    /**
     *  Save organizer data.
     * @param {*} organizationData 
     * @returns 
     */
    async createOrganization(organizationData) {
        try {
            const { organization_name, organizer_id } = organizationData;
            
            var result = await this.db.raw('call create_organization(?,?, @return_id)', [
                organization_name,
                organizer_id
            ]).then(res => this.db.select(this.db.raw('@return_id as return_id')));

            return result[0].return_id;
        
        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }

    /**
     * Save organizer staff member data.
     * @param {*} staffData 
     * @returns 
     */
    async createStaffMember(staffData) {
        try {
            const { created_at, created_by, email, image_relative_path, member_user_id, name, organization_id, role, unique_record_id } = staffData;

            var result = await this.db.raw('call create_staff_member(?,?,?,?,?,?,?,?,?, @return_id)', [
                created_at,
                created_by,
                email,
                image_relative_path,
                member_user_id,
                name,
                organization_id,
                role,
                unique_record_id
            ]).then(res => this.db.select(this.db.raw('@return_id as return_id')));

            return result[0].return_id;

        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }

    /**
     * 
     * @param {*} query 
     * @returns 
     */
    async isEmailExist(query) {
        try {
            const queryResult = await this.db.raw(`CALL is_email_exist(?,?)`, [query.user_type, query.email]);
            return queryResult[0][0][0];

        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }

    /**
     * update headers
     * @param {*} params 
     * @param {*} where 
     * @returns 
     */
    async updateHeader(params, where) {
        try {
            const queryResult = await this.db.raw(`CALL update_headers(?,?,?,?)`, [params.device_id, params.device_token, params.device_type, where.id]);

            return queryResult;

        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }

    /**
     * reset headers
     * @param {*} params 
     * @param {*} where 
     * @param {*} orWhere 
     * @returns 
     */
    async resetHeader(params, where, orWhere) {
        try {
            const queryResult = await this.db.raw(`CALL reset_headers(?,?,?,?)`, [params.device_id, params.device_token, where.device_id, orWhere.device_token]);

            return queryResult;

        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }

    /**
     * 
     * @param {*} where 
     * @returns 
     */
    async fetchLoginResponseDetails(where) {
        try {
            const queryResult = await this.db.raw(`CALL fetch_organizer_login_response(?)`, [where.id]);
            return queryResult[0][0][0];

        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }

    /**
     * 
     * @param {*} where 
     * @returns 
     */
    async fetchSocialUserData(where) {
        try {
            const queryResult = await this.db.raw(`CALL fetch_social_user_data(?,?,?)`, 
            [where.social_key, where.social_type, where.user_type]);
            
            return queryResult[0][0][0];

        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }

    /**
     * save customer data
     * @param {*} customerData 
     * @returns 
     */

    async signupCustomer(customerData) {
        try {
            const { created_at, device_id, device_token, device_type, email, first_name, last_name, password, signup_type, user_image_relative_path, user_type, organization_id, is_default_user } = customerData;

            const query = `call signup_customer(?,?,?,?,?,?,?,?,?,?,?,?,?, @return_id)`;

            const returnIdResult = await this.db.raw(query, 
                [ created_at, device_id, device_token, device_type, email, first_name, last_name, password, signup_type, user_image_relative_path, user_type, organization_id, is_default_user
            ]).then(res => this.db.select(this.db.raw('@return_id as return_id')));

            return returnIdResult[0].return_id;

        } catch (error) {
            this.logger.error(error)
            return error;
        }
    }

    /**
     * save organizer data
     * @param {*} organizerData 
     * @returns 
     */
    async signupOrganizer(organizerData) {
        try {
            const {
                address, city, country, device_id, device_token, device_type, email,
                first_name, last_name, latitude, longitude, postal_code, 
                signup_type, state, state_code, user_type, created_at, bio, password,
                phone_dial_code, phone_number, user_image_relative_path
            } = organizerData;

            const query = `
            CALL signup_organizer(
                ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, @return_id
            )`;

            const returnIdResult = await this.db.raw(query, [
                address, city, country, device_id, device_token, device_type, email,
                first_name, last_name, latitude, longitude, postal_code, 
                signup_type, state, state_code, user_type, created_at, bio, password,
                phone_dial_code, phone_number, user_image_relative_path
            ]).then(res => this.db.select(this.db.raw('@return_id as return_id')));

            // Return the return_id
            return returnIdResult[0].return_id;

        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }

    /**
     * Save organizers gallery images.
     * @param {*} imgDetails 
     * @returns 
     */
    async saveOrganizerGalleryImages(imgDetails) {
        try {
            const { image_name, organizer_id, uploaded_at } = imgDetails;

            var result = await this.db.raw('call save_organizer_gallery_images(?,?,?, @return_id)', [
                image_name,
                organizer_id,
                uploaded_at
            ]).then(res => this.db.select(this.db.raw('@return_id as return_id')));
            
            // Return the return_id
            return result[0].return_id;

        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }


    /**
     * Fetch organizer staff details.
     * @param {*} organizerIdValue 
     * @returns 
     */
    async fetchOrganizationId(organizerIdValue) {
        try {
            var result = await this.db.raw('call fetch_organization_id(?)', [organizerIdValue]);
            
            // Return the result
            return result[0][0][0];
        
        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }


    /**
     * Create social organizer users.
     * @param {*} insertData 
     * @returns 
     */
    async createSocialUser(insertData) {
        try {
            const { social_email, social_key, social_type, user_id } = insertData

            var result = await this.db.raw('call create_social_user(?,?,?,?, @return_id)', [
                social_email,
                social_key,
                social_type,
                user_id
            ]).then(res => this.db.select(this.db.raw('@return_id as return_id')));

            // Return the return_id
            return result[0].return_id;

        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }

    /**
     * Update user's social details.
     * @param {*} updateDetails 
     * @returns 
     */
    async updateUserSocialAccount(updateDetails) {
        try {
            const { social_key, social_email, social_type, where_user_id, where_social_key, where_social_type } = updateDetails;

            const result = await this.db.raw(`CALL update_user_social_account(?,?,?,?,?,?)`, [
                social_key,
                social_email,
                social_type,
                where_user_id,
                where_social_key,
                where_social_type
            ]);

            // Return the result
            return result;

        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }

    /**
     * Update users social email.
     * @param {*} updateData 
     * @returns 
     */
    async updateUserSocialEmail(updateData) {
        try {
            const { social_email, where_social_key, where_social_type, where_user_id } = updateData;

            const result = await this.db.raw(`CALL update_user_social_email(?,?,?,?)`, [
                social_email,
                where_social_key,
                where_social_type,
                where_user_id
            ]);

            // return the result
            return result;

        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }

    /**
     * Update customer stripe id.
     * @param {*} updateData 
     * @returns 
     */
    async setUserStripeId(updateData) {
        try {
            const { stripe_customer_id, where_user_id, where_user_type } = updateData;

            var result = await this.db.raw('call set_user_stripe_id(?,?,?)', [
                stripe_customer_id,
                where_user_id,
                where_user_type
            ]);

            // return the result
            return result;

        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }

    /**
     * Update forgot users otp code. 
     * @param {*} otpValue 
     * @param {*} emailValue 
     * @param {*} userTypeValue 
     * @returns 
     */
    async updateForgotCode(updateData) {
        try {
            const { otp, where_email, where_user_type } = updateData;

            var result = this.db.raw('call update_forgot_pass_code(?,?,?)', [
                otp,
                where_email,
                where_user_type
            ]);

            // return the result
            return result;

        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }

    /**
     * set new password.
     * @param {*} updateData 
     * @returns 
     */
    async setNewPassword(updateData) {
        try {
            const { password, updated_at, forgot_pass_code, where_email, where_user_type } = updateData;

            var result = this.db.raw('call set_new_password(?,?,?,?,?)', [
                password,
                updated_at,
                forgot_pass_code,
                where_email,
                where_user_type
            ]);
            
            // return the result
            return result;

        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }

    /**
     * save scanner data
     * @param {*} scannerData 
     */
    async signupScanner(scannerData) {
        try {
            const scannerDataJSON = JSON.stringify(scannerData);
            const result = await this.db.raw(`CALL signup_scanner(?, @return_id)`, [scannerDataJSON])
                .then(res => this.db.select(this.db.raw('@return_id as return_id')));

            return result[0].return_id;

        } catch (error) {
            this.logger.error(error);
            return error
        }
    }


    async checkIsUniqueRecordIdUsed (uniqueRecordId) {
        try {
            const result = await this.db.raw(`CALL check_staff_unique_record_is_used(?)`, [uniqueRecordId]);
            return result[0][0][0];
        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }

    async addMemberUserId(userData) {
        try {
            const result = await this.db.raw(`CALL add_member_user_id(?,?)`, 
                [ userData.uniqueRecordId, userData.memberUserId ]
            );
            return result[0].affectedRows ? true : false;

        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }


    // checking provided email link with scanner or organizer userType
    async emailExistAsOrganizer(reqEmail) {
        const result = await this.db.raw(`CALL check_email_exist_as_organizer(?)`, [reqEmail])
        return result[0][0][0];
    }


    // set organization id in users table
    async setOrganizationIdInUsers(userId, organizationId) {
        try {
            const result = await this.db.raw('CALL set_organization_id_in_users(?,?)',
            [userId, organizationId]);

            return result[0].affectedRows ? true : false;
        } catch (error) {
            this.logger.error(error);
            return error;
        }
    }
}

module.exports = AuthModel;

