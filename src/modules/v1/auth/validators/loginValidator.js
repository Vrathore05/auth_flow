import isSchemaValid from '~/utils/validate'

// create schema for request opt api
const schema = {
    type: "object",
    properties: {
        email: {
            type: "string",
            format: "email",
            errorMessage: {
                format: 'AJV_EMAIL_FORMAT',
            },
        },
        user_type: {
            type: "integer",
            enum: [1,2,3],
            errorMessage:{
                type: "AJV_USER_TYPE_TYPE_ERROR",
                enum: "INVALID_USER_TYPE"
            }
        }
    },
    required: ["email", "password","user_type"], //set required paramenter
    additionalProperties: true, //make addition parameter allow in request body by makeing additionalProperties =true 
}


// login field validation 
export const loginValidator = function(req, res, next) {

    const isValid = isSchemaValid(req, schema);
    //check if isvalid status false return validation response
    if (!isValid.status) {
        // return response 
        return res.status(isValid.status_code).json(isValid.error);
    }
    next();
}