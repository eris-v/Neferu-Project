const errorHandler = (err, req, res, next) => {
    console.error(err);

    const statusCode = err.statusCode || 500;

    res.status(statusCode).json({
        success: false,
        message: statusCode === 500 ? "Server error. Please try again." : err.message || "Internal server error.",
    });
};

export default errorHandler;
