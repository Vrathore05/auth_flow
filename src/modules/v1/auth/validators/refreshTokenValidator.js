import validateSchema from '~/utils/validate';

const schema = {
    type: "object",
    properties: {
        refreshToken: {
            type: "string",
            minLength: 10,
            errorMessage: {
                type: "Refresh token must be a string.",
                minLength: "Refresh token is required."
            }
        }
    },
    required: ["refreshToken"],
    additionalProperties: true
};

export const refreshTokenValidator = function (req, res, next) {
    if (!req.body.refreshToken && req.headers['refresh-token']) {
        req.body.refreshToken = req.headers['refresh-token'];
    }

    const isValid = validateSchema(req, schema);

    if (!isValid.status) {
        return res.status(isValid.status_code).json(isValid.error);
    }
    next();
};
