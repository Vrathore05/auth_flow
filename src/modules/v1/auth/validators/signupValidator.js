import isSchemaValid from '~/utils/validate';
import commonConstants from '~/constants/commonConstants';

// Common schema for validation
const commonSchema = {
    type: "object",
    properties: {
        email: {
            type: "string",
            format: "email",
            errorMessage: {
                format: 'AJV_EMAIL_FORMAT',
            }
        },
        user_type: {
            type: "integer",
            enum: [1, 2, 3],
            errorMessage: {
                type: "AJV_USER_TYPE_TYPE_ERROR",
                enum: "INVALID_USER_TYPE"
            }
        }
    },
    required: ["first_name", "last_name", "email", "password", "user_type"], //set required paramenter
    additionalProperties: true,
}

// Schema for organizer-specific validation
const organizerSchema = {
    type: "object",
    properties: {},
    required: ["organization_name", "phone_dial_code", "phone_number", "bio", "address", "latitude", "longitude", "city", "state", "state_code", "country", "postal_code"],
    additionalProperties: true,
}

// Schema for social signup validation
const socialSignupSchema = {
    type: "object",
    properties: {
        user_type: {
            type: "integer",
            enum: [1, 2, 3], //1:customer, 2:organizer, 3:staff
            errorMessage: {
                type: "AJV_USER_TYPE_TYPE_ERROR",
                enum: "INVALID_USER_TYPE"
            }
        },
        social_type: {
            type: "integer",
            enum: [1, 2, 3],//1:google 2:facebook 3:apple
            errorMessage: {
                type: "AJV_SOCIAL_TYPE_ERROR",
                enum: "AJV_SOCIAL_TYPE_INVALID_ERROR"
            }
        }
    },
    required: ["user_type", "social_type", "social_key", "first_name"], //set required paramenter
    additionalProperties: true,
}

// Schema for social email validation
const socialEmailSchema = {
    type: "object",
    properties: {
        social_email: {
            type: "string",
            format: "email",
            errorMessage: {
                format: 'AJV_INVALID_SOCIAL_EMAIL_FORMAT',
            },
        }
    }
}

// Schema for organizer address validation
const OrganizerAddress = {
    type: "object",
    properties: {},
    required: ["address", "latitude", "longitude", "city", "state", "state_code", "country", "postal_code"],
    additionalProperties: true,
}


// Schema for organizer address validation
const scannerSchema = {
    type: "object",
    properties: {},
    required: ["secret_code"],
    additionalProperties: true,
}

export const signupValidator = function (req, res, next) {

    if (req.body.social_key && req.body.social_type) {
        // Social signup validation
        const isValid = isSchemaValid(req, socialSignupSchema);

        if (!isValid.status) {
            // return response for social signup validation error
            return res.status(isValid.status_code).json(isValid.error);
        }

        if (req.body.social_email) {
            // Social email validation
            const validEmail = isSchemaValid(req, socialEmailSchema);

            if (!validEmail.status) {
                // return response for social email validation error
                return res.status(validEmail.status_code).json(validEmail.error);
            }
        }

        if (req.body.user_type === commonConstants.USER_TYPE.ORGANIZER) {
            const isValidOrganizerAddress = isSchemaValid(req, OrganizerAddress);

            if (!isValidOrganizerAddress.status) {
                // return response for organizer address validation error
                return res.status(isValidOrganizerAddress.status_code).json(isValidOrganizerAddress.error);
            }
        }

        if (req.body.user_type === commonConstants.USER_TYPE.SCANNER) {
            const isValidScannerSchema = isSchemaValid(req, scannerSchema);

            if (!isValidScannerSchema.status) {
                // return response for organizer address validation error
                return res.status(isValidScannerSchema.status_code).json(isValidScannerSchema.error);
            }
        }

    } else {
        // Normal signup validation
        const isValid = isSchemaValid(req, commonSchema);

        if (!isValid.status) {
            // return response
            return res.status(isValid.status_code).json(isValid.error);
        }

        if (req.body.user_type === commonConstants.USER_TYPE.ORGANIZER) {
            // Organizer-specific validation
            const isValidOrganizer = isSchemaValid(req, organizerSchema);

            if (!isValidOrganizer.status) {
                // return response for organizer-specific validation error
                return res.status(isValidOrganizer.status_code).json(isValidOrganizer.error);
            }
        }

        if (req.body.user_type === commonConstants.USER_TYPE.SCANNER) {
            const isValidScannerSchema = isSchemaValid(req, scannerSchema);

            if (!isValidScannerSchema.status) {
                // return response for organizer address validation error
                return res.status(isValidScannerSchema.status_code).json(isValidScannerSchema.error);
            }
        }
    }

    next();
}