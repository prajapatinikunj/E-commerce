const { AppError } = require('./errorHandler');

exports.validate = (schema, source = 'body') => {
  return (req, res, next) => {
    const data = source === 'body' ? req.body : source === 'query' ? req.query : req.params;
    const { error, value } = schema.validate(data, { abortEarly: false });
    if (error) {
      const message = error.details.map((d) => d.message).join('; ');
      return next(new AppError(message, 400));
    }
    if (source === 'body') req.body = value;
    else if (source === 'query') req.query = value;
    else req.params = value;
    next();
  };
};
