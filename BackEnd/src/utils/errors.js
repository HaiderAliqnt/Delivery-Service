export class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

export const parseId = (value, label = "ID") => {
    const n = Number(value);
    if (!Number.isInteger(n) || n <= 0) {
        throw new HttpError(400, `${label} is invalid`);
    }
    return n;
};

// Send an error response using the error's own status when it has one.
export const sendError = (res, err, fallback = 500) => {
    const status = err.status || (err.code === "22P02" ? 400 : fallback);
    if (status >= 500) console.error(err);
    return res.status(status).json({ success: false, message: err.message });
};
