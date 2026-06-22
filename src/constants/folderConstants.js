require('dotenv').config();
const folderConstants = {
    CUSTOMER: {
        PROFILE: "customer-profile-picture",
        PROFILE_PICTURE_PATH: process.env.ASSETS_URL_BASE ? `${ process.env.ASSETS_URL_BASE }/customer-profile-picture/` : null
    },
    DEFAULT: {
        USERS_DEFAULT_IMAGE: process.env.ASSETS_URL_BASE ? `${ process.env.ASSETS_URL_BASE }/image/default_user.png` : null,
        ADMIN_DEFAULT_IMAGE: process.env.ASSETS_URL_BASE ? `${ process.env.ASSETS_URL_BASE }/image/admin.jpeg` : null,
        ADMIN_PROFILE_PATH: process.env.ASSETS_URL_BASE ? `${ process.env.ASSETS_URL_BASE }/images/` : null,
    },
    CSS_FILE_PATH: process.env.ASSETS_URL_BASE ? `${ process.env.ASSETS_URL_BASE }/src/public/css/` : null,
    CONTENT:{
        TERMS_AND_CONDITIONS: `${process.env.ASSETS_URL_BASE}/v1/terms-and-conditions`,
        PRIVACY_POLICY: `${process.env.ASSETS_URL_BASE}/v1/privacy-policy`,
        ABOUT_US: `${process.env.ASSETS_URL_BASE}/v1/about-us`
    }
};
export default folderConstants;
