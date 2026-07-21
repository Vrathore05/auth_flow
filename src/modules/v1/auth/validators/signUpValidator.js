import validateSchema from '~/utils/validate';

const schema = {
    type: "object",
    properties: {
        title: {
            type: "string",
            minLength: 1,
            maxLength: 6,
            errorMessage: {
                type: "Title must be a string.",
                minLength: "Title is required.",
                maxLength: "Title may have maximum 6 characters."
            }
        },
        firstName: {
            type: "string",
            minLength: 1,
            maxLength: 20,
            errorMessage: {
                type: "First name must be a string.",
                minLength: "First name is required.",
                maxLength: "First name may have maximum 20 characters."
            }
        },
        middleName: {
            type: "string",
            maxLength: 20,
            errorMessage: {
                type: "Middle name must be a string.",
                maxLength: "Middle name may have maximum 20 characters."
            }
        },
        lastName: {
            type: "string",
            maxLength: 20,
            errorMessage: {
                type: "Last name must be a string.",
                maxLength: "Last name may have maximum 20 characters."
            }
        },
        dialCode: {
            type: "string",
            minLength: 1,
            maxLength: 6,
            errorMessage: {
                type: "The dial code field must be a string.",
                minLength: "Dial code field should have minimum 1 characters.",
                maxLength: "Dial code can have maximum 6 characters."
            }
        },
        phoneNumber: {
            type: "number",
            minimum: 10000,
            maximum: 99999999999999999999,
            errorMessage: {
                type: "The phone number field must be a number.",
                minimum: "Phone number should have minimum 5 digit.",
                maximum: "Phone number may have maximum 20 digit."
            }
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
        organizationName: {
            type: "string",
            minLength: 1,
            maxLength: 250,
            errorMessage: {
                type: "Organization name must be a string.",
                minLength: "Organization name is required.",
                maxLength: "Organization name may have maximum 250 characters."
            }
        },
        countryId: {
            type: "string",
            minLength: 1,
            errorMessage: {
                type: "Country id must be a string.",
                minLength: "Country is required."
            }
        },
        stateId: {
            type: "string",
            minLength: 1,
            errorMessage: {
                type: "State id must be a string.",
                minLength: "State is required."
            }
        },
        districtId: {
            type: "string",
            minLength: 1,
            errorMessage: {
                type: "District id must be a string.",
                minLength: "District is required."
            }
        },
        joinWithRefferalCode: {
            type: "string",
            maxLength: 30,
            errorMessage: {
                type: "Referral code must be a string.",
                maxLength: "Referral code may have maximum 30 characters."
            }
        },
        otpType: {
            type: "string",
            enum: ["phone", "email"],
            errorMessage: { enum: "Invalid type. Allowed values: phone, email." }
        },
        signupMethod: {
            type: "string",
            enum: ["otp", "social"],
            errorMessage: { enum: "Invalid signup method. Allowed values: otp, social." }
        },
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
                minLength: "Identity token is required for social signup."
            }
        }
    },
    required: [
        "title",
        "firstName",
        "dialCode",
        "phoneNumber",
        "email",
        "organizationName",
        "countryId",
        "stateId",
        "districtId"
    ],
    allOf: [
        {
            if: {
                properties: {
                    signupMethod: { const: "social" }
                }
            },
            then: {
                required: ["socialType", "idToken"]
            },
            else: {
                required: ["otpType"]
            }
        }
    ],
    additionalProperties: true
};

export const signUpValidator = function (req, res, next) {
    const isValid = validateSchema(req, schema);

    if (!isValid.status) {
        return res.status(isValid.status_code).json(isValid.error);
    }
    next();
};
