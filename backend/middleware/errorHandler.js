function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.code === '23505') {
    return res.status(409).json({ message: 'That value is already in use.' });
  }
  if (error.code === '23503') {
    return res.status(409).json({ message: 'This record is linked to other records and cannot be deleted.' });
  }

  console.error(error);
  const status = error.status || 500;
  const message = status === 500 ? 'Something went wrong. Please try again.' : error.message;
  return res.status(status).json({ message });
}

module.exports = errorHandler;
