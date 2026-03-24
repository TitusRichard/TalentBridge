const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: false,
    },

    email: {
      type: String,
      required: true,
      unique: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: ["jobseeker", "recruiter", "admin"],
      default: "jobseeker",
    },

    profileImage: {
      type: String,
      default: "https://cdn-icons-png.flaticon.com/128/3177/3177440.png",
    },

    phone: {
      type: String,
      default: "",
    },

    address: {
      type: String,
      default: "",
    },

    // Professional info
    headline: {
      type: String,         // e.g. "Senior Frontend Developer"
      default: "",
    },

    bio: {
      type: String,         // short about-me paragraph
      default: "",
    },

    currentCompany: {
      type: String,
      default: "",
    },

    currentJobTitle: {
      type: String,
      default: "",
    },

    yearsOfExperience: {
      type: Number,
      default: 0,
    },

    skills: {
      type: [String],       // ["React", "Node.js", "MongoDB"]
      default: [],
    },

    // Education
    education: [
      {
        institution: { type: String, default: "" },
        degree:      { type: String, default: "" },
        fieldOfStudy:{ type: String, default: "" },
        startYear:   { type: Number },
        endYear:     { type: Number },
      },
    ],

    // Work experience
    experience: [
      {
        company:    { type: String, default: "" },
        jobTitle:   { type: String, default: "" },
        location:   { type: String, default: "" },
        startDate:  { type: String, default: "" },  // "Jan 2022"
        endDate:    { type: String, default: "" },  // "Present"
        description:{ type: String, default: "" },
      },
    ],

    // Links
    resumeURL: {
      type: String,
      default: "",
    },

    linkedIn: {
      type: String,
      default: "",
    },

    github: {
      type: String,
      default: "",
    },

    portfolio: {
      type: String,
      default: "",
    },

    // Job seeker activity
    savedJobs: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Job",
      },
    ],

    appliedJobs: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Job",
      },
    ],
  },
  { timestamps: true }       // adds createdAt & updatedAt automatically
);

const User = mongoose.model("User", userSchema);

module.exports = User;
