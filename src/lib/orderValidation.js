const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
const INDIAN_PIN_REGEX = /^[1-9][0-9]{5}$/;

export function normalizeIndianPhone(rawPhone) {
  const digits = String(rawPhone ?? "").replace(/[\s\-()]/g, "");
  if (digits.startsWith("+91")) return digits.slice(3);
  if (digits.startsWith("91") && digits.length === 12) return digits.slice(2);
  if (digits.startsWith("0") && digits.length === 11) return digits.slice(1);
  return digits;
}

export function validateCheckoutForm(values) {
  const errors = {};

  const fullName = String(values?.fullName ?? "").trim();
  const email = String(values?.email ?? "").trim();
  const normalizedPhone = normalizeIndianPhone(values?.phone);
  const houseNumber = String(values?.houseNumber ?? "").trim();
  const street = String(values?.street ?? "").trim();
  const city = String(values?.city ?? "").trim();
  const state = String(values?.state ?? "").trim();
  const pinCode = String(values?.pinCode ?? "").trim();
  const country = String(values?.country ?? "").trim();

  if (fullName.length < 2) {
    errors.fullName = "Please enter your full name.";
  }

  if (!EMAIL_REGEX.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!INDIAN_PHONE_REGEX.test(normalizedPhone)) {
    errors.phone = "Enter a valid 10-digit Indian mobile number.";
  }

  if (!houseNumber) {
    errors.houseNumber = "House/Flat number is required.";
  }

  if (!street) {
    errors.street = "Street/Area is required.";
  }

  if (!city) {
    errors.city = "City is required.";
  }

  if (!state) {
    errors.state = "State is required.";
  }

  if (!INDIAN_PIN_REGEX.test(pinCode)) {
    errors.pinCode = "Enter a valid 6-digit Indian PIN code.";
  }

  if (!country) {
    errors.country = "Country is required.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    normalizedValues: {
      fullName,
      email,
      phone: normalizedPhone,
      shippingAddress: {
        house_number: houseNumber,
        street,
        city,
        state,
        pin_code: pinCode,
        country,
      },
    },
  };
}

export function formatOrderDate(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatShippingAddress(addr) {
  if (!addr || typeof addr !== "object") return "";
  const line1 = [addr.house_number, addr.street].filter(Boolean).join(", ");
  const line2 = [addr.city, addr.state, addr.pin_code].filter(Boolean).join(", ");
  return [line1, line2, addr.country].filter(Boolean).join(" • ");
}
