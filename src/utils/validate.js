import { StatusCodes } from "http-status-codes";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import ajvErrors from "ajv-errors";
import normalise from 'ajv-error-messages';
import commonHelpers from '~/helpers/commonHelpers';

function configureAjv() {
    const ajv = new Ajv({ useDefaults: true, allErrors: true, coerceTypes: true, $data: true });
    addFormats(ajv);
    ajvErrors(ajv, { singleError: true });
    return ajv;
}

const ajv = configureAjv();

const validateSchema = function(req, schema) {
    // compile  schema
    const validate = ajv.compile(schema);

    // Check validation using request body or query
    const requestData = Object.keys(req.body).length === 0 ? req.query : req.body;
    const valid = validate(requestData);

    // check if validation fail then set error response
    if (!valid) {
        // get first error from validate
        var firstError = validate.errors[0];
 
        const resMsg = firstError.keyword === 'required'
            ? `The required field is missing '${firstError.params.missingProperty}'`
            : firstError.message;

        const responseObj = {
            "code": commonHelpers.getResponseCode('VALIDATION_ERROR'),
            "message": resMsg,
            "data": normalise(validate.errors)
        };
        
        // return validation fail response
        return { 'status': false, 'status_code': StatusCodes.BAD_REQUEST, 'error': responseObj };
    }
    // return validation pass response
    return { 'status': true, 'error': '' };

}

export default validateSchema;