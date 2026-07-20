import Path from "path";
import { StatusCodes } from "http-status-codes";
import commonConstants from '~/constants/commonConstants';
import folderConstants from "~/constants/folderConstants";
import tableConstants from "~/constants/tableConstants";


/**
 * creating AuthModel object for access the database 
 */
class locationService {

    constructor({ BaseModel, DateTimeUtil, logger, commonHelpers }) {
        this.BaseModel = BaseModel;
        this.DateTimeUtil = DateTimeUtil;
        this.logger = logger;
        this.commonHelpers = commonHelpers;
    }

   /**
    * Get country list service
    * @param {*} requestQuery
    * @returns 
    */
    async getCountryList( requestQuery ) {
        try {
            const countryList = await this.BaseModel.fetchObjWithSelectedFields({}, ['id', 'name', 'countries_iso'], tableConstants.COUNTRIES, 'name', 'asc');
           
            countryList.forEach(list => {
                list.id = this.commonHelpers.encrypt(list.id);
            });

            return await this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS', countryList);
        } catch (error) {
            this.logger.error(error);
            return await this.commonHelpers.prepareResponse(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_SERVER_ERROR');
        }
    } 

    /**
     * Get state list service
     * @param {*} requestQuery 
     * @returns 
     */

    async getStateList(requestQuery) {
    try {
        const countryId = await this.commonHelpers.decrypt(requestQuery.countryId);

        // Validate the countryId
        if( !countryId ) {
            return await this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_COUNTRY_ID');
        }
        //check country id exits in db or not
        const countryExists = await this.BaseModel.fetchSingleObj({ id: countryId }, tableConstants.COUNTRIES);

        if (!countryExists) {
            return await this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_COUNTRY_ID');
        }
        const stateList = await this.BaseModel.fetchObjWithSelectedFields(
            { country_id: countryId },
            ['id', 'name'],
            tableConstants.STATES,
            'name',
            'asc'
        );

        stateList.forEach((state) => {
            state.id = this.commonHelpers.encrypt(state.id);
        });

        return await this.commonHelpers.prepareResponse(StatusCodes.OK,'SUCCESS', stateList);
        
    } catch (error) {
        this.logger.error(error);
        return await this.commonHelpers.prepareResponse(StatusCodes.INTERNAL_SERVER_ERROR,'INTERNAL_SERVER_ERROR');
    }
    }

    /**
     * Get district list service
     * @param {*} requestQuery 
     * @returns 
     */
    async getDistrictList(requestQuery) {
        try {
            const stateId = await this.commonHelpers.decrypt(requestQuery.stateId);

            // Validate the stateId
            if (!stateId) {
                return await this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_STATE_ID');
            }

            // Check if the state exists in the database
            const stateExists = await this.BaseModel.fetchSingleObj({ id: stateId }, tableConstants.STATES);

            if (!stateExists) {
                return await this.commonHelpers.prepareResponse(StatusCodes.BAD_REQUEST, 'INVALID_STATE_ID');
            }

            const districtList = await this.BaseModel.fetchObjWithSelectedFields(
                { state_id: stateId },
                ['id', 'name'],
                tableConstants.DISTRICTS,
                'name',
                'asc'
            );

            districtList.forEach((district) => {
                district.id = this.commonHelpers.encrypt(district.id);
            });

            return await this.commonHelpers.prepareResponse(StatusCodes.OK, 'SUCCESS', districtList);
        } catch (error) {
            this.logger.error(error);
            return await this.commonHelpers.prepareResponse(StatusCodes.INTERNAL_SERVER_ERROR, 'INTERNAL_SERVER_ERROR');
        }
    }       

}

module.exports = locationService;