// utils/dateFormatter.js

// Function to format date
const formatDate = (dateString) => {
  if (!dateString) return null;

  const date = new Date(dateString);

  // Format date part (YYYY-MM-DD)
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  // Format time part (h:mm AM/PM)
  let hours = date.getHours();
  let minutes = date.getMinutes();
  const ampm = hours >= 12 ? "PM" : "AM";

  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'
  minutes = minutes < 10 ? "0" + minutes : minutes;

  return `${year}-${month}-${day},${hours}:${minutes} ${ampm}`;
};

// Function to format multiple date fields in an object
const formatDateFields = (obj, dateFields) => {
  const formattedObj = { ...obj };

  dateFields.forEach((field) => {
    if (formattedObj[field]) {
      formattedObj[field] = formatDate(formattedObj[field]);
    }
  });

  return formattedObj;
};

module.exports = {
  formatDate,
  formatDateFields,
};
