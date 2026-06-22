import app from "~/index";
import request from 'supertest';
import path from "path";
import BaseModel from "~/models/BaseModel";
import { LocalStorage } from "node-localstorage";

const fs = require('fs'),
   container = require('~/dependency'),
   authModel = container.resolve("authModel"),
   commonHelpers = container.resolve("commonHelpers");


var localStorage = new LocalStorage(path.join(process.cwd(), 'src/__test__/localStorage')),
   apiHeader = JSON.parse(localStorage.getItem('apiHeader')),
   authUserData = JSON.parse(localStorage.getItem('authUserData')),
   customerSignupDetails = authUserData.customerSignupDetails,
   organizerSignupDetails = authUserData.organizerSignupDetails,
   socialUserDetails = authUserData.socialUserDetails,
   forgotPassDetails = authUserData.forgotPassDetails,
   scannerDetails = authUserData.scannerDetails,
   encryptedId = JSON.parse(localStorage.getItem('encryptedId')),
   baseModelObj = new BaseModel();


describe('Auth test cases', () => {

   beforeAll(async () => {
      await baseModelObj.truncateTables();
   });
   /*********************************************************************/

   //Declared variable which are used in another test case
   let verifyPasswordToken, otherRefreshToken;

   // Test cases for signup api
   test('test endpoint /customer/signUp when any header missing or entered wrong', async () => {
      const response = await request(app).post('/v1/customer/signUp').set({}),
         resBody = response.body;
      expect(resBody.code).toBe(100);

   });

   test('test endpoint /customer/signUp when enter invalid email', async () => {
      let data = { ...customerSignupDetails };
      data.email = 'invalid@email';
      const response = await request(app).post('/v1/customer/signUp').set(apiHeader).send(data),
         resBody = response.body;
      expect(resBody).toHaveProperty('message');
   });


   test('test endpoint /customer/signUp when user image extention is not valid', async () => {
      const imageBuffer = fs.readFileSync(path.join(process.cwd(), '/src/__test__/test_pictures/test_image.pdf'));

      const response = await request(app).post('/v1/customer/signUp')
         .set(apiHeader)
         .field(customerSignupDetails)
         .attach('user_image', imageBuffer, 'test_image.pdf'),
         resBody = response.body;
      expect(resBody.code).toBe(119);
      expect(resBody).toHaveProperty('message');
   });

   test('test endpoint /customer/signUp when user upload large size image (grater then 10mb)', async () => {
      const imageBuffer = fs.readFileSync(path.join(process.cwd(), '/src/__test__/test_pictures/test_image2.jpeg'));

      const response = await request(app).post('/v1/customer/signUp')
         .set(apiHeader)
         .field(customerSignupDetails)
         .attach('user_image', imageBuffer, 'test_image2.jpeg'),
         resBody = response.body;
      expect(resBody.code).toBe(118);
      expect(resBody).toHaveProperty('message');
   });

   test('test endpoint /customer/signUp enter all correct field for success response customer user type', async () => {
      var userData = { ...customerSignupDetails };

      const imageBuffer = fs.readFileSync(path.join(process.cwd(), '/src/__test__/test_pictures/test_image.png'));

      const response = await request(app).post('/v1/customer/signUp')
         .set(apiHeader)
         .field(userData)
         .attach('user_image', imageBuffer, 'test_image.png'),
         resBody = response.body;
      expect(resBody.code).toBe(200);
      expect(resBody).toHaveProperty('data');
      expect(resBody.data).toHaveProperty('email');
      expect(resBody.data).toHaveProperty('token');
      expect(resBody.data).toHaveProperty('profile_img_filename');
      expect(resBody.data).toHaveProperty('latitude');
      expect(resBody.data).toHaveProperty('longitude');
   });

   test('test endpoint /organizer/signUp when gallery image extention is not valid', async () => {
      const imageBuffer = fs.readFileSync(path.join(process.cwd(), '/src/__test__/test_pictures/test_image.png'));
      const invalidGalleryImageBuffer = fs.readFileSync(path.join(process.cwd(), '/src/__test__/test_pictures/test_image.pdf'));

      const response = await request(app).post('/v1/organizer/signUp')
         .set(apiHeader)
         .field(organizerSignupDetails)
         .attach('user_image', imageBuffer, 'test_image.png')
         .attach('gallery_img', invalidGalleryImageBuffer, 'test_image.pdf'),
         resBody = response.body;
         expect(resBody.code).toBe(119);
         expect(resBody).toHaveProperty('data');

   });

   test('test endpoint /organizer/signUp when upload large size gallery image (grater then 10mb)', async () => {
      const imageBuffer = fs.readFileSync(path.join(process.cwd(), '/src/__test__/test_pictures/test_image2.jpeg'));

      const response = await request(app).post('/v1/organizer/signUp')
         .set(apiHeader)
         .field(organizerSignupDetails)
         .attach('gallery_img', imageBuffer, 'test_image2.jpeg'),
         resBody = response.body;
      expect(resBody.code).toBe(118);
      expect(resBody).toHaveProperty('data');
   });

   test('test endpoint /organizer/signUp enter all correct field for success response organizer user type', async () => {
      let userData = { ...organizerSignupDetails };

      const imageBuffer = fs.readFileSync(path.join(process.cwd(), '/src/__test__/test_pictures/test_image.png'));

      const response = await request(app).post('/v1/organizer/signUp')
         .set(apiHeader)
         .field(userData)
         .attach('user_image', imageBuffer, 'test_image.png')
         .attach('gallery_img', imageBuffer, 'gallery_img.jpeg'),
         resBody = response.body;
      expect(resBody.code).toBe(200);
      expect(resBody).toHaveProperty('data');
      expect(resBody.data).toHaveProperty('email');
      expect(resBody.data).toHaveProperty('token');
      expect(resBody.data).toHaveProperty('profile_img_filename');

   }, 30000);

   test('test endpoint /customer/signUp when email alredy used', async () => {
      var userData = { ...customerSignupDetails };

      const response = await request(app).post('/v1/customer/signUp').set(apiHeader).send(userData),
         resBody = response.body;
      expect(resBody.code).toBe(117);
      expect(resBody).toHaveProperty('message');
   });

   test('test endpoint /scanner/signUp when provide empty request body', async () => {
      const response = await request(app).post('/v1/scanner/signUp').set(apiHeader).send({}),
         resBody = response.body;
      expect(resBody).toHaveProperty('message');
   });


   // Test cases for login API
   test('test endpoint /organizer/login when any header missing or entered wrong', async () => {
      const response = await request(app).post('/v1/organizer/login').set({});
      expect(response.body.code).toBe(100);
   });

   test('test endpoint /customer/login when entered invalid email', async () => {
      let sendData = { email: 'username@gmail', password: 'Mindiii@123', user_type: customerSignupDetails.user_type };

      const response = await request(app).post('/v1/customer/login').set(apiHeader).send(sendData),
         resBody = response.body;
      expect(resBody).toHaveProperty('message');
   });

   test('test endpoint /customer/login when enter correct email but wrong password', async () => {
      let sendData = { email: customerSignupDetails.email, password: 'Wrong@123', user_type: customerSignupDetails.user_type };

      const response = await request(app).post('/v1/customer/login').set(apiHeader).send(sendData),
         resBody = response.body;
      expect(resBody.code).toBe(111);
      expect(resBody).toHaveProperty('message');
   });

   test('test endpoint /customer/login when email not exist account not found', async () => {
      let sendData = { email: 'notfound@gmail.com', password: customerSignupDetails.password, user_type: customerSignupDetails.user_type };

      const response = await request(app).post('/v1/customer/login').set(apiHeader).send(sendData),
         resBody = response.body;
      expect(resBody.code).toBe(111);
      expect(resBody).toHaveProperty('message');
   });

   test('test endpoint /customer/login when enter correct credential but user account inactive', async () => {
      let userId = await commonHelpers.decrypt(encryptedId.customerId);
      let where = { 'user_id': userId };

      // set user status inactive
      await baseModelObj.setUserStatusInactive(where);

      let sendData = {
         email: customerSignupDetails.email,
         password: customerSignupDetails.password,
         user_type: customerSignupDetails.user_type
      };
      const response = await request(app).post('/v1/customer/login').set(apiHeader).send(sendData),
         resBody = response.body;
      expect(resBody.code).toBe(113);
      expect(resBody).toHaveProperty('message');

      // set user status active 
      await baseModelObj.setUserStatusActive(where);
   });

   test('test endpoint /customer/login when user account has been deleted', async () => {
      let userId = await commonHelpers.decrypt(encryptedId.customerId);
      let where = { 'user_id': userId, 'delete_at': '2024-01-11 14:22:43' };

      // set user status deleted
      await baseModelObj.setUserAccountDeleted(where);

      let sendData = {
         email: customerSignupDetails.email,
         password: customerSignupDetails.password,
         user_type: customerSignupDetails.user_type
      };
      const response = await request(app).post('/v1/customer/login').set(apiHeader).send(sendData),
         resBody = response.body;
      expect(resBody.code).toBe(114);
      expect(resBody).toHaveProperty('message');

      // set user status not deleted
      await baseModelObj.setUserAccountNotDeleted(where);
   });

   test('test endpoint /customer/login enter correct credential for test success response', async () => {
      let sendData = {
         email: customerSignupDetails.email,
         password: customerSignupDetails.password,
         user_type: customerSignupDetails.user_type
      };
      const response = await request(app).post('/v1/customer/login').set(apiHeader).send(sendData),
         resBody = response.body;
      expect(resBody.code).toBe(200);
      expect(resBody).toHaveProperty('data');
      expect(resBody.data).toHaveProperty('email');
      expect(resBody.data).toHaveProperty('token');
      expect(resBody.data).toHaveProperty('profile_img_filename');
      expect(resBody.data).toHaveProperty('latitude');
      expect(resBody.data).toHaveProperty('longitude');
   });

   test('test endpoint /organizer/login enter correct credential for test success response', async () => {
      let sendData = {
         email: organizerSignupDetails.email,
         password: organizerSignupDetails.password,
         user_type: organizerSignupDetails.user_type
      };
      const response = await request(app).post('/v1/organizer/login').set(apiHeader).send(sendData),
         resBody = response.body;
      expect(resBody.code).toBe(200);
      expect(resBody).toHaveProperty('data');
      expect(resBody.data).toHaveProperty('email');
      expect(resBody.data).toHaveProperty('token');
      expect(resBody.data).toHaveProperty('profile_img_filename');
      expect(resBody.data).toHaveProperty('token_expire_time');
      expect(resBody.data).toHaveProperty('refresh_token');
   });

   // Test cases for social signup API
   test('test endpoint /customer/signUp when any header missing or entered wrong', async () => {
      const response = await request(app).post('/v1/customer/signUp').set({});
      expect(response.body.code).toBe(100);
   });

   test('test endpoint /customer/signUp when user do not provide value', async () => {
      const response = await request(app).post('/v1/customer/signUp').set(apiHeader).send({});
      expect(response.body).toHaveProperty('message');
   });

   test('test endpoint /customer/signUp social-signup success response', async () => {
      const data = { ...socialUserDetails },
         response = await request(app).post('/v1/customer/signUp').set(apiHeader).send(data),
         resBody = response.body;
      expect(resBody.code).toBe(200);
      expect(resBody).toHaveProperty('data');
      expect(resBody.data).toHaveProperty('email');
      expect(resBody.data).toHaveProperty('token');
      expect(resBody.data).toHaveProperty('profile_img_filename');
      expect(resBody.data).toHaveProperty('latitude');
      expect(resBody.data).toHaveProperty('longitude');
   });

   test('test endpoint /customer/signUp when user account inactive', async () => {
      let userId = await commonHelpers.decrypt(encryptedId.socialUserId),
         where = { 'user_id': userId };

      // set user status inactive
      await baseModelObj.setUserStatusInactive(where);

      const response = await request(app).post('/v1/customer/signUp').set(apiHeader).send(socialUserDetails),
         resBody = response.body;
      expect(resBody.code).toBe(113);
      expect(resBody).toHaveProperty('message');

      // set user status active 
      await baseModelObj.setUserStatusActive(where);
   });

   test('test endpoint /customer/signUp when user account has been deleted in social signin', async () => {
      let userId = await commonHelpers.decrypt(encryptedId.socialUserId),
         where = { 'user_id': userId, 'delete_at': '2024-01-11 14:22:43' };
      // set user status deleted
      await baseModelObj.setUserAccountDeleted(where);

      const response = await request(app).post('/v1/customer/signUp').set(apiHeader).send(socialUserDetails),
         resBody = response.body;

      expect(resBody.code).toBe(114);
      expect(resBody).toHaveProperty('message');

      // set user status not deleted procedure
      await baseModelObj.setUserAccountNotDeleted(where);
   });

   test('test endpoint /customer/signUp social-login success response', async () => {
      const checkHeaders = {...apiHeader};
      checkHeaders["device-id"] = 'DI-123'
      const response = await request(app).post('/v1/customer/signUp').set(checkHeaders).send(socialUserDetails),
         resBody = response.body;
      expect(resBody.code).toBe(200);
      expect(resBody).toHaveProperty('data');
      expect(resBody.data).toHaveProperty('email');
      expect(resBody.data).toHaveProperty('token');
      expect(resBody.data).toHaveProperty('profile_img_filename');
      expect(resBody.data).toHaveProperty('latitude');
      expect(resBody.data).toHaveProperty('longitude');
      // set refresh token in the globle variable
      otherRefreshToken = resBody.data.refresh_token;
   });

   test('test endpoint /customer/signUp when user doing normal signup and he is using the email which is already there in the connected accounts', async () => {
      var userData = { ...customerSignupDetails };
      userData.email = socialUserDetails.social_email;
      const response = await request(app).post('/v1/customer/signUp').set(apiHeader).send(userData),
         resBody = response.body;
      expect(resBody.code).toBe(117);
      expect(resBody).toHaveProperty('message');
   });

   test('test endpoint /customer/signUp when user doing social signup and his social-email alredy registered with normal signup ->result: loggedin', async () => {
      let data = { ...socialUserDetails };
      data.social_email = customerSignupDetails.email;

      const response = await request(app).post('/v1/customer/signUp').set(apiHeader).send(data),
         resBody = response.body;
      expect(resBody.code).toBe(200);
      expect(resBody).toHaveProperty('data');
      expect(resBody.data).toHaveProperty('email');
      expect(resBody.data).toHaveProperty('token');
      expect(resBody.data).toHaveProperty('profile_img_filename');
      expect(resBody.data).toHaveProperty('latitude');
      expect(resBody.data).toHaveProperty('longitude');
      expect(resBody.data).toHaveProperty('ticket_hold_minutes');
      expect(resBody.data).toHaveProperty('token_expire_time');
      expect(resBody.data.token_expire_time).toHaveProperty('tokenExpireDateTime');
      expect(resBody.data.token_expire_time).toHaveProperty('tokenExpireMinutes');
      expect(resBody.data).toHaveProperty('refresh_token');

      // set access-token and refresh-token in the headers
      apiHeader['access-token'] = resBody.data.token;
      apiHeader['refresh-token'] = resBody.data.refresh_token;
   });

   // Test cases for forgot password (send verification code) API
   test('test endpoint /forgotPassword when any header is missing or entered incorrectly', async () => {
      const response = await request(app).post('/v1/customer/forgotPassword').set({});
      expect(response.body.code).toBe(100);
   });

   test('test endpoint /forgotPassword when email not exist account not found', async () => {
      let sendData = {
         email: 'unknow@mailinator.com',
         password: customerSignupDetails.password,
         user_type: customerSignupDetails.user_type
      };
      const response = await request(app).post('/v1/customer/forgotPassword').set(apiHeader).send(sendData),
         resBody = response.body;
      expect(resBody.code).toBe(112);
      expect(resBody).toHaveProperty('message');
   });


   test('test endpoint /forgotPassword when not provide request data', async () => {
      const response = await request(app).post('/v1/organizer/forgotPassword').set(apiHeader).send({}),
         resBody = response.body;
      expect(resBody).toHaveProperty('message');
      expect(resBody).toHaveProperty("data");
   });


   test('test endpoint /forgotPassword when user account inactive', async () => {
      let userId = await commonHelpers.decrypt(encryptedId.customerId);
      let where = { 'user_id': userId };

      // set user status inactive
      await baseModelObj.setUserStatusInactive(where);
      
      let sendData = {
         email: customerSignupDetails.email,
         password: customerSignupDetails.password,
         user_type: customerSignupDetails.user_type
      };
      const response = await request(app).post('/v1/customer/forgotPassword').set(apiHeader).send(sendData),
         resBody = response.body;
         expect(resBody.code).toBe(113);
         expect(resBody).toHaveProperty('data');

      // set user status active 
      await baseModelObj.setUserStatusActive(where);
   });


   test('test endpoint /forgotPassword when user account deleted', async () => {
      let userId = await commonHelpers.decrypt(encryptedId.organizerId);
      let where = { 'user_id': userId, 'delete_at': '2024-01-11 14:22:43' };

      // set user status inactive
      await baseModelObj.setUserAccountDeleted(where);
      
      let sendData = {
         email: organizerSignupDetails.email,
         password: organizerSignupDetails.password,
         user_type: organizerSignupDetails.user_type
      };
      const response = await request(app).post('/v1/organizer/forgotPassword').set(apiHeader).send(sendData),
         resBody = response.body;

         expect(resBody.code).toBe(114);
         expect(resBody).toHaveProperty('data');

      // set user status active 
      await baseModelObj.setUserAccountNotDeleted(where);
   });
   

   test('test endpoint /forgotPassword when verification code send successfully', async () => {
      let sendData = {
         email: customerSignupDetails.email,
         password: customerSignupDetails.password,
         user_type: customerSignupDetails.user_type,
         skip_email_send: true
      };
      const response = await request(app).post('/v1/customer/forgotPassword').set(apiHeader).send(sendData),
         resBody = response.body;
      expect(resBody.code).toBe(200);
      expect(resBody).toHaveProperty('data');
      expect(resBody.data).toHaveProperty("token");
      verifyPasswordToken = resBody.data.token
   });

   // Test cases for verify forget password code API
   test('test endpoint /resetPassword when any header missing or entered incorrectly', async () => {
      const response = await request(app).post('/v1/customer/resetPassword').set({});
      expect(response.body.code).toBe(100);
   });

   test('test endpoint /resetPassword when any field is not provided', async () => {
      var value = {};
      const response = await request(app).post('/v1/customer/resetPassword').set(apiHeader).send(value);
      expect(response.body).toHaveProperty('message');
   });

   test('test endpoint /resetPassword when token expire or given email is invalid', async () => {
      var value = { 'token': verifyPasswordToken + "makeitwrong", "code": 1234, "new_password": forgotPassDetails.new_password };
      var response = await request(app).post('/v1/customer/resetPassword').set(apiHeader).send(value);
      const reqBody = response.body;

      expect(reqBody.code).toBe(127);
      expect(reqBody).toHaveProperty('message');
   });

   test('test endpoint /resetPassword when code does not match', async () => {
      const value = { 'token': verifyPasswordToken, "code": 1111, "new_password": forgotPassDetails.new_password };
      const response = await request(app).post('/v1/customer/resetPassword').set(apiHeader).send(value),
         resBody = response.body;
      expect(resBody.code).toBe(125);
      expect(resBody).toHaveProperty('message');
   });

   test('test endpoint /resetPassword when verification code verify successfully', async () => {
      // fetch user data
      let userData = await authModel.isEmailExist({ "email": customerSignupDetails.email, 'user_type': customerSignupDetails.user_type });

      let value = { 'token': verifyPasswordToken, "code": userData.forgot_pass_code, "new_password": forgotPassDetails.new_password },
         response = await request(app).post('/v1/customer/resetPassword').set(apiHeader).send(value),
         resBody = response.body;
      expect(resBody.code).toBe(200);
      expect(resBody).toHaveProperty('data');
   });


   // Test cases for get profile image without authentication API
   test('test endpoint /getProfileImage when any header missing or entered incorrectly', async () => {
      const response = await request(app).get(`/v1/customer/profile/${customerSignupDetails.email}`);
      expect(response.body.code).toBe(100);
   });

   test('test endpoint /getProfileImage when any when entered email not exist', async () => {
      const response = await request(app).get(`/v1/customer/profile/unknownUser@gmail.com`).set(apiHeader);
      const resBody = response.body;
      expect(resBody.code).toBe(112);
   });

   test('test endpoint /getProfileImage when customer get profile image successfully ', async () => {
      const response = await request(app).get(`/v1/customer/profile/${customerSignupDetails.email}`).set(apiHeader);
      const resBody = response.body;
      expect(resBody.code).toBe(200);
      expect(resBody).toHaveProperty("data");
      expect(resBody.data).toHaveProperty("profile_image");
   });

   test('test endpoint /getProfileImage when organizer get profile image successfully', async () => {
      const response = await request(app).get(`/v1/organizer/profile/${organizerSignupDetails.email}`).set(apiHeader);
      const resBody = response.body;
      expect(resBody.code).toBe(200);
      expect(resBody).toHaveProperty("data");
      expect(resBody.data).toHaveProperty("profile_image");
   });


   // test cases for refresh token api
   test('test endpoint /refresh-token when headers are missing', async () => {
      const response = await request(app).get('/v1/refreshToken').set({});
      expect(response.body.code).toBe(100);
      expect(response.body).toHaveProperty('errors');
   })

   test('test endpoint /refresh-token when provide invalid api-key', async () => {
      let checkHeader = {...apiHeader};
      checkHeader["api-key"] = checkHeader["api-key"] + "wrong";
      const response = await request(app).get('/v1/refreshToken').set(checkHeader);
      expect(response.body.code).toBe(102);
   })

   test('test endpoint /refresh-token when provide invalid refresh-token', async () => {
      let checkHeader = {...apiHeader};
      checkHeader["refresh-token"] = checkHeader["access-token"];
      const response = await request(app).get('/v1/refreshToken').set(checkHeader);
      expect(response.body.code).toBe(104);
   })

   test('test endpoint /refresh-token when user device id not match', async () => {
      let checkHeader = {...apiHeader};
      // set refresh token with diffrent device id
      checkHeader["refresh-token"] = otherRefreshToken;
      const response = await request(app).get('/v1/refreshToken').set(checkHeader);
      expect(response.body.code).toBe(104);
   })

   test('test endpoint /refresh-token when access-token renew succesfully', async () => {
      const response = await request(app).get('/v1/refreshToken').set(apiHeader);
      expect(response.body.code).toBe(200);
      expect(response.body).toHaveProperty("data");
      expect(response.body.data).toHaveProperty("token");
      expect(response.body.data).toHaveProperty("token_expire_time");
      expect(response.body.data.token_expire_time).toHaveProperty("tokenExpireDateTime");
      expect(response.body.data.token_expire_time).toHaveProperty("tokenExpireMinutes");
   })


   test('test endpoint /refresh-token when provied expired refresh-token and new token creation failed', async () => {
      let checkHeader = {...apiHeader};
      // set expired token
      checkHeader["refresh-token"] = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoidmJtT2VZIiwiZGV2aWNlX2lkIjoiMTIzNDUiLCJpc19yZWZyZXNoX3Rva2VuIjp0cnVlLCJpYXQiOjE3MTIyMjI4NzcsImV4cCI6MTcxMjIyNDQ3N30.rB2dxeu8tmnlIP7rpuOQxGeqJQNXQbqYaqALTP1Nrdk';
      
      const response = await request(app).get('/v1/refreshToken').set(checkHeader);
      expect(response.body.code).toBe(165);
   })

});