import { CheckCircle2, AlertCircle, Loader2, Send, Mail, Phone, MapPin, Instagram, Linkedin } from "lucide-react";
import { useState } from "react";
import Container, { SECTION_PAD_CLASS } from "../components/ui/Container.jsx";
import SectionHeading from "../components/ui/SectionHeading.jsx";
import { apiFetch, isPlaceholderPhone } from "../lib/api.js";
import { useCmsCollection } from "../lib/useCmsCollection.js";
import { useSiteSettings } from "../lib/useSiteSettings.js";

const DEFAULT_CONTACT = {
  heroLabel: "Get In Touch",
  heroTitle: "Start Your Project With Us",
  heroDescription:
    "We collaborate with luxury wedding photographers, filmmakers, and creative brands around the globe. Tell us about your vision.",
  sectionLabel: "Direct Contact",
  sectionTitle: "Reach Out to Us",
  email: "hello@theeditingtable.com",
  phone: "",
  locations: "Mohali, Punjab • Panchkula • Global Remote",
  faqTitle: "Frequently Asked Questions",
  faqs: [
    {
      question: "What is your typical turnaround time?",
      answer: "Standard video edits are delivered within 5–7 business days. Rush delivery is available upon request."
    },
    {
      question: "How do I send my RAW files?",
      answer: "We support direct cloud uploads via Dropbox, Google Drive, WeTransfer, or Vimeo links."
    }
  ]
};

const DEFAULT_SERVICES = [
  { _id: "s1", title: "Editorial Video Editing" },
  { _id: "s2", title: "High-End Color Grading" },
  { _id: "s3", title: "Luxury Retouching" },
  { _id: "s4", title: "Full Post-Production Suite" }
];

const DEFAULT_BUDGET_RANGES = [
  "$1,000 - $2,500",
  "$2,500 - $5,000",
  "$5,000 - $10,000",
  "$10,000+"
];

