import { createSlice } from "@reduxjs/toolkit";

const recruiterSlice = createSlice({
  name: "recruiter",
  initialState: {
    // --- Jobs page ---
    jobsSearch: "",
    jobsFilterCat: "All",
    jobsFilterType: "All Types",
    jobsFilterStatus: "All Status",

    // --- Applications page ---
    applicationsSearch: "",
    applicationsFilterJob: "All Jobs",
    applicationsFilterStatus: "All Status",
    applicationsFilterScore: "All Scores",
  },
  reducers: {
    // Jobs page
    setJobsSearch: (state, action) => { state.jobsSearch = action.payload; },
    setJobsFilterCat: (state, action) => { state.jobsFilterCat = action.payload; },
    setJobsFilterType: (state, action) => { state.jobsFilterType = action.payload; },
    setJobsFilterStatus: (state, action) => { state.jobsFilterStatus = action.payload; },
    resetJobsFilters: (state) => {
      state.jobsSearch = "";
      state.jobsFilterCat = "All";
      state.jobsFilterType = "All Types";
      state.jobsFilterStatus = "All Status";
    },

    // Applications page
    setApplicationsSearch: (state, action) => { state.applicationsSearch = action.payload; },
    setApplicationsFilterJob: (state, action) => { state.applicationsFilterJob = action.payload; },
    setApplicationsFilterStatus: (state, action) => { state.applicationsFilterStatus = action.payload; },
    setApplicationsFilterScore: (state, action) => { state.applicationsFilterScore = action.payload; },
    resetApplicationsFilters: (state) => {
      state.applicationsSearch = "";
      state.applicationsFilterJob = "All Jobs";
      state.applicationsFilterStatus = "All Status";
      state.applicationsFilterScore = "All Scores";
    },
  },
});

export const {
  setJobsSearch, setJobsFilterCat, setJobsFilterType, setJobsFilterStatus, resetJobsFilters,
  setApplicationsSearch, setApplicationsFilterJob, setApplicationsFilterStatus,
  setApplicationsFilterScore, resetApplicationsFilters,
} = recruiterSlice.actions;

export default recruiterSlice.reducer;
