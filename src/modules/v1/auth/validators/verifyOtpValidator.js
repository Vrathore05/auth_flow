import validateSchema from '~/utils/validate'

/** Create schema for verify OTP API */
const schema = {
    type: "object",
    properties: {
        dialCode: {
            type: "string",
            minLength: 1,
            maxLength: 6,
            errorMessage: {
                type: "The dial code field must be a string",
                minLength: "Dial code field should have minimum 1 characters",
                maxLength: "Dial code can have maximum 6 characters"
            },
        },
        phoneNumber: {
            type: "number",
            minimum: 10000,
            maximum: 99999999999999999999,
            errorMessage: {
                type: "The phone number field must be a number",
                minimum: "Phone number should have minimum 5 digit",
                maximum: "Phone number may have maximum 20 digit",
            },
        },
        email: {
            type: "string",
            minLength: 5,
            maxLength: 100,
            format: "email",
            errorMessage: {
                type: "Email must be a string.",
                format: "Invalid email format.",
                minLength: "Email should have a minimum of 5 characters.",
                maxLength: "Email may have a maximum of 100 characters."
            }
        },
        otpCode: {
            type: "string",
            pattern: "^[0-9]{6}$",
            errorMessage: {
                type: "OTP code must be a string.",
                pattern: "OTP code must be 6 digits."
            }
        },
        verificationSteps: {
            type: "string",
            enum: [
                "signUp",
                "login",
                "forgotPassword"
            ],
            errorMessage: { enum: "Invalid steps. Allowed values: signUp, login, forgotPassword" }
        },
        otpType: {
            type: "string",
            enum: [
                "phone",
                "email"
            ],
            errorMessage: { enum: "Invalid type. Allowed values: phone, email" }
        }
    },
    required: [
        "otpCode",
        "verificationSteps",
        "otpType"
    ],
    allOf: [
        {
            if: {
                properties: {
                    otpType: {
                        const: "phone"
                    }
                }
            },
            then: {
                required: [
                    "dialCode",
                    "phoneNumber"
                ],
                errorMessage: {
                    required: {
                        dialCode: "Dial code is required for phone OTP",
                        phoneNumber: "Phone number is required for phone OTP"
                    }
                }
            }
        },
        {
            if: {
                properties: {
                    otpType: {
                        const: "email"
                    }
                }
            },
            then: {
                required: [
                    "email"
                ],
                errorMessage: {
                    required: {
                        email: "Email is required for email OTP"
                    }
                }
            }
        }
    ],
    additionalProperties: true
};

/** Verify OTP field validation */
export const verifyOtpValidator = function (req, res, next) {

    if( !req.body.email ) {
        delete req.body.email;
    }

    if( !req.body.dialCode ) {
        delete req.body.dialCode;
    }

    if( !req.body.phoneNumber ) {
        delete req.body.phoneNumber;
    }
    const isValid = validateSchema(req, schema);

    /** Check if isvalid status false return validation response */
    if (!isValid.status) {
        /** Return response */
        return res.status(isValid.status_code).json(isValid.error);
    }
    next();
}
