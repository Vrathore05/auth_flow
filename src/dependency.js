require('dotenv').config();
const { createContainer, asClass, asValue, asFunction } = require('awilix');
const container = createContainer();

// auth module related classes
container.register({
  authController: asClass(require('!/auth/controllers/authController')).singleton(),
  authService: asClass(require('!/auth/services/authService')).singleton(),
  authModel: asClass(require('!/auth/models/AuthModel')).singleton()
});

// global files
container.register({
  db: asValue(require("~/config/knexfile")),
  DateTimeUtil: asClass(require('~/utils/DateTimeUtil')).singleton(),
  passwordHash: asValue(require("~/utils/passwordHash").default),
  logger: asValue(require("~/utils/logger").default),
  checkApiHeaders: asValue(require("~/middlewares/checkApiHeaders")),
  jwtVerifyToken: asValue(require("~/middlewares/jwtVerifyToken")),
  JwtAuthSecurity: asClass(require('~/libraries/JwtAuthSecurity')).singleton(),
  Email: asClass(require('~/libraries/Email')).singleton(),
  StripeLib: asClass(require('~/libraries/StripeLib')).singleton(),
  commonHelpers: asValue(require("~/helpers/commonHelpers").default),
  locationService: asClass(require('~/services/v1/locationService')),
  twilioTextMessage: asClass(require('~/libraries/Twilio')).singleton(),
  SocialAuth: asClass(require('~/libraries/SocialAuth')).singleton(),
  BaseModel: asClass(require('~/models/BaseModel').default),
});

// response handler file
container.register({
  responseHandler: asClass(require('~/middlewares/responseHandler')).singleton()
});

// Make the container available for other parts of your application
module.exports = container;