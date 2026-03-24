const User = require('../model/userModel');
const jwt = require('jsonwebtoken');

// User registration
exports.registerUser = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        // Check user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: "User already exists" });
        }
        // Create new user
        const newUser = new User({ name, email, password, role: role || "jobseeker" });
        await newUser.save();
        res.status(201).json({ message: "User registered successfully", user: newUser });
    }
    catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Login user
exports.loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check user exists
        const existingUser = await User.findOne({ email });
        if (!existingUser) {
            return res.status(404).json({ message: "User not found" });
        }

        // Check password
        if (existingUser.password !== password) {
            return res.status(401).json({ message: "Incorrect password" });
        }

        // Ensure role exists, default to 'customer' if not set
        if (!existingUser.role) {
            existingUser.role = "jobseeker";
            await existingUser.save();
        }

        // Generate token
        const token = jwt.sign(
            { userMail: existingUser.email, role: existingUser.role, userId: existingUser._id },
            process.env.jwtKey,
            { expiresIn: "1h" }
        );

        return res.status(200).json({
            message: "Login successful",
            user: existingUser,
            token,
        });

    } catch (error) {
        console.error("LOGIN ERROR:", error);
        res.status(500).json({ message: "Server error", error });
    }
};

// Get logged-in user's profile
exports.getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select('-password');
        if (!user) return res.status(404).json({ message: "User not found" });
        res.status(200).json({ message: "Profile fetched successfully", user });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Update profile
exports.updateProfile = async (req, res) => {
    try {
        const allowedFields = [
            'name', 'phone', 'address', 'headline', 'bio',
            'currentCompany', 'currentJobTitle', 'yearsOfExperience',
            'skills', 'education', 'experience',
            'resumeURL', 'linkedIn', 'github', 'portfolio'
        ];
        const updates = {};
        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        });

        const user = await User.findByIdAndUpdate(req.user.userId, updates, { new: true, runValidators: true }).select('-password');
        res.status(200).json({ message: "Profile updated successfully", user });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Upload profile image
exports.uploadProfileImage = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: "No image uploaded" });
        const user = await User.findByIdAndUpdate(
            req.user.userId,
            { profileImage: req.file.filename },
            { new: true }
        ).select('-password');
        res.status(200).json({ message: "Profile image updated", user });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Change password
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const user = await User.findById(req.user.userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        if (user.password !== currentPassword) {
            return res.status(401).json({ message: "Current password is incorrect" });
        }

        user.password = newPassword;
        await user.save();
        res.status(200).json({ message: "Password changed successfully" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Save a job
exports.saveJob = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.user.userId,
            { $addToSet: { savedJobs: req.params.jobId } },
            { new: true }
        ).select('-password');
        res.status(200).json({ message: "Job saved successfully", savedJobs: user.savedJobs });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Unsave a job
exports.unsaveJob = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.user.userId,
            { $pull: { savedJobs: req.params.jobId } },
            { new: true }
        ).select('-password');
        res.status(200).json({ message: "Job removed from saved", savedJobs: user.savedJobs });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Get saved jobs
exports.getSavedJobs = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId)
            .populate('savedJobs', 'title company location jobType status postedAt')
            .select('savedJobs');
        res.status(200).json({ message: "Saved jobs fetched", savedJobs: user.savedJobs });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Get a user by ID (public profile)
exports.getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select('-password');
        if (!user) return res.status(404).json({ message: "User not found" });
        res.status(200).json({ message: "User fetched successfully", user });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Admin: Get all users
exports.getAllUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password').sort({ createdAt: -1 });
        res.status(200).json({ message: "Users fetched successfully", users });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Admin: Update a user's role
exports.updateUserRole = async (req, res) => {
    try {
        const { role } = req.body;
        const validRoles = ['jobseeker', 'recruiter', 'admin'];
        if (!validRoles.includes(role)) return res.status(400).json({ message: "Invalid role" });
        const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-password');
        if (!user) return res.status(404).json({ message: "User not found" });
        res.status(200).json({ message: "User role updated", user });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Admin: Delete a user
exports.deleteUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: "User not found" });
        await User.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "User deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// Google OAuth login
exports.googleAuth=async(req,res)=>{
    const {email,password,name}=req.body;
    try{
        const existingUser = await User.findOne({ email });
        if (existingUser) {
          // User exists, proceed to login
          const token = jwt.sign(
            { userMail: existingUser.email, role: existingUser.role, userId: existingUser._id },
            process.env.jwtKey, { expiresIn: "1h" })
          console.log(token);
          res.status(200).json({ message: "Login successful", user: existingUser, token });
        }
        else {
          // User does not exist, create a new user
          const newUser = new User({ name, email, password, role: "jobseeker"});
          await newUser.save(); //save to database
          const token = jwt.sign(
            { userMail: newUser.email, role: newUser.role, userId: newUser._id },
            process.env.jwtKey, { expiresIn: "1h" }
          );
          console.log(token);
          res.status(201).json({ message: "User registered successfully", user: newUser, token });
        }
    }
    catch(error){
        console.error("Error during Google authentication:", error);
        res.status(500).json({ message: "Server error" });
    }
};


