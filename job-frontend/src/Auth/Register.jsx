import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerUserAPI } from "../services/allAPIs";

const Register = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "jobseeker",
  });
  const [focused, setFocused] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await registerUserAPI(formData);
      if (res.status === 201) {
        setSuccess("Account created! Redirecting to login…");
        setTimeout(() => navigate("/"), 1500);
      }
    } catch (err) {
      console.error("Register error:", err);
      if (err.response) {
        setError(err.response.data?.message || `Error ${err.response.status}: Registration failed.`);
      } else if (err.request) {
        setError("Cannot reach the server. Make sure the backend is running on port 3000.");
      } else {
        setError(err.message || "Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (field) =>
    `w-full pl-10 pr-4 py-3 rounded-xl border text-[#1E3A5F] text-sm placeholder-[#aab8cb] outline-none transition-all duration-200 bg-white
    ${focused === field
      ? "border-[#2E86DE] ring-2 ring-[#2E86DE]/20 bg-[#EBF4FF]"
      : "border-[#D8E2EE]"
    }`;

  const iconColor = (field) =>
    `absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200 ${
      focused === field ? "text-[#2E86DE]" : "text-[#6B7C93]"
    }`;

  return (
    <div className="min-h-screen flex font-sans">

      {/* ── Left Panel ── */}
      <div className="hidden lg:flex w-5/12 bg-gradient-to-br from-[#1E3A5F] via-[#16304f] to-[#0f2240] flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-[#2E86DE] opacity-10 pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-64 h-64 rounded-full bg-[#2E86DE] opacity-10 pointer-events-none" />

        {/* Logo */}
        <div className="flex items-center gap-3 z-10">
          <div className="w-10 h-10 bg-[#2E86DE] rounded-xl flex items-center justify-center">
            <svg className="w-5 h-5 fill-white" viewBox="0 0 24 24">
              <path d="M20 6h-2.18c.07-.44.18-.88.18-1.35C18 2.99 16.54 1.5 14.72 1.5c-1.22 0-2.3.72-2.97 1.8L12 4.35l-.75-1.05C10.58 2.22 9.5 1.5 8.28 1.5 6.46 1.5 5 2.99 5 4.65c0 .47.11.91.18 1.35H3c-1.1 0-2 .9-2 2v13c0 1.1.9 2 2 2h17c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z" />
            </svg>
          </div>
          <span className="text-white text-xl font-semibold tracking-wide">TalentBridge</span>
        </div>

        {/* Content */}
        <div className="z-10 space-y-6">
          <h2 className="text-4xl font-bold text-white leading-snug">
            Start Your <span className="text-[#5BA3F5]">Career Journey</span> Today
          </h2>
          <p className="text-white/50 text-sm leading-relaxed max-w-xs">
            Join thousands of professionals who found their dream jobs through TalentBridge.
          </p>

          {/* Feature list */}
          <ul className="space-y-3 mt-4">
            {[
              "Access 12,000+ verified job listings",
              "AI-powered job matching",
              "One-click applications",
              "Real-time application tracking",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-[#2E86DE]/30 flex items-center justify-center flex-shrink-0">
                  <svg className="w-3 h-3 text-[#5BA3F5]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <span className="text-white/70 text-sm">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-8 z-10">
          <div>
            <div className="text-white text-2xl font-bold">12K+</div>
            <div className="text-white/40 text-xs uppercase tracking-widest mt-1">Active Jobs</div>
          </div>
          <div className="w-px self-stretch bg-white/10" />
          <div>
            <div className="text-white text-2xl font-bold">4.8K</div>
            <div className="text-white/40 text-xs uppercase tracking-widest mt-1">Companies</div>
          </div>
          <div className="w-px self-stretch bg-white/10" />
          <div>
            <div className="text-white text-2xl font-bold">98%</div>
            <div className="text-white/40 text-xs uppercase tracking-widest mt-1">Match Rate</div>
          </div>
        </div>
      </div>

      {/* ── Right Form Side ── */}
      <div className="flex-1 flex items-center justify-center bg-[#F4F6F9] px-6 py-12">
        <div className="w-full max-w-md">

          {/* Mobile Logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 bg-[#2E86DE] rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
                <path d="M20 6h-2.18c.07-.44.18-.88.18-1.35C18 2.99 16.54 1.5 14.72 1.5c-1.22 0-2.3.72-2.97 1.8L12 4.35l-.75-1.05C10.58 2.22 9.5 1.5 8.28 1.5 6.46 1.5 5 2.99 5 4.65c0 .47.11.91.18 1.35H3c-1.1 0-2 .9-2 2v13c0 1.1.9 2 2 2h17c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z" />
              </svg>
            </div>
            <span className="text-[#1E3A5F] text-lg font-semibold">TalentBridge</span>
          </div>

          {/* Heading */}
          <p className="text-[#2E86DE] text-xs font-semibold uppercase tracking-widest mb-2">Get Started</p>
          <h1 className="text-3xl font-bold text-[#1E3A5F] mb-2">Create your account</h1>
          <p className="text-[#6B7C93] text-sm mb-8">Fill in your details to join TalentBridge for free.</p>

          {/* Error Message */}
          {error && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm flex items-center gap-2">
              <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              {error}
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-green-50 border border-green-200 text-green-600 text-sm flex items-center gap-2">
              <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/><polyline points="9 12 11 14 15 10"/>
              </svg>
              {success}
            </div>
          )}

          {/* Role Toggle */}
          <div className="flex gap-2 p-1 bg-[#D8E2EE]/50 rounded-xl mb-6">
            {[
              { value: "jobseeker", label: "Job Seeker", icon: (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                </svg>
              )},
              { value: "recruiter", label: "Recruiter", icon: (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>
                </svg>
              )},
            ].map(({ value, label, icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setFormData({ ...formData, role: value })}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200
                  ${formData.role === value
                    ? "bg-white text-[#1E3A5F] shadow-sm shadow-[#1E3A5F]/10"
                    : "text-[#6B7C93] hover:text-[#1E3A5F]"
                  }`}
              >
                {icon}
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Name */}
            <div>
              <label className="block text-xs font-semibold text-[#1E3A5F] mb-2 tracking-wide" htmlFor="name">
                Full Name
              </label>
              <div className="relative">
                <span className={iconColor("name")}>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                  </svg>
                </span>
                <input
                  id="name"
                  type="text"
                  name="name"
                  placeholder="John Doe"
                  value={formData.name}
                  onChange={handleChange}
                  onFocus={() => setFocused("name")}
                  onBlur={() => setFocused(null)}
                  required
                  className={inputClass("name")}
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-[#1E3A5F] mb-2 tracking-wide" htmlFor="email">
                Email Address
              </label>
              <div className="relative">
                <span className={iconColor("email")}>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                    <polyline points="22,6 12,13 2,6"/>
                  </svg>
                </span>
                <input
                  id="email"
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  onFocus={() => setFocused("email")}
                  onBlur={() => setFocused(null)}
                  required
                  className={inputClass("email")}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-[#1E3A5F] mb-2 tracking-wide" htmlFor="password">
                Password
              </label>
              <div className="relative">
                <span className={iconColor("password")}>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                  </svg>
                </span>
                <input
                  id="password"
                  type="password"
                  name="password"
                  placeholder="Create a strong password"
                  value={formData.password}
                  onChange={handleChange}
                  onFocus={() => setFocused("password")}
                  onBlur={() => setFocused(null)}
                  required
                  className={inputClass("password")}
                />
              </div>
              <p className="text-xs text-[#6B7C93] mt-1.5 ml-1">Use at least 8 characters with a mix of letters and numbers.</p>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#2E86DE] to-[#1a6cbf] text-white text-sm font-semibold tracking-wide shadow-lg shadow-[#2E86DE]/30 hover:shadow-[#2E86DE]/50 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading && (
                <svg className="animate-spin w-4 h-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
              )}
              {loading ? "Creating account…" : `Create ${formData.role === "recruiter" ? "Recruiter" : "Job Seeker"} Account`}
            </button>

            <p className="text-center text-xs text-[#6B7C93]">
              By registering, you agree to our{" "}
              <a href="#" className="text-[#2E86DE] hover:underline">Terms of Service</a>{" "}
              and{" "}
              <a href="#" className="text-[#2E86DE] hover:underline">Privacy Policy</a>.
            </p>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-[#D8E2EE]" />
            <span className="text-xs text-[#6B7C93]">Already have an account?</span>
            <div className="flex-1 h-px bg-[#D8E2EE]" />
          </div>

          <p className="text-center text-sm text-[#6B7C93]">
            <Link to="/" className="text-[#2E86DE] font-semibold hover:underline">
              Sign in instead
            </Link>
          </p>

        </div>
      </div>
    </div>
  );
};

export default Register;