// No equivalent in JS for interfaces, but you can use JSDoc for documentation
/**
 * @typedef {Object} SignupIncomingMessage
 * @property {string} ip
 * @property {string} publicKey
 * @property {string} signedMessage
 * @property {string} callbackId
 */

/**
 * @typedef {Object} ValidateIncomingMessage
 * @property {string} callbackId
 * @property {string} signedMessage
 * @property {'Good' | 'Bad'} status
 * @property {number} latency
 * @property {string} websiteId
 * @property {string} validatorId
 */

/**
 * @typedef {Object} SignupOutgoingMessage
 * @property {string} validatorId
 * @property {string} callbackId
 */

/**
 * @typedef {Object} ValidateOutgoingMessage
 * @property {string} url
 * @property {string} callbackId
 * @property {string} websiteId
 */

/**
 * @typedef {Object} IncomingMessageSignup
 * @property {'signup'} type
 * @property {SignupIncomingMessage} data
 */

/**
 * @typedef {Object} IncomingMessageValidate
 * @property {'validate'} type
 * @property {ValidateIncomingMessage} data
 */

/**
 * @typedef {IncomingMessageSignup | IncomingMessageValidate} IncomingMessage
 */

/**
 * @typedef {Object} OutgoingMessageSignup
 * @property {'signup'} type
 * @property {SignupOutgoingMessage} data
 */

/**
 * @typedef {Object} OutgoingMessageValidate
 * @property {'validate'} type
 * @property {ValidateOutgoingMessage} data
 */

/**
 * @typedef {OutgoingMessageSignup | OutgoingMessageValidate} OutgoingMessage
 */