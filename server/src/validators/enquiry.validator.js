export function normalizeEnquiryInput(data = {}) {
  const name = typeof data.name === "string" ? data.name : (typeof data.fullName === "string" ? data.fullName : "");
  const email = typeof data.email === "string" ? data.email : "";
  const phone = typeof data.phone === "string" ? data.phone : "";
  const service = typeof data.service === "string" ? data.service : "";
  const budget = typeof data.budget === "string" ? data.budget : (typeof data.budgetRange === "string" ? data.budgetRange : "Discuss after scope");
  const deliveryDate = typeof data.deliveryDate === "string" ? data.deliveryDate : "";
  const referenceUrl = typeof data.referenceUrl === "string" ? data.referenceUrl : (typeof data.referenceLink === "string" ? data.referenceLink : "");
  const description = typeof data.description === "string" ? data.description : (typeof data.projectDetails === "string" ? data.projectDetails : "");

  return {
    name,
    email,
    phone,
    service,
    budget,
    deliveryDate,
    referenceUrl,
    description
  };
}

export function validateEnquiryInput(rawData) {
  const data = normalizeEnquiryInput(rawData);
  const errors = {};

  if (!data.name || typeof data.name !== "string" || data.name.trim().length < 2) {
    errors.name = "Full name must be at least 2 characters.";
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!data.email || typeof data.email !== "string" || !emailRegex.test(data.email.trim())) {
    errors.email = "A valid email address is required.";
  }

  if (!data.service || typeof data.service !== "string" || data.service.trim() === "") {
    errors.service = "Please select a required service.";
  }

  if (!data.description || typeof data.description !== "string" || data.description.trim().length < 10) {
    errors.description = "Project description must be at least 10 characters.";
  }

  if (data.referenceUrl && typeof data.referenceUrl === "string" && data.referenceUrl.trim() !== "") {
    let parsedRef = null;
    try {
      parsedRef = new URL(data.referenceUrl.trim());
    } catch {
      parsedRef = null;
    }
    if (!parsedRef || (parsedRef.protocol !== "http:" && parsedRef.protocol !== "https:")) {
      errors.referenceUrl = "Reference URL must be a valid website URL (including http/https).";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    normalizedData: data
  };
}
