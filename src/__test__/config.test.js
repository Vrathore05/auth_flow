// This test file will only be use for initial config.
import path from "path";
import { StatusCodes } from "http-status-codes";
import { LocalStorage } from "node-localstorage";
import commonConstants from '~/constants/commonConstants';

    
// get date before and after of current date day
var currentDate = new Date(); // Get the current date and time
var oneDay = 24 * 60 * 60 * 1000; // one day in milliseconds

var twoDayAfter = new Date(currentDate.getTime() + (oneDay * 2)); // Calculate two day after
var formattedDateAfter = twoDayAfter.toISOString().split('T')[0]; // Format as YYYY-MM-DD

var api_key = "",
    admin_password = "";
beforeAll(async () => {
   
    api_key = commonConstants.API_KEY;
    admin_password = commonConstants.ADMIN_PASSWORD_TEST;
}, 50000);

describe('Initial test configuration', () => {
    test('setting-up test configuration', () => {
        // constructor function to create a storage directory inside our project for test cases.
        var localStorage = new LocalStorage(path.join(__dirname, 'localStorage'));
        // Setting localStorage Item.
        localStorage.setItem('apiHeader', JSON.stringify(
            {
                'device-id': '12345',
                'device-type': '1',
                'device-token': 'abcxyz',
                'api-key': api_key,
                'access-token': '',
                'refresh-token': ''
            }
        ));

        localStorage.setItem('adminUserData', JSON.stringify(
            {
                // set admin details.
                "adminDetails": {
                    'full_name': 'admin',
                    'email': 'admin@passhub.com',
                    'password': admin_password
                },
                "subAdminDetails": {
                    'name': 'subAdmin',
                    'email': 'subadmin@gmail.com',
                    'role': '1',
                    'unique_record_id': '',
                    'password': 'SubAdmin@123',
                    'confirm_password': 'SubAdmin@123'
                },
                // set social user details
                "socialSubAdminDetails": {
                    'email': 'socialsubadmin@gmail.com',
                    'role': '2',
                    'name': 'socialSubAdmin',
                    'social_key': '5521225454512121',
                    'social_type': commonConstants.DEVICE_TYPE.ANDROID,
                    'unique_record_id': ''
                },
                "adminResetPassword": {
                    'unique_record': '',
                    'verification_code': '',
                    'password': 'SubAdmin@123'
                }
            }
        ));

        localStorage.setItem('authUserData', JSON.stringify(
            {
                // set signup details.
                "customerSignupDetails": {
                    'first_name': 'User',
                    'last_name': 'Customer',
                    'email': 'user.customer@gmail.com',
                    'password': 'Pass@123',
                    'user_type': commonConstants.USER_TYPE.CUSTOMER, //USER_TYPE.ORGANIZER, if change here also change in loginDetails 
                },

                // set organizer details if user type 2(orgnizer).
                "organizerSignupDetails": {
                    'first_name': 'User',
                    'last_name': 'Organizer',
                    'email': 'user.organizer@gmail.com',
                    'password': 'Pass@123',
                    'user_type': commonConstants.USER_TYPE.ORGANIZER,
                    'organization_name': 'gour events',
                    'address': 'LIG Square, Indore, 452001',
                    'phone_dial_code': '+91',
                    'phone_number': '9876543210',
                    'latitude': '22.724186',
                    'longitude': '75.879658',
                    'city': 'Indore',
                    'state': 'Madhya Pradesh',
                    'state_code': 'MP',
                    'country': 'India',
                    'postal_code': '452001',
                    'bio': 'Lorem Ipsum is simply dummy text of the printing and typesetting industry.'
                },

                // set social user details
                "socialUserDetails": {
                    'first_name': 'socialUser',
                    'user_type': commonConstants.USER_TYPE.CUSTOMER,
                    'social_type': commonConstants.DEVICE_TYPE.ANDROID,
                    'social_key': 'ThisIsMyUniqSocialKey',
                    'social_email': 'user.social@gmail.com'
                },

                // set forgot password and verify code details
                "forgotPassDetails": {
                    'user_type': commonConstants.USER_TYPE.CUSTOMER,
                    'email': 'user.customer@gmail.com',
                    'new_password': 'Pass@123'
                },

                // set scanner user details
                "scannerDetails": {
                    'first_name': 'user',
                    'last_name': 'Scanner',
                    'email': 'user.scanner@gmail.com',
                    'password': 'Pass@123',
                    'user_type': commonConstants.USER_TYPE.SCANNER,
                    "role" : 1,
                    "secret_code": null
                }
            }
        ));

        localStorage.setItem('eventData', JSON.stringify(
            {
                // set event's details
                "eventDetails": {
                    'event_name': 'Open music event',
                    'start_date': formattedDateAfter,
                    'end_date': formattedDateAfter,
                    'start_at': '09:30:00',
                    'end_at': '15:00:00',
                    'address': 'LIG Square, Indore, Madhya Pradesh',
                    'latitude': 22.451200,
                    'longitude': 77.463000,
                    'description': 'Lorem Ipsum is simply dummy text of the printing and typesetting industry.',
                    'event_type': 0, //0:free, 1:paid
                    'status': commonConstants.EVENT.STATUS.PUBLISHED,
                    'time_zone': 'IST +5:30',
                    'currency_id': 1
                },

                // set tickets
                "tickets": [
                    {
                        "ticket_type": "VIP", "price": "100", "ticket_description": "VIP ticket includes front-row seating and backstage access.", "quantity": "500", "max_ticket_per_person": "10"
                    },
                    {
                        "ticket_type": "Platinum", "price": "75", "ticket_description": "Platinum ticket includes premium seating and a souvenir gift.", "quantity": "200", "max_ticket_per_person": "20"
                    }
                ],

                // invalid tickets key and value
                "invalidTicket": [
                    {
                        "ticket_type_": "VIP",
                        "price_": "-100",
                        "ticket_description_": "VIP ticket includes front-row seating and backstage access.",
                        "quantity_": "50",
                        "max_ticket_per_person_": "60"
                    }
                ],

                // set event edit details
                "editEventDetails": {
                    'event_id': 'lejRej',
                    'event_name': 'Open music event - new',
                    'start_date': formattedDateAfter,
                    'end_date': formattedDateAfter,
                    'start_at': '10:30:00',
                    'end_at': '13:00:00',
                    'address': 'vijay nagar, Indore, Madhya Pradesh',
                    'latitude': 22.485200,
                    'longitude': 77.437000,
                    'description': 'Lorem Ipsum is simply dummy text of the printing and typesetting industry.',
                    'time_zone': 'IST +5:30',
                    'currency_id': 1
                },

                "editTicketDetails": {
                    "ticket_type": "VIP-edited",
                    "price": "150",
                    "description": "this vip ticket edited.",
                    "quantity": "100",
                    "max_ticket_per_person": "5"
                },

                "addTicketDetails": {
                    "ticket_type": "General Admission",
                    "price": "200",
                    "description": "General admission ticket for standard seating.",
                    "quantity": "80",
                    "max_ticket_per_person": "5"
                },

                "eventFeedback": {
                    "comment": "best event ever",
                }
            }
        ));

        localStorage.setItem('encryptedId', JSON.stringify(
            {
                "customerId": "lejRej",
                "organizerId": "mbk5ez",
                "socialUserId": "vbmOeY",
                "eventId": "lejRej",
                "invalidEventId": "lejRejZ",
                "idNotExistInDB": "kazYeJ",
                "ticketId": "lejRej",
                "ticketIdTwo": "mbk5ez",
                "ticketIdNotExist": "Pdy7aQ", //decrypt value:13
                "organizationId": "lejRej",
                "bookingId": "nel5aK",
            }

        ));

        localStorage.setItem('responseObjects', JSON.stringify(
            {
                'successResponse': {
                    status_code: StatusCodes.OK,
                    code: StatusCodes.OK,
                    response: {}
                },
                'badRequestResponse': {
                    status_code: StatusCodes.BAD_REQUEST,
                    code: StatusCodes.BAD_REQUEST,
                    response: {}
                },
                'internalServerError': {
                    status_code: StatusCodes.INTERNAL_SERVER_ERROR,
                    code: StatusCodes.INTERNAL_SERVER_ERROR,
                    response: {}
                }
            }

        ));

        // localStorage.setItem('cardToken', JSON.stringify(
        //     {
        //         "validCardToken": "tok_visa_debit",
        //         "invalidCardToken": "tok_visas123",
        //         "addedCardId": "U2FsdGVkX19RAHz5k+PkYsifpyGydMles9Rd3IDG5pEUI6MVRPt5EZWzLnXAKXjH",
        //         "addedInvalidCardId": "U2FsdGVkX18USprv7qjYnhS90eZvGG9avXxoj24Zewh3K9pZbU1+9J0DQZuurrgfgg+s3"
        //     }

        // ));

    })
});
