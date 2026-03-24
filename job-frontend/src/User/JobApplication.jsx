import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getJobByIdAPI, applyForJobAPI } from "../services/allAPIs";

const NAV_LINKS = [
  { label: "Find Jobs",    to: "/jobs" },
  { label: "Companies",   to: "/companies" },
  { label: "Salary Guide", to: "/salary" },
  { label: "Resources",   to: "/resources" },
];

const LOGO_COLORS = [
  "bg-[#2E86DE]","bg-[#1E3A5F]","bg-[#27AE60]","bg-[#E74C3C]",
  "bg-[#8E44AD]","bg-[#F39C12]","bg-[#16A085]","bg-[#D35400]",
  "bg-[#2980B9]","bg-[#C0392B]","bg-[#1ABC9C]","bg-[#7D3C98]",
];

const JobApplication = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const resumeRef = useRef(null);

  /* ── auth ── */
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const user = JSON.parse(sessionStorage.getItem("user") || "null");
  const isLoggedIn = !!user;
  const getInitials = (name = "") =>
    name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "U";
  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/");
  };

  /* redirect if not logged in */
  useEffect(() => {
    if (!isLoggedIn) navigate("/");
  }, [isLoggedIn, navigate]);

  /* ── job fetch ── */
  const [job, setJob] = useState(null);
  const [jobLoading, setJobLoading] = useState(true);
  const [jobError, setJobError] = useState(null);

  useEffect(() => {
    const fetchJob = async () => {
      try {
        const res = await getJobByIdAPI(id);
        if (res.status === 200) setJob(res.data.job || res.data);
        else setJobError("Job not found.");
      } catch {
        setJobError("Failed to load job.");
      } finally {
        setJobLoading(false);
      }
    };
    fetchJob();
  }, [id]);

  /* ── form state ── */
  const [resumeFile, setResumeFile] = useState(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const logoColor = job
    ? LOGO_COLORS[(job.company?.charCodeAt(0) || 65) % LOGO_COLORS.length]
    : "bg-[#2E86DE]";
  const logoText = job?.company
    ? job.company.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)
    : "??";

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const allowed = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
    if (!allowed.includes(file.type)) {
      setSubmitError("Only PDF or Word documents are accepted.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setSubmitError("File must be under 5 MB.");
      return;
    }
    setSubmitError(null);
    setResumeFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!resumeFile) {
      setSubmitError("Please upload your resume.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const formData = new FormData();
      formData.append("resume", resumeFile);
      if (coverLetter.trim()) formData.append("coverLetter", coverLetter.trim());

      const res = await applyForJobAPI(id, formData);
      if (res.status === 200 || res.status === 201) {
        setSubmitted(true);
      } else {
        const msg = res.data?.message || "Failed to submit application.";
        setSubmitError(msg);
      }
    } catch (err) {
      setSubmitError(err?.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] font-sans">
      {/* ── NAV ── */}
      <nav className="bg-white border-b border-[#D8E2EE] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/home" className="flex items-center gap-2 flex-shrink-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#2E86DE] to-[#1E3A5F] flex items-center justify-center">
              <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M20 6h-2.18c.07-.44.18-.88.18-1.38C18 2.08 15.92 0 13.38 0c-1.38 0-2.59.56-3.5 1.47L8 3l-1.88-1.53C5.21.56 4 0 2.62 0 .08 0-2 2.08-2 4.62c0 .5.11.94.18 1.38H-2c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h22c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z"/>
              </svg>
            </div>
            <span className="text-lg font-bold text-[#1E3A5F]">TalentBridge</span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            {NAV_LINKS.map(({ label, to }) => (
              <Link key={label} to={to} className={`text-sm font-medium transition-colors ${label === "Find Jobs" ? "text-[#2E86DE]" : "text-[#6B7C93] hover:text-[#1E3A5F]"}`}>{label}</Link>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3">
            {isLoggedIn ? (
              <div className="relative">
                <button onClick={() => setProfileMenuOpen(!profileMenuOpen)} className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#D8E2EE] hover:border-[#2E86DE] hover:bg-[#EBF4FF] transition-all">
                  <div className="w-7 h-7 rounded-lg bg-[#2E86DE] flex items-center justify-center text-white text-xs font-bold">
                    {getInitials(user?.fullName || user?.name || "")}
                  </div>
                  <span className="text-sm font-medium text-[#1E3A5F]">{user?.fullName || user?.name || "User"}</span>
                  <svg className="w-3.5 h-3.5 text-[#6B7C93]" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd"/>
                  </svg>
                </button>
                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-44 bg-white border border-[#D8E2EE] rounded-xl shadow-lg py-1 z-50">
                    <Link to="/profile" className="block px-4 py-2 text-sm text-[#1E3A5F] hover:bg-[#F4F6F9]" onClick={() => setProfileMenuOpen(false)}>My Profile</Link>
                    <hr className="my-1 border-[#D8E2EE]" />
                    <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50">Log Out</button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/" className="text-sm font-semibold text-[#6B7C93] hover:text-[#1E3A5F] px-4 py-2 rounded-xl border border-[#D8E2EE] transition-all">Sign In</Link>
                <Link to="/register" className="text-sm font-semibold text-white bg-[#2E86DE] hover:bg-[#1a6cbf] px-4 py-2 rounded-xl transition-all">Get Started</Link>
              </>
            )}
          </div>

          <button className="md:hidden text-[#1E3A5F]" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              {mobileMenuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
                : <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16"/>}
            </svg>
          </button>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-[#D8E2EE] px-4 py-3 space-y-2">
            {NAV_LINKS.map(({ label, to }) => (
              <Link key={label} to={to} className="block text-sm font-medium text-[#6B7C93] py-1" onClick={() => setMobileMenuOpen(false)}>{label}</Link>
            ))}
          </div>
        )}
      </nav>

      {/* ── MAIN ── */}
      <main className="max-w-3xl mx-auto px-4 py-10">

        {/* Back */}
        <button
          onClick={() => navigate(`/jobs/${id}`)}
          className="flex items-center gap-1.5 text-sm text-[#6B7C93] hover:text-[#2E86DE] mb-6 transition-colors"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5m0 0l7 7m-7-7l7-7"/>
          </svg>
          Back to Job Details
        </button>

        {/* Job Loading */}
        {jobLoading && (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-4 border-[#2E86DE] border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}

        {/* Job Error */}
        {!jobLoading && jobError && (
          <div className="bg-white rounded-2xl border border-red-200 p-8 text-center">
            <p className="text-red-500 font-semibold">{jobError}</p>
          </div>
        )}

        {/* ── SUCCESS STATE ── */}
        {submitted && (
          <div className="bg-white rounded-2xl border border-[#D8E2EE] p-10 flex flex-col items-center text-center gap-4">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
              <svg className="w-8 h-8 text-green-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </div>
            <h2 className="text-xl font-bold text-[#1E3A5F]">Application Submitted!</h2>
            <p className="text-sm text-[#6B7C93] max-w-sm">
              Your application for <span className="font-semibold text-[#1E3A5F]">{job?.title}</span> at <span className="font-semibold text-[#1E3A5F]">{job?.company}</span> has been received. We'll notify you about updates.
            </p>
            <div className="flex gap-3 mt-2">
              <button
                onClick={() => navigate("/jobs")}
                className="px-5 py-2.5 rounded-xl border border-[#D8E2EE] text-sm font-semibold text-[#6B7C93] hover:border-[#1E3A5F] hover:text-[#1E3A5F] transition-all"
              >
                Browse More Jobs
              </button>
              <button
                onClick={() => navigate("/profile")}
                className="px-5 py-2.5 rounded-xl bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold transition-all"
              >
                View My Applications
              </button>
            </div>
          </div>
        )}

        {/* ── FORM ── */}
        {!submitted && !jobLoading && !jobError && job && (
          <div className="space-y-5">

            {/* Job summary card */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-5 flex items-center gap-4">
              <div className={`${logoColor} w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-base flex-shrink-0`}>
                {logoText}
              </div>
              <div>
                <h2 className="font-bold text-[#1E3A5F] text-base">{job.title}</h2>
                <p className="text-[#6B7C93] text-sm">{job.company} · {job.location}</p>
                <div className="flex gap-2 mt-1">
                  <span className="text-xs bg-[#EBF4FF] text-[#2E86DE] px-2 py-0.5 rounded-full">{job.jobType}</span>
                  {job.salary && <span className="text-xs text-[#6B7C93]">{job.salary}</span>}
                </div>
              </div>
            </div>

            {/* Application form card */}
            <div className="bg-white rounded-2xl border border-[#D8E2EE] p-6">
              <h3 className="text-lg font-bold text-[#1E3A5F] mb-1">Submit Your Application</h3>
              <p className="text-xs text-[#6B7C93] mb-6">Fill in the details below to apply for this position.</p>

              <form onSubmit={handleSubmit} className="space-y-5">

                {/* Applicant info (read-only) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">Full Name</label>
                    <input
                      type="text"
                      value={user?.fullName || user?.name || ""}
                      readOnly
                      className="w-full px-3 py-2.5 rounded-xl border border-[#D8E2EE] bg-[#F4F6F9] text-sm text-[#6B7C93] cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">Email</label>
                    <input
                      type="email"
                      value={user?.email || user?.userMail || ""}
                      readOnly
                      className="w-full px-3 py-2.5 rounded-xl border border-[#D8E2EE] bg-[#F4F6F9] text-sm text-[#6B7C93] cursor-not-allowed"
                    />
                  </div>
                </div>

                {/* Resume Upload */}
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">
                    Resume / CV <span className="text-red-500">*</span>
                  </label>
                  <div
                    onClick={() => resumeRef.current?.click()}
                    className={`relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 ${
                      resumeFile
                        ? "border-[#2E86DE] bg-[#EBF4FF]"
                        : "border-[#D8E2EE] hover:border-[#2E86DE] hover:bg-[#F4F6F9]"
                    }`}
                  >
                    <input
                      ref={resumeRef}
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                    {resumeFile ? (
                      <div className="flex items-center justify-center gap-3">
                        <svg className="w-6 h-6 text-[#2E86DE]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
                        </svg>
                        <div className="text-left">
                          <p className="text-sm font-semibold text-[#1E3A5F]">{resumeFile.name}</p>
                          <p className="text-xs text-[#6B7C93]">{(resumeFile.size / 1024).toFixed(0)} KB · Click to change</p>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <svg className="w-8 h-8 text-[#6B7C93] mx-auto mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                        </svg>
                        <p className="text-sm font-medium text-[#1E3A5F]">Click to upload resume</p>
                        <p className="text-xs text-[#6B7C93] mt-0.5">PDF, DOC, DOCX · Max 5 MB</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Cover Letter */}
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A5F] mb-1.5">
                    Cover Letter <span className="text-[#6B7C93] font-normal">(optional)</span>
                  </label>
                  <textarea
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    placeholder="Tell the employer why you're a great fit for this role…"
                    rows={6}
                    className="w-full px-4 py-3 rounded-xl border border-[#D8E2EE] focus:outline-none focus:ring-2 focus:ring-[#2E86DE]/30 focus:border-[#2E86DE] text-sm text-[#1E3A5F] placeholder-[#B0BEC5] resize-none transition-all"
                  />
                  <p className="text-xs text-[#6B7C93] mt-1 text-right">{coverLetter.length} / 2000</p>
                </div>

                {/* Error */}
                {submitError && (
                  <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                    <svg className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                    </svg>
                    <p className="text-sm text-red-600">{submitError}</p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/jobs/${id}`)}
                    className="flex-1 py-3 rounded-xl border border-[#D8E2EE] text-sm font-semibold text-[#6B7C93] hover:border-[#1E3A5F] hover:text-[#1E3A5F] transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-3 rounded-xl bg-[#2E86DE] hover:bg-[#1a6cbf] text-white text-sm font-semibold transition-all shadow-md shadow-[#2E86DE]/20 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Submitting…
                      </>
                    ) : (
                      "Submit Application"
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default JobApplication;
