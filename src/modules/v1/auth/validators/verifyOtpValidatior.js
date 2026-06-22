import isSchemaValid from '~/utils/validate'

// create schema verify forgot password API
const schema = {
    type: "object",
    properties: {
        code: {
            type: "string",
            pattern: "^[0-9]{4}$",
            errorMessage: {
                type: 'AJV_CODE_TYPE_ERROR',
                pattern: 'AJV_CODE_PATTERN_ERROR'
            }
        },
    },
    required: ["token", "code", "new_password"], //set email is required paramenter
    additionalProperties: true, //make addition parameter allow in request body by makeing additionalProperties =true 
};

// send verify forgot password field validation 
export const verifyOtpValidatior = function (req, res, next) {

    const isValid = isSchemaValid(req, schema);
    //check if isvalid status false return validation response
    if (!isValid.status) {
        // return response 
        return res.status(isValid.status_code).json(isValid.error);
    }

    next();
}
