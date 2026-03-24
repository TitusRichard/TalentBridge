import './App.css'
import {Routes, Route} from 'react-router-dom'
import Login from './Auth/Login'
import Register from './Auth/Register'
import Home from './User/Home'
import Profile from './User/Profile'
import Jobs from './User/Jobs'
import Comapnaies from './User/Companies'
import CompanyDetails from './User/CompanyDetails'
import Salary from './User/SalaryGuide'
import Resources from './User/Resources'
import JobDetails from './User/JobDetails'
import JobApplication from './User/jobApplication'


import AdminDashboard from './Admin/AdminDashboard'
import AdminJobListing from './Admin/AdminJobListing'
import AdminUsers from './Admin/AdminUsers'
import AdminCompanies from './Admin/AdminCompanies'
import AdminApplications from './Admin/AdminApplications'
import AdmijnSettings from './Admin/AdminSettings'
import AdminAnalytics from './Admin/AdminAnalytics'


import RecruiterDashboard from './Recruiter/RecruiterDashboard'
import RecruiterApplications from './Recruiter/RecruiterApplications'
import RecruiterJobs from './Recruiter/RecruiterJobs'
import RecruiterSettings from './Recruiter/RecruiterSettings'
import RecruiterInterviews from './Recruiter/RecruiterInterviews'
import RecruiterMessages from './Recruiter/RecruiterMessages'
import RecruiterCandidates from './Recruiter/RecruiterCandidates'
import RecruiterAnalytics from './Recruiter/RecruiterAnalytics'
function App() {
  return (
    <>
    <Routes>
      <Route path='/' element={<Login />} />
      <Route path='/register' element={<Register />} />


      <Route path='/home' element={<Home />} />
      <Route path='/profile' element={<Profile />} />
      <Route path='/jobs' element={<Jobs />} />
      <Route path='/companies' element={<Comapnaies />} />
      <Route path='/companies/:id' element={<CompanyDetails />} />
      <Route path='/salary' element={<Salary />} />
      <Route path='/resources' element={<Resources />} />
      <Route path='/jobs/:id' element={<JobDetails />} />
      <Route path='/jobs/:id/apply' element={<JobApplication />} />

      <Route path='/admin' element={<AdminDashboard />} />
      <Route path='/admin/jobs' element={<AdminJobListing />} />
      <Route path='/admin/users' element={<AdminUsers />} />
      <Route path='/admin/companies' element={<AdminCompanies />} />
      <Route path='/admin/applications' element={<AdminApplications />} />
      <Route path='/admin/settings' element={<AdmijnSettings />} />
      <Route path='/admin/analytics' element={<AdminAnalytics />} />


      <Route path='/recruiter' element={<RecruiterDashboard />} />
      <Route path='/recruiter/applications' element={<RecruiterApplications />} />
      <Route path='/recruiter/jobs' element={<RecruiterJobs />} />
      <Route path='/recruiter/settings' element={<RecruiterSettings />} />
      <Route path='/recruiter/interviews' element={<RecruiterInterviews />} />
      <Route path='/recruiter/messages' element={<RecruiterMessages />} />
      <Route path='/recruiter/candidates' element={<RecruiterCandidates />} />
      <Route path='/recruiter/analytics' element={<RecruiterAnalytics />} />

    </Routes>
    </>
    )
  }

export default App

