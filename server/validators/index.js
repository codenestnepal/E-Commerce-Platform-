const joi = require("joi");

const signupValidation = (req, res, next) => {
  const schema = joi.object({
    fName: joi.string().trim().min(2).max(30).required(),
    lName: joi.string().trim().min(2).max(30).required(),
    email: joi.string().trim().email().required(),
    password: joi.string().min(6).max(100).required()
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ success: false, message: error.details[0].message });
  }

  next();
};

const loginValidation = (req, res, next) => {
  const schema = joi.object({
    email: joi.string().trim().email().required(),
    password: joi.string().min(4).max(100).required()
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ success: false, message: error.details[0].message });
  }

  next();
};

const shippingAddressValidation = (req, res, next) => {
  const schema = joi.object({
    fullName: joi.string().trim().min(2).max(100).required(),
    phone: joi.string().trim().pattern(/^[0-9+\s]+$/).optional(),
    address: joi.string().trim().min(5).max(200).required(),
    city: joi.string().trim().min(2).max(50).required(),
    state: joi.string().trim().min(2).max(50).required(),
    postalCode: joi.string().trim().pattern(/^[0-9]+$/).optional(),
    country: joi.string().trim().min(2).max(50).required()
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ success: false, message: error.details[0].message });
  }

  next();
};

const orderValidation = (req, res, next) => {
  const schema = joi.object({
    items: joi.array().items(
      joi.object({
        productId: joi.string().optional(),
        name: joi.string().required(),
        price: joi.number().required(),
        quantity: joi.number().integer().min(1).max(100).required()
      })
    ).min(1).required(),
    shippingAddress: joi.object({
      fullName: joi.string().trim().min(2).max(100).required(),
      address: joi.string().trim().min(5).max(200).required(),
      city: joi.string().trim().min(2).max(50).required(),
      state: joi.string().trim().min(2).max(50).required(),
      postalCode: joi.string().trim().pattern(/^[0-9]+$/).optional(),
      country: joi.string().trim().min(2).max(50).required(),
      email: joi.string().trim().email().optional()
    }).required(),
    paymentMethod: joi.string().valid("COD", "Razorpay", "Card").optional(),
    couponCode: joi.string().uppercase().optional()
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ success: false, message: error.details[0].message });
  }

  next();
};

module.exports = {
  signupValidation,
  loginValidation,
  shippingAddressValidation,
  orderValidation
};