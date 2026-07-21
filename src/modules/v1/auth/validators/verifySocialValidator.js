import validateSchema from '~/utils/validate';

const schema = {
    type: "object",
    properties: {
        socialType: {
            type: "string",
            enum: ["google", "apple"],
            errorMessage: { enum: "Invalid social type. Allowed values: google, apple." }
        },
        idToken: {
            type: "string",
            minLength: 10,
            errorMessage: {
                type: "Identity token must be a string.",
                minLength: "Identity token is required."
            }
        },
        verificationSteps: {
            type: "string",
            enum: ["signUp", "login"],
            errorMessage: { enum: "Invalid steps. Allowed values: signUp, login." }
        }
    },
    required: ["socialType", "idToken", "verificationSteps"],
    additionalProperties: true
};

export const verifySocialValidator = function (req, res, next) {
    const isValid = validateSchema(req, schema);

    if (!isValid.status) {
        return res.status(isValid.status_code).json(isValid.error);
    }
    next();
};