export default function ContactPage() {
  const { items: services } = useCmsCollection("/api/v1/cms/services", "services");
  const { settings } = useSiteSettings();
  const cmsContact = settings.publicContent?.contact || {};

  const contact = {
    heroLabel: cmsContact.heroLabel || DEFAULT_CONTACT.heroLabel,
    heroTitle: cmsContact.heroTitle || DEFAULT_CONTACT.heroTitle,
    heroDescription: cmsContact.heroDescription || DEFAULT_CONTACT.heroDescription,
    sectionLabel: cmsContact.sectionLabel || DEFAULT_CONTACT.sectionLabel,
    sectionTitle: cmsContact.sectionTitle || DEFAULT_CONTACT.sectionTitle,
    email: cmsContact.email || DEFAULT_CONTACT.email,
    phone: cmsContact.phone || DEFAULT_CONTACT.phone,
    locations: cmsContact.locations || DEFAULT_CONTACT.locations,
    faqTitle: cmsContact.faqTitle || DEFAULT_CONTACT.faqTitle,
    faqs: Array.isArray(cmsContact.faqs) && cmsContact.faqs.length > 0 ? cmsContact.faqs : DEFAULT_CONTACT.faqs,
  };

  const displayServices = Array.isArray(services) && services.length > 0 ? services : DEFAULT_SERVICES;
  const cmsBudgets = settings.publicContent?.budgetRanges;
  const budgetRanges = Array.isArray(cmsBudgets) && cmsBudgets.length > 0 ? cmsBudgets : DEFAULT_BUDGET_RANGES;

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    service: "",
    budget: "",
    deliveryDate: "",
    referenceUrl: "",
    description: ""
  });

  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [responseMsg, setResponseMsg] = useState("");
  const [validationErrors, setValidationErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (validationErrors[name]) {
      setValidationErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      errors.name = "Full name must be at least 2 characters.";
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim() || !emailRegex.test(formData.email.trim())) {
      errors.email = "Please enter a valid email address.";
    }
    if (!formData.service.trim()) {
      errors.service = "Please select a service.";
    }
    if (!formData.description.trim() || formData.description.trim().length < 10) {
      errors.description = "Project description must be at least 10 characters.";
    }
    const rawRef = formData.referenceUrl.trim();
    if (rawRef) {
      let parsedRef = null;
      try {
        parsedRef = new URL(rawRef);
      } catch {
        parsedRef = null;
      }
      if (!parsedRef || (parsedRef.protocol !== "http:" && parsedRef.protocol !== "https:")) {
        errors.referenceUrl = "Reference URL must be a valid website URL (starting with http:// or https://).";
      }
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === "loading") return;
    if (!validateForm()) return;

    setStatus("loading");
    setResponseMsg("");

    try {
      const result = await apiFetch("/api/v1/enquiries", {
        method: "POST",
        body: JSON.stringify(formData)
      });

      if (result.success) {
        setStatus("success");
        setResponseMsg(result.message || "Your enquiry has been received successfully!");
        setFormData({
          name: "",
          email: "",
          phone: "",
          service: "",
          budget: "",
          deliveryDate: "",
          referenceUrl: "",
          description: ""
        });
      } else {
        setStatus("error");
        setResponseMsg(result.message || "An error occurred while submitting your enquiry.");
        if (result.errors) setValidationErrors(result.errors);
      }
    } catch (error) {
      setStatus("error");
      setResponseMsg(error.message || "Unable to connect to the server. Please try again.");
      const serverFieldErrors = error.payload?.data?.errors || error.payload?.errors;
      if (serverFieldErrors && typeof serverFieldErrors === "object") {
        setValidationErrors(serverFieldErrors);
      }
    }
  };

  return (
    <div className="pt-20 sm:pt-24">
      {/* Hero Banner */}
      <section className={`relative ${SECTION_PAD_CLASS} bg-sage-secondary/40 border-b border-sage-border/60`}>
        <Container size="medium" className="text-center space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[rgb(72,125,72)]/30 bg-sage-card/80 px-3.5 py-1 backdrop-blur-md shadow-xs">
            <Mail className="h-3.5 w-3.5 text-site" />
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-site">
              {contact.heroLabel}
            </span>
          </div>

          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-normal text-forest leading-tight">
            {contact.heroTitle}
          </h1>

          <p className="text-sm sm:text-base text-sage-muted max-w-2xl mx-auto leading-relaxed">
            {contact.heroDescription}
          </p>
        </Container>
      </section>

      {/* Main Form & Info Section */}
      <section id="inquiry-form" className={`${SECTION_PAD_CLASS} scroll-mt-24`}>
        <Container className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
          {/* Contact Information */}
          <div className="space-y-6">
            <SectionHeading
              label={contact.sectionLabel}
              title={contact.sectionTitle}
              align="left"
            />

            <div className="space-y-4 rounded-2xl border border-sage-border/80 bg-white p-6 shadow-xs">
              <div className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sage-secondary border border-sage-border text-site">
                  <Mail className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-heading text-base text-forest">Direct Email</h3>
                  <a href={`mailto:${contact.email}`} className="text-xs text-sage-muted hover:text-site transition-colors">
                    {contact.email}
                  </a>
                </div>
              </div>

              {contact.phone && !isPlaceholderPhone(contact.phone) && (
                <div className="flex items-start gap-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sage-secondary border border-sage-border text-site">
                    <Phone className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-heading text-base text-forest">Phone</h3>
                    <p className="text-xs text-sage-muted">{contact.phone}</p>
                  </div>
                </div>
              )}

              {contact.locations && (
                <div className="flex items-start gap-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sage-secondary border border-sage-border text-site">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-heading text-base text-forest">Locations</h3>
                    <p className="text-xs text-sage-muted">{contact.locations}</p>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sage-secondary border border-sage-border text-site">
                  <Instagram className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-heading text-base text-forest">Instagram</h3>
                  <a
                    href="https://www.instagram.com/the.editingtable?stkn=MWdrdHZlY21tMmYzcw=="
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-sage-muted hover:text-site transition-colors"
                  >
                    @the.editingtable
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sage-secondary border border-sage-border text-site">
                  <Linkedin className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-heading text-base text-forest">LinkedIn</h3>
                  <a
                    href="https://www.linkedin.com/company/the-editing-table/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-sage-muted hover:text-site transition-colors"
                  >
                    The Editing Table
                  </a>
                </div>
              </div>
            </div>

            {contact.faqs && contact.faqs.length > 0 && (
              <div className="rounded-2xl border border-sage-border/80 bg-sage-secondary/30 p-5 space-y-2.5">
                <h4 className="font-heading text-lg text-forest">{contact.faqTitle}</h4>
                {contact.faqs.map((faq) => (
                  <p key={faq.question} className="text-xs text-sage-muted leading-relaxed">
                    <strong>{faq.question}</strong> {faq.answer}
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Enquiry Form */}
          <div className="rounded-2xl border border-sage-border/90 bg-white p-6 sm:p-8 shadow-xs space-y-5">
            <h2 className="font-heading text-2xl text-forest font-normal">Project Inquiry Form</h2>

            {status === "success" && (
              <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-emerald-900 text-sm">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                <span>{responseMsg}</span>
              </div>
            )}

            {status === "error" && (
              <div className="flex items-center gap-3 rounded-2xl bg-rose-50 border border-rose-200 p-4 text-rose-900 text-sm">
                <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
                <span>{responseMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="inquiry-name" className="block text-xs font-semibold uppercase tracking-wider text-sage-muted mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    id="inquiry-name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Elena Vance"
                    className="field-luxury"
                    required
                  />
                  {validationErrors.name && (
                    <p className="text-xs text-rose-600 mt-1">{validationErrors.name}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="inquiry-email" className="block text-xs font-semibold uppercase tracking-wider text-sage-muted mb-2">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    id="inquiry-email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="elena@ateliervance.com"
                    className="field-luxury"
                    required
                  />
                  {validationErrors.email && (
                    <p className="text-xs text-rose-600 mt-1">{validationErrors.email}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="inquiry-phone" className="block text-xs font-semibold uppercase tracking-wider text-sage-muted mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    id="inquiry-phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+1 (555) 000-0000"
                    className="field-luxury"
                  />
                </div>

                <div>
                  <label htmlFor="inquiry-service" className="block text-xs font-semibold uppercase tracking-wider text-sage-muted mb-2">
                    Required Service *
                  </label>
                  <select
                    id="inquiry-service"
                    name="service"
                    value={formData.service}
                    onChange={handleChange}
                    className="field-luxury cursor-pointer"
                    required
                  >
                    <option value="">Select a service</option>
                    {displayServices.map((service) => (
                      <option key={service._id || service.title} value={service.title}>
                        {service.title}
                      </option>
                    ))}
                  </select>
                  {validationErrors.service && (
                    <p className="text-xs text-rose-600 mt-1">{validationErrors.service}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="inquiry-budget" className="block text-xs font-semibold uppercase tracking-wider text-sage-muted mb-2">
                    Estimated Budget Range
                  </label>
                  <select
                    id="inquiry-budget"
                    name="budget"
                    value={formData.budget}
                    onChange={handleChange}
                    className="field-luxury cursor-pointer"
                  >
                    <option value="">Select a budget range</option>
                    {budgetRanges.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="inquiry-delivery-date" className="block text-xs font-semibold uppercase tracking-wider text-sage-muted mb-2">
                    Expected Delivery Date
                  </label>
                  <input
                    type="date"
                    id="inquiry-delivery-date"
                    name="deliveryDate"
                    value={formData.deliveryDate}
                    onChange={handleChange}
                    className="field-luxury cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="inquiry-reference-url" className="block text-xs font-semibold uppercase tracking-wider text-sage-muted mb-2">
                  Cloud Link or Reference URL (Dropbox, Drive, Vimeo)
                </label>
                <input
                  id="inquiry-reference-url"
                  type="text"
                  name="referenceUrl"
                  value={formData.referenceUrl}
                  onChange={handleChange}
                  placeholder="https://dropbox.com/s/your-raw-files"
                  className="field-luxury"
                />
                {validationErrors.referenceUrl && (
                  <p className="text-xs text-rose-600 mt-1">{validationErrors.referenceUrl}</p>
                )}
              </div>

              <div>
                <label htmlFor="inquiry-description" className="block text-xs font-semibold uppercase tracking-wider text-sage-muted mb-2">
                  Project Description & Requirements *
                </label>
                <textarea
                  id="inquiry-description"
                  name="description"
                  rows={4}
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe camera profiles used, number of RAW photos / footage size, music preferences, and style notes..."
                  className="field-luxury py-3"
                  required
                />
                {validationErrors.description && (
                  <p className="text-xs text-rose-600 mt-1">{validationErrors.description}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={status === "loading"}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[rgb(72,125,72)] px-8 py-4 text-sm font-semibold text-white transition-all hover:bg-[#7C9B69] hover:shadow-sage disabled:opacity-50 cursor-pointer"
              >
                {status === "loading" ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" /> Submitting Enquiry...
                  </>
                ) : (
                  <>
                    Submit Project Enquiry <Send className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </Container>
      </section>
    </div>
  );
}
