import { createSlice } from "@reduxjs/toolkit";

const userSlice = createSlice({
  name: "user",
  initialState: {
    // --- Jobs page ---
    jobsSearch: "",
    jobsLocationFilter: "",
    jobsActiveCategory: "All",
    jobsActiveTypes: [],        // array of selected job types
    jobsSortBy: "Newest",

    // --- Companies page ---
    companiesSearch: "",
    companiesActiveIndustry: "All",
    companiesActiveSize: "Any Size",
    companiesFeaturedOnly: false,

    // --- Salary Guide page ---
    salarySearch: "",
    salaryActiveIndustry: "All",
  },
  reducers: {
    // Jobs page
    setJobsSearch: (state, action) => { state.jobsSearch = action.payload; },
    setJobsLocationFilter: (state, action) => { state.jobsLocationFilter = action.payload; },
    setJobsActiveCategory: (state, action) => { state.jobsActiveCategory = action.payload; },
    setJobsActiveTypes: (state, action) => { state.jobsActiveTypes = action.payload; },
    setJobsSortBy: (state, action) => { state.jobsSortBy = action.payload; },
    resetJobsFilters: (state) => {
      state.jobsSearch = "";
      state.jobsLocationFilter = "";
      state.jobsActiveCategory = "All";
      state.jobsActiveTypes = [];
      state.jobsSortBy = "Newest";
    },

    // Companies page
    setCompaniesSearch: (state, action) => { state.companiesSearch = action.payload; },
    setCompaniesActiveIndustry: (state, action) => { state.companiesActiveIndustry = action.payload; },
    setCompaniesActiveSize: (state, action) => { state.companiesActiveSize = action.payload; },
    setCompaniesFeaturedOnly: (state, action) => { state.companiesFeaturedOnly = action.payload; },
    resetCompaniesFilters: (state) => {
      state.companiesSearch = "";
      state.companiesActiveIndustry = "All";
      state.companiesActiveSize = "Any Size";
      state.companiesFeaturedOnly = false;
    },

    // Salary Guide page
    setSalarySearch: (state, action) => { state.salarySearch = action.payload; },
    setSalaryActiveIndustry: (state, action) => { state.salaryActiveIndustry = action.payload; },
    resetSalaryFilters: (state) => {
      state.salarySearch = "";
      state.salaryActiveIndustry = "All";
    },
  },
});

export const {
  setJobsSearch, setJobsLocationFilter, setJobsActiveCategory, setJobsActiveTypes,
  setJobsSortBy, resetJobsFilters,
  setCompaniesSearch, setCompaniesActiveIndustry, setCompaniesActiveSize,
  setCompaniesFeaturedOnly, resetCompaniesFilters,
  setSalarySearch, setSalaryActiveIndustry, resetSalaryFilters,
} = userSlice.actions;

export default userSlice.reducer;
