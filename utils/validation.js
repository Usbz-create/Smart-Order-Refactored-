function isValidPin(pin) {
  return typeof pin === "string" && pin.length >= 4 && pin.length <= 20;
}

function isValidPrice(price) {
  return typeof price === "number" && !Number.isNaN(price) && price >= 0;
}

module.exports = { isValidPin, isValidPrice };
