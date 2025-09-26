const isValidNo = function (number) {
    const validnumber = /^[6789]\d{9}$/
    return validnumber.test(number);
  };

const isValidPdf = function (name) {
const linkRegex = /\.pdf$/i;
return linkRegex.test(name);
};

const isValidEmail = function (email){
    let linkRegex =/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/
    return linkRegex.test(email)
}

const Exc = (fn) => async (req, res, next) => {
  try {
    //   const result = await fn(req, res, next);

    //   if (result && typeof result === "object" && result.custom) {
    //       const { status = 200, message = "Operation successful", data = null } = result;
    //       return res.status(status).json({
    //           status: true,
    //           message,
    //           data,
    //       });
    //   }

    //   if (!res.headersSent) {
    //       res.status(200).json({
    //           status: true,
    //           message: "Operation successful",
    //           data: result || null,
    //       });
    //   }
    const result = await fn(req, res, next);

    if (result && typeof result === "object" && result.custom) {
        const { status = 200, message = "Operation successful", data } = result;
        const response = {
            status: true,
            message
        };
        
        if (data !== null && data !== undefined) {
            response.data = data;
        }
        
        return res.status(status).json(response);
    }

    if (!res.headersSent) {
        const response = {
            status: true,
            message: "Operation successful"
        };
        
        if (result !== null && result !== undefined) {
            response.data = result;
        }
        
        res.status(200).json(response);
    }
  } catch (err) {
    console.log(err,"__err")
      const status = err.status || 500;
      const message = err.message || "Failed! Please try again later.";

      if (process.env.NODE_ENV === "dev" && status >= 500) {
          console.error("Error:", err);
      }
      res.status(status).json({
          status: false,
          message,
      });
  }
};



const throwError = (message, status) => {
  const error = new Error(message);
  error.status = status;
  throw error;
};

module.exports = {isValidNo,isValidPdf,isValidEmail, Exc, throwError}