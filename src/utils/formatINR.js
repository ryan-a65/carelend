export const formatINR = (amount) => {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
};
