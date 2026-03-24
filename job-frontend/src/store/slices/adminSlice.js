import { createSlice } from "@reduxjs/toolkit";

const adminSlice = createSlice({
  name: "admin",
  initialState: {
    // --- Users page ---
    usersSearch: "",
    usersFilterRole: "All",
    usersFilterStatus: "All",

    // --- Job Listing page ---
    jobsSearch: "",
    jobsFilterCat: "All",
    jobsFilterStatus: "All",
    jobsFilterType: "All",

    // --- Companies page ---
    companiesSearch: "",
    companiesFilterIndustry: "All",
    companiesFilterStatus: "All",
    companiesFilterSize: "All",

    // --- Applications page ---
    applicationsSearch: "",
    applicationsFilterStatus: "All",
    applicationsFilterType: "All",
  },
  reducers: {
    // Users
    setUsersSearch: (state, action) => { state.usersSearch = action.payload; },
    setUsersFilterRole: (state, action) => { state.usersFilterRole = action.payload; },
    setUsersFilterStatus: (state, action) => { state.usersFilterStatus = action.payload; },
    resetUsersFilters: (state) => {
      state.usersSearch = "";
      state.usersFilterRole = "All";
      state.usersFilterStatus = "All";
    },

    // Jobs
    setJobsSearch: (state, action) => { state.jobsSearch = action.payload; },
    setJobsFilterCat: (state, action) => { state.jobsFilterCat = action.payload; },
    setJobsFilterStatus: (state, action) => { state.jobsFilterStatus = action.payload; },
    setJobsFilterType: (state, action) => { state.jobsFilterType = action.payload; },
    resetJobsFilters: (state) => {
      state.jobsSearch = "";
      state.jobsFilterCat = "All";
      state.jobsFilterStatus = "All";
      state.jobsFilterType = "All";
    },

    // Companies
    setCompaniesSearch: (state, action) => { state.companiesSearch = action.payload; },
    setCompaniesFilterIndustry: (state, action) => { state.companiesFilterIndustry = action.payload; },
    setCompaniesFilterStatus: (state, action) => { state.companiesFilterStatus = action.payload; },
    setCompaniesFilterSize: (state, action) => { state.companiesFilterSize = action.payload; },
    resetCompaniesFilters: (state) => {
      state.companiesSearch = "";
      state.companiesFilterIndustry = "All";
      state.companiesFilterStatus = "All";
      state.companiesFilterSize = "All";
    },

    // Applications
    setApplicationsSearch: (state, action) => { state.applicationsSearch = action.payload; },
    setApplicationsFilterStatus: (state, action) => { state.applicationsFilterStatus = action.payload; },
    setApplicationsFilterType: (state, action) => { state.applicationsFilterType = action.payload; },
    resetApplicationsFilters: (state) => {
      state.applicationsSearch = "";
      state.applicationsFilterStatus = "All";
      state.applicationsFilterType = "All";
    },
  },
});

export const {
  setUsersSearch, setUsersFilterRole, setUsersFilterStatus, resetUsersFilters,
  setJobsSearch, setJobsFilterCat, setJobsFilterStatus, setJobsFilterType, resetJobsFilters,
  setCompaniesSearch, setCompaniesFilterIndustry, setCompaniesFilterStatus, setCompaniesFilterSize, resetCompaniesFilters,
  setApplicationsSearch, setApplicationsFilterStatus, setApplicationsFilterType, resetApplicationsFilters,
} = adminSlice.actions;

export default adminSlice.reducer;
