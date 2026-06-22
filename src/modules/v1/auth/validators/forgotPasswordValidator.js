import isSchemaValid from '~/utils/validate'

// create schema for forgot password API
const forgotPasswordSchema = {
    type: "object",
    properties: {
        user_type: {
            type: "integer",
            enum: [1,2,3],
            errorMessage:{
                type: "AJV_USER_TYPE_TYPE_ERROR",
                enum: "INVALID_USER_TYPE"
            }
        },
        email: {
            type: "string",
            format: "email",
            errorMessage: {
                format: 'AJV_EMAIL_FORMAT',
            }
        }
    },
    required: ["user_type","email"], //set required parameter
    additionalProperties: true, //make addition parameter allow in request body by makeing additionalProperties =true 
};

// send forgot password field validation
export const forgotPasswordValidator = function (req, res, next) {
    const isValid = isSchemaValid(req, forgotPasswordSchema);
    //check if isvalid status false return validation response
    if (!isValid.status) {
        // return response 
        return res.status(isValid.status_code).json(isValid.error);
    }
    next();
}