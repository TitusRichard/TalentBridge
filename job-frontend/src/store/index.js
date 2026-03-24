import { configureStore } from "@reduxjs/toolkit";
import adminReducer from "./slices/adminSlice";
import userReducer from "./slices/userSlice";
import recruiterReducer from "./slices/recruiterSlice";

export const store = configureStore({
  reducer: {
    admin: adminReducer,
    user: userReducer,
    recruiter: recruiterReducer,
  },
});
