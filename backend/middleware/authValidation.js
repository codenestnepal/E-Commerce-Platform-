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

module.exports = {
  signupValidation,
  loginValidation
};
