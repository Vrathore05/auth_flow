import Stripe from 'stripe';
import commonConstants from "../constants/commonConstants";

/**
 *  Stripe Payment Gateway Library
 */
class StripeLib {
  constructor({ commonHelpers, logger }) {
    this.commonHelpers = commonHelpers;
    this.logger = logger;
    this.stripe = null;
  }

  async initialize() {
    try {
      let secretKey = commonConstants.STRIPE.SECRET_KEY;
      this.stripe = new Stripe(secretKey);
    } catch (error) {
      this.logger.error('Initialization failed:', error);
    }
  }

  async createCustomer(customerEmailAddress) {
    await this.initialize();
    return this.stripe.customers
      .create({
        email: customerEmailAddress,
      })
      .then((customer) => {
        return customer;
      })
      .catch((error) => {
        this.logger.error("Error in createCustomer", error);
        return error;
      });
  }

  /**
   * Delete card
   * @param {*} customerId
   * @param {*} cardId
   * @returns
   */
  async deleteCard(customerId, cardId) {
    await this.initialize();

    return this.stripe.customers
      .deleteSource(customerId, cardId)
      .then((confirmation) => {
        let res = {
          status: true,
          data: confirmation,
        };
        return res;
      })
      .catch((error) => {
        let res = {
          status: false,
          data: error,
        };
        return res;
      });
  }

  //create payment intent
  async createIntent(amount, currency, PaymentMethod, customer_id, source) {
    await this.initialize();

    if (PaymentMethod === commonConstants.PAYMENT_METHOD.STRIPE) {
      // if payment method card
      return this.stripe.paymentIntents
        .create({
          payment_method_types: ["card"],
          // amount: (Number(amount)*100).toFixed(2),
          amount: Math.round(amount * 100), //convert to cents
          currency: currency,
          customer: customer_id,
          payment_method: source,
          // 'payment_method_options[card][request_three_d_secure]': 'any'
        })
        .then((confirmation) => {
          let res = {
            status: true,
            data: confirmation,
          };
          return res;
        })
        .catch((error) => {
          let res = {
            status: false,
            data: error,
          };
          return res;
        });
    } else {
      return this.stripe.paymentIntents
        .create({
          // amount: (Number(amount)*100).toFixed(2),
          amount: Math.round(amount * 100), //convert to cents
          currency: currency,
        })
        .then((confirmation) => {
          let res = {
            status: true,
            data: confirmation,
          };
          return res;
        })
        .catch((error) => {
          let res = {
            status: false,
            data: error,
          };
          return res;
        });
    }
  }

  //retrive payment
  async retrivePaymentIntents(id) {
    await this.initialize();

    return this.stripe.paymentIntents
      .retrieve(id)
      .then((confirmation) => {
        let res = {
          status: true,
          data: confirmation,
        };

        return res;
      })
      .catch((error) => {
        let res = {
          status: false,
          data: error,
        };
        return res;
      });
  }


  /**
   * Function to check if card already exists with the same last4 digits.
   * @param {string} customerID - Stripe customer ID.
   * @param {string} newCardLast4 - Last 4 digits of the new card.
   * @returns {boolean} - Returns true if the card doesn't exist, false otherwise.
   */
  async isCardExist(customerID, newCardLast4) {
    try {
      await this.initialize();

      const paymentMethods = await this.stripe.paymentMethods.list({
        customer: customerID,
        type: 'card', // Filter for card payment methods
      });

      return !paymentMethods.data.some((card) => card.card.last4 === newCardLast4);
    } catch (error) {
      // Handle errors here
      console.error('Error checking card existence:', error);
      return false; // Return false in case of an error
    }
  }

}

module.exports = StripeLib;